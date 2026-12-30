/**
 * Le geste qui déverrouille l'iPhone, sans page ni 3D : on lui raconte ce que fait le visiteur, il dit où en est l'écran.
 * Toutes les heures sont en millisecondes, toutes les longueurs en pixels CSS.
 */
export const REGLAGES_GESTE = {
  /** L'iPhone doit être en place depuis ce temps : un défilement lancé avant n'ouvre rien. */
  attente: 500,
  /** Sans cran de molette pendant ce temps, le geste est fini. */
  silence: 160,
  /** L'écran levé à la molette attend ce temps avant de retomber : des crans lents suffisent à l'ouvrir. */
  patience: 450,
  /** Pendant l'élan d'un pavé tactile, un nouveau geste se reconnaît à une nette reprise de vitesse. */
  reprise: { facteur: 3, ecart: 12 },
  /** L'écran avance un peu moins vite que le doigt. */
  resistance: 0.7,
  /** Part de l'écran levée à partir de laquelle il s'ouvre. */
  seuil: 0.28,
  /** Un petit coup rapide vers le haut suffit aussi (pixels par milliseconde). */
  coup: { vitesse: 0.5, part: 0.05 },
  /** Doigt immobile depuis ce temps : sa vitesse ne compte plus. */
  arret: 80,
  /** Au-delà de ces pixels vers le bas, le visiteur veut revenir dans le film. */
  versLeBas: 6,
} as const

/** Temps, en ms, pour faire les deux tiers du chemin. */
const INERTIES = { molette: 55, retombee: 110, ouverture: 120 } as const
const PRESQUE = 0.002

interface Prise {
  readonly origine: number
  readonly depart: number
  engagee: boolean
  y: number
  heure: number
  vitesse: number
}

const borner = (v: number): number => Math.min(1, Math.max(0, v))

export class GesteOuverture {
  #hauteur = 1
  #part = 0
  #cible = 0
  #ouvert = false
  #heure = 0
  #pretDepuis: number | null = null
  #prise: Prise | null = null
  #dernierCran = -Infinity
  #creux = Infinity
  #gesteValable = false
  #absorbe = false

  /** Part de l'écran verrouillé déjà levée, de 0 à 1. */
  get part(): number { return this.#part }
  get ouvert(): boolean { return this.#ouvert }
  /** Heure d'arrivée sur l'iPhone verrouillé, ou null si on n'y est pas. */
  get pretDepuis(): number | null { return this.#pretDepuis }

  /** Un geste commencé maintenant compterait. */
  estPret(heure: number): boolean {
    return !this.#ouvert && this.#pretDepuis !== null && heure - this.#pretDepuis >= REGLAGES_GESTE.attente
  }

  /** La molette ou le pavé tactile s'est tu : l'élan du dernier geste est fini. */
  estCalme(heure: number): boolean {
    return heure - this.#dernierCran > REGLAGES_GESTE.silence
  }

  /** À appeler à chaque image. auVerrou : le film est arrêté sur l'iPhone. hauteur : celle de son écran. */
  avancer(heure: number, auVerrou: boolean, hauteur: number): void {
    const duree = Math.max(0, heure - this.#heure)
    this.#heure = heure
    this.#hauteur = Math.max(1, hauteur)
    if (!auVerrou) {
      this.#pretDepuis = null
      this.#lacherPrise()
    } else this.#pretDepuis ??= heure
    if (!this.#prise && !this.#ouvert && heure - this.#dernierCran > REGLAGES_GESTE.patience) this.#cible = 0
    if (this.#prise?.engagee && !this.#ouvert) {
      this.#part = this.#cible
      return
    }
    const inertie = this.#ouvert ? INERTIES.ouverture : this.#cible > 0 ? INERTIES.molette : INERTIES.retombee
    this.#part += (this.#cible - this.#part) * (1 - Math.exp(-duree / inertie))
    if (Math.abs(this.#cible - this.#part) < PRESQUE) this.#part = this.#cible
  }

  /** Un cran de molette, positif vers la suite du film. Renvoie vrai si la page ne doit pas défiler. */
  defiler(delta: number, heure: number): boolean {
    const force = Math.abs(delta)
    const { facteur, ecart } = REGLAGES_GESTE.reprise
    const nouveau = this.estCalme(heure) || (force > this.#creux * facteur && force > this.#creux + ecart)
    this.#creux = nouveau ? force : Math.min(this.#creux, force)
    this.#dernierCran = heure
    if (nouveau) {
      this.#gesteValable = this.estPret(heure)
      this.#absorbe = false
    }
    if (this.#ouvert) return this.#absorbe
    if (!this.#gesteValable || (delta < 0 && this.#cible === 0)) return false
    this.#cible = borner(this.#cible + this.#lever(delta))
    if (this.#cible >= REGLAGES_GESTE.seuil) {
      this.ouvrir()
      this.#absorbe = true // la fin de ce geste ne doit pas faire défiler la suite
    }
    return true
  }

  /** Le doigt ou la souris se pose. */
  saisir(y: number, heure: number): void {
    if (!this.estPret(heure)) return
    this.#prise = { origine: y, depart: this.#part, engagee: false, y, heure, vitesse: 0 }
  }

  /** Le doigt ou la souris bouge. Renvoie vrai si la page ne doit pas défiler. */
  tirer(y: number, heure: number): boolean {
    const prise = this.#prise
    if (!prise || this.#ouvert) return false
    const monte = prise.origine - y
    if (!prise.engagee && monte <= 0) {
      if (monte < -REGLAGES_GESTE.versLeBas) this.#prise = null
      return false
    }
    prise.engagee = true
    prise.vitesse = heure > prise.heure ? (prise.y - y) / (heure - prise.heure) : prise.vitesse
    prise.y = y
    prise.heure = heure
    this.#cible = borner(prise.depart + this.#lever(monte))
    return true
  }

  /** Le doigt ou la souris se lève : l'écran s'ouvre ou retombe. */
  lacher(heure: number): void {
    const prise = this.#prise
    if (!prise) return
    const { seuil, coup, arret } = REGLAGES_GESTE
    const vitesse = heure - prise.heure > arret ? 0 : prise.vitesse
    const assez = this.#cible >= seuil || (vitesse >= coup.vitesse && this.#cible >= coup.part)
    if (prise.engagee && assez) this.ouvrir()
    else this.#lacherPrise()
  }

  /** Le geste est interrompu (appel, changement d'onglet) : l'écran retombe. */
  abandonner(): void {
    this.#lacherPrise()
  }

  /** Une touche du clavier. Renvoie vrai si elle a ouvert. */
  appuyer(heure: number): boolean {
    if (!this.estPret(heure)) return false
    this.ouvrir()
    return true
  }

  /** Définitif : rien ne reverrouille. */
  ouvrir(): void {
    this.#ouvert = true
    this.#prise = null
    this.#cible = 1
  }

  /** Ouvert sans animation (« Passer »). */
  ouvrirDUnCoup(): void {
    this.ouvrir()
    this.#part = 1
  }

  #lever(pixels: number): number {
    return (pixels * REGLAGES_GESTE.resistance) / this.#hauteur
  }

  #lacherPrise(): void {
    if (!this.#prise) return
    this.#prise = null
    if (!this.#ouvert) this.#cible = 0
  }
}
