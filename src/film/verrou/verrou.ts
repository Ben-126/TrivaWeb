import gsap from 'gsap'
import { Ecoute } from './ecoute'
import { GesteOuverture } from './geste'

/** Longueur de défilement d'une unité du film, en hauteurs d'image. */
export const ECRANS_PAR_UNITE = 0.9
const MARGE_VERROU = 0.1 // unités : on s'arrête juste après le début de la scène, jamais juste avant
const JEU = 2 // pixels : les positions de défilement sont arrondies
const ELAN = { delai: 0.1, duree: 3.2 } as const

export interface OptionsVerrou {
  readonly piste: HTMLElement
  readonly toile: HTMLElement
  /** Durée du film entier, en unités. */
  readonly total: number
  /** Moment où l'iPhone verrouillé est en place. */
  readonly arret: number
  /** Moment où le film s'arrête de lui-même après l'ouverture : la phrase de la révélation est lisible. */
  readonly repos: number
}

/** Ce que la scène de l'iPhone a besoin de savoir. */
export interface EtatVerrou {
  readonly part: number
  readonly ouvert: boolean
  /** Secondes passées devant l'iPhone verrouillé, 0 si on n'y est pas. */
  readonly attente: number
}

/**
 * Le film s'arrête ici parce que la page s'arrête ici : aucun élan ne peut passer.
 * Le geste ouvre l'iPhone, la page s'allonge pour de bon, et le film avance tout seul jusqu'à la révélation.
 */
export class Verrou implements EtatVerrou {
  readonly #options: OptionsVerrou
  readonly #geste = new GesteOuverture()
  readonly #ecoute: Ecoute
  #allonge = false
  #lance = false
  #elan: gsap.core.Tween | null = null
  #heure = 0

  constructor(options: OptionsVerrou) {
    this.#options = options
    this.#ecoute = new Ecoute(this.#geste, options.toile, () => this.arreterElan())
    this.#mesurerPiste()
  }

  get part(): number { return this.#geste.part }
  get ouvert(): boolean { return this.#geste.ouvert }
  get attente(): number {
    const { pretDepuis, ouvert } = this.#geste
    return pretDepuis === null || ouvert ? 0 : (this.#heure - pretDepuis) / 1000
  }

  /** Défilement qui correspond à un moment du film, en pixels ; ne dépend pas de la longueur de la page. */
  position(temps: number): number {
    return temps * ECRANS_PAR_UNITE * this.#options.toile.clientHeight
  }

  /** À appeler à chaque image, avec le moment du film affiché et la hauteur de l'écran de l'iPhone. */
  avancer(temps: number, hauteurEcran: number): void {
    this.#heure = performance.now()
    const { arret, repos, toile } = this.#options
    const auVerrou = !this.ouvert && temps >= arret && scrollY >= this.position(arret + MARGE_VERROU) - JEU
    this.#geste.avancer(this.#heure, auVerrou, hauteurEcran)
    toile.style.cursor = auVerrou ? 'grab' : ''
    if (this.ouvert && !this.#allonge && (!this.#ecoute.indomptable || this.#geste.estCalme(this.#heure))) {
      this.#allonger()
      if (this.#lance) this.#elancer(repos)
    }
    const occupe = this.#elan !== null || !this.#geste.estCalme(this.#heure)
    this.#ecoute.ecouter(auVerrou || (this.ouvert && this.#lance && occupe))
    if (auVerrou) this.#lance = true
  }

  /** Ouvre sans animation, pour aller plus loin directement. */
  ouvrirDUnCoup(): void {
    this.arreterElan()
    this.#lance = false
    this.#geste.ouvrirDUnCoup()
    this.#allonger()
  }

  detruire(): void {
    this.arreterElan()
    this.#ecoute.ecouter(false)
  }

  #allonger(): void {
    this.#allonge = true
    this.#mesurerPiste()
  }

  #mesurerPiste(): void {
    const { piste, total, arret } = this.#options
    const unites = this.#allonge ? total : arret + MARGE_VERROU
    piste.style.height = `${(unites * ECRANS_PAR_UNITE + 1) * 100}lvh`
  }

  #elancer(repos: number): void {
    const place = { y: scrollY }
    this.#elan = gsap.to(place, {
      y: this.position(repos), duration: ELAN.duree, delay: ELAN.delai, ease: 'sine.inOut',
      onUpdate: () => scrollTo(0, place.y),
      onComplete: () => { this.#elan = null },
    })
  }

  /** Rend la main : le film n’avance plus tout seul. */
  arreterElan(): void {
    this.#elan?.kill()
    this.#elan = null
  }
}
