import './app.css'
import './telephone.css'
import './barres.css'
import './vues.css'
import './modes.css'
import './calage.css'
import './feuille.css'
import './appui.css'
import { animationsReduites, creer, type Partie } from '../dom'
import { ecouterDefilement, raccourcir } from '../remontee'
import { arriveeDe, avancementDe, etapeA, lectureDesSources, placerTelephone } from './parcours'
import { Telephone } from './telephone'
import { ECRANS, MOTS, TITRE, type Ecran } from './textes'

const LISSAGE = 0.16 // secondes
const PRESQUE = 0.5 // pixels
const LISSAGE_ARRIVEE = 0.2 // secondes
const PRESQUE_ARRIVE = 0.002
const LARGEUR_COTE = 230 // pixels : en dessous, les mots passent sous l'iPhone
const AIR = 12 // pixels entre l'iPhone et les textes
const LISIBLE = 11 // pixels réels, au moins
const CIBLE = 44.2 // 44 pixels réels, avec de quoi absorber les arrondis
const HAUTEUR_IPHONE = 894.8 // points, comme --p dans app.css
const ATTENTE_PULSATION = 1100 // les mots sont arrivés, on regarde l'écran
const DERNIER_MOT = 1 - 1 / ECRANS.length // le dernier écran est montré : tout a été vu
const PART_DE_PAS = 0.5 // un choix fait en chemin tient tant qu'on n'a pas défilé d'un demi-pas
/** Trop bas pour l'iPhone entier (téléphone couché) : la partie ne se fige plus, elle se parcourt. */
const BAS = '(max-height: 559px)'

/** A. L'app en vrai : cinq mots autour d'un iPhone à toucher. */
class App implements Partie {
  readonly element: HTMLElement
  readonly #telephone = new Telephone((ecran) => this.#choisir(ecran))
  readonly #scene: HTMLElement
  readonly #zone: HTMLElement
  /** Vide : le défilement pendant lequel la partie recouvre la fin du film. */
  readonly #avance = creer('div', { classe: 'x-avance' })
  readonly #annonce = creer('p', { classe: 'pour-lecteurs', attributs: { 'aria-live': 'polite' } })
  readonly #mots: ReadonlyMap<Ecran, { readonly place: HTMLElement; readonly bouton: HTMLButtonElement }>
  readonly #bas = matchMedia(BAS)
  readonly #taille = new ResizeObserver(() => this.#mesurer())
  readonly #vue = new IntersectionObserver(([entree]) => this.#suivre(entree?.isIntersecting ?? false))
  #ecran: Ecran = 'sources'
  #tenu: number | null = null
  #place = 0
  #boucle = 0
  #arrivee = 0
  /** Avancement le plus loin atteint dans les mots, de 0 à 1. */
  #atteint = 0
  /** Part des mots dont le défilement a été retiré de la page ; à 1, seuls les clics changent l'écran. */
  #retire = 0
  readonly #oublier = ecouterDefilement((remonte) => this.#suivreSens(remonte))
  #heure = 0
  #pulsation: ReturnType<typeof setTimeout> | undefined

  constructor() {
    this.#mots = new Map(ECRANS.map((ecran) => [ecran, this.#creerMot(ecran)]))
    this.#zone = creer('div', { classe: 'x-zone' }, ...[...this.#mots.values()].map(({ place }) => place))
    this.#scene = creer('div', { classe: 'x-scene' }, this.#telephone.element, this.#zone, this.#annonce)
    this.element = creer('section', { classe: 's-app', attributs: { 'aria-labelledby': 'titre-app' } },
      creer('h2', { classe: 'pour-lecteurs', texte: TITRE, attributs: { id: 'titre-app' } }), this.#scene, this.#avance)
    this.#bas.addEventListener('change', this.#mesurer)
    this.#montrer('sources')
    this.#taille.observe(this.#scene)
    this.#taille.observe(this.#zone)
    this.#vue.observe(this.#scene)
  }

  detruire(): void {
    this.#bas.removeEventListener('change', this.#mesurer)
    this.#taille.disconnect()
    this.#vue.disconnect()
    cancelAnimationFrame(this.#boucle)
    clearTimeout(this.#pulsation)
    this.#oublier()
  }

  /** Avancement dans les mots, d'après le défilement. */
  #avancement(top: number): number {
    const x = Math.min(1, Math.max(0, (-top - this.#avance.offsetHeight) / this.#course()))
    return this.#retire + (1 - this.#retire) * x
  }

  /** En remontant, les mots ne se rejouent pas : l'écran montré reste, et ce qui a déjà défilé quitte la page. */
  #suivreSens(remonte: number): void {
    if (this.#calme || this.element.offsetHeight === 0) return
    this.#atteint = Math.max(this.#atteint, this.#avancement(this.element.getBoundingClientRect().top))
    if (remonte > 0 && this.#tenu !== null) this.#tenu = this.#tenu === Infinity ? Infinity : Math.min(this.#tenu, scrollY)
    if (remonte === 0 || this.#atteint <= this.#retire) return
    this.#retire = this.#atteint >= DERNIER_MOT ? 1 : this.#atteint
    this.#atteint = this.#retire
    raccourcir(this.element, () => this.element.style.setProperty('--x-retire', String(this.#retire)), this.#avance.offsetHeight, remonte)
    if (this.#tenu !== null && this.#tenu !== Infinity) this.#tenu = scrollY
  }

  /** Rien ne change tout seul : le visiteur touche les mots. */
  get #calme(): boolean { return this.#bas.matches || animationsReduites() }

  #creerMot(ecran: Ecran): { place: HTMLElement; bouton: HTMLButtonElement } {
    const { mot, phrase } = MOTS[ecran]
    const bouton = creer('button', { classe: 'x-mot', texte: mot, attributs: { type: 'button' } })
    bouton.addEventListener('click', () => this.#choisir(ecran))
    return { bouton, place: creer('div', { classe: `x-place x-pour-${ecran}` }, bouton, creer('p', { classe: 'x-phrase', texte: phrase })) }
  }

  #montrer(ecran: Ecran): void {
    this.#ecran = ecran
    this.#telephone.montrer(ecran)
    for (const [nom, { place, bouton }] of this.#mots) {
      place.classList.toggle('x-actif', nom === ecran)
      bouton.setAttribute('aria-pressed', String(nom === ecran))
    }
  }

  /** Le visiteur choisit : la page se place sans bruit à cet écran, et le défilement repart de là. */
  #choisir(ecran: Ecran): void {
    this.#montrer(ecran)
    this.#annonce.textContent = MOTS[ecran].phrase
    if (this.#calme) {
      this.#place = ecran === 'images' ? this.#telephone.placeConversation(ecran, 1) : 0
      this.#telephone.defiler(this.#place)
      this.#telephone.defilerHors(1)
      return
    }
    const { top } = this.element.getBoundingClientRect()
    const course = this.#course()
    const avance = this.#avance.offsetHeight
    // Un mot déjà vu se montre sur place : la page ne recule jamais.
    const fige = top <= 0 && -top <= avance + course && avancementDe(ecran) >= this.#atteint && this.#retire < 1
    // Figée, la scène ne bouge pas pendant ce saut ; sinon on ne déplace rien, on garde seulement le choix.
    if (fige) scrollTo({ top: scrollY + top + avance + ((avancementDe(ecran) - this.#retire) / (1 - this.#retire)) * course, behavior: 'instant' })
    this.#tenu = fige ? null : this.#atteint >= DERNIER_MOT ? Infinity : scrollY
  }

  /** Défilement entre deux mots, en pixels. */
  #pas(): number {
    return this.#course() / (1 - this.#retire) / ECRANS.length
  }

  #course(): number {
    return Math.max(1, this.element.offsetHeight - this.#scene.offsetHeight - this.#avance.offsetHeight)
  }

  readonly #mesurer = (): void => {
    const { element: telephone } = this.#telephone
    this.element.classList.toggle('x-calme', this.#calme)
    const cote = (this.#scene.clientWidth - telephone.offsetWidth) / 2
    const large = cote >= LARGEUR_COTE
    this.element.classList.toggle('x-large', large)
    // Valeurs exactes : arrondies au pixel, elles décaleraient l'écran par rapport au film.
    const { height, translate } = getComputedStyle(telephone)
    const hauteur = Number.parseFloat(height)
    const haut = Number.parseFloat(translate.split(' ')[1] ?? '0')
    const points = hauteur / HAUTEUR_IPHONE // pixels par point d'iPhone
    const zone = this.#zone.clientHeight
    const phrases = this.#zone.querySelectorAll<HTMLElement>('.x-phrase')
    const boutons = [...this.#mots.values()].map(({ bouton }) => bouton.offsetTop).filter((haut) => haut > zone / 2) // ceux du bas
    const { echelle, decalage } = large || this.#bas.matches
      ? { echelle: 1, decalage: 0 }
      : placerTelephone({ haut, hauteur }, {
          hauteur: zone,
          dessus: Math.max(...[...phrases].map((e) => e.offsetTop + e.offsetHeight)) + AIR,
          dessous: zone - Math.min(...boutons) + AIR,
        })
    // En points : les tailles minimales restent vraies à l'arrivée, malgré la réduction.
    const regler = (nom: string, valeur: string): void => this.#scene.style.setProperty(nom, valeur)
    regler('--echelle', String(echelle))
    regler('--decalage', `${decalage}px`)
    regler('--points', String(points))
    regler('--mini', `${LISIBLE / (echelle * points)}px`)
    regler('--cible', `${CIBLE / (echelle * points)}px`)
  }

  #suivre(visible: boolean): void {
    cancelAnimationFrame(this.#boucle)
    if (!visible) {
      this.#telephone.suspendre()
      return
    }
    this.#telephone.preparer()
    if (this.#calme) {
      this.#arriver(1, 1)
      return
    }
    this.#heure = performance.now()
    this.#boucle = requestAnimationFrame(this.#image)
  }

  /** L'iPhone du film prend sa place, les mots apparaissent, puis une citation pulse, une seule fois. En remontant, l'inverse. */
  #arriver(cible: number, part: number): void {
    const ecart = cible - this.#arrivee
    if (ecart !== 0) {
      this.#arrivee = Math.abs(ecart) < PRESQUE_ARRIVE ? cible : this.#arrivee + ecart * part
      this.#scene.style.setProperty('--arrivee', String(this.#arrivee))
    }
    const arrive = cible > 0.5
    if (arrive === this.element.classList.contains('x-arrive')) return
    this.element.classList.toggle('x-arrive', arrive)
    if (!arrive) return
    if (!animationsReduites()) this.#pulsation ??= setTimeout(() => this.#telephone.pulser(), ATTENTE_PULSATION)
  }

  readonly #image = (heure: number): void => {
    const secondes = Math.max(0, heure - this.#heure) / 1000
    this.#heure = heure
    const { top } = this.element.getBoundingClientRect()
    const avance = this.#avance.offsetHeight
    // Derrière le film, l'iPhone ne bouge pas encore : il part de la même place que lui (raccord.ts).
    const cachee = this.element.closest('.apres-film:not(.devant)') !== null
    this.#arriver(cachee ? 0 : arriveeDe(-top, avance), 1 - Math.exp(-secondes / LISSAGE_ARRIVEE))
    const arrive = this.element.classList.contains('x-arrive')
    if (!arrive || this.#retire === 1) {
      this.#montrerApres(arrive, secondes)
      this.#boucle = requestAnimationFrame(this.#image)
      return
    }
    this.#atteint = Math.max(this.#atteint, this.#avancement(top))
    const { ecran, part } = etapeA(this.#atteint) // jamais en arrière
    if (this.#tenu !== null && scrollY - this.#tenu > PART_DE_PAS * this.#pas()) this.#tenu = null
    if (this.#tenu === null && ecran !== this.#ecran) this.#montrer(ecran)
    if (this.#ecran === 'sources' || this.#ecran === 'images') {
      this.#glisser(this.#telephone.placeConversation(this.#ecran, ecran === 'sources' ? lectureDesSources(part) : 1), secondes)
    }
    if (this.#ecran === 'hors') this.#telephone.defilerHors(ecran === 'hors' ? lectureDesSources(part) : 1)
    this.#boucle = requestAnimationFrame(this.#image)
  }

  /** Tous les mots ont été vus : l'écran choisi reste, en entier. De retour au film, il retrouve sa dernière image. */
  #montrerApres(arrive: boolean, secondes: number): void {
    if (!arrive && this.#ecran !== 'sources') this.#montrer('sources')
    if (this.#ecran === 'sources' || this.#ecran === 'images') {
      this.#glisser(this.#telephone.placeConversation(this.#ecran, arrive ? 1 : 0), secondes)
    }
    if (this.#ecran === 'hors') this.#telephone.defilerHors(1)
  }

  #glisser(cible: number, secondes: number): void {
    const ecart = cible - this.#place
    if (ecart === 0) return
    this.#place = Math.abs(ecart) < PRESQUE ? cible : this.#place + ecart * (1 - Math.exp(-secondes / LISSAGE))
    this.#telephone.defiler(this.#place)
  }
}

export const creerApp = (): Partie => new App()
