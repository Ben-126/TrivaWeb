import type { Film } from './film/film'

const MILIEU = 0.5

type Repere = { readonly film: number } | { readonly partie: number; readonly part: number }

/** Tourner l'appareil ou changer la fenêtre change la longueur de la page : on garde le même moment du film, ou le même endroit de la suite. */
export class Place {
  readonly #toile: HTMLElement
  readonly #suite: HTMLElement
  readonly #filmVisible: () => Film | null
  #largeur = innerWidth
  #hauteur = 0
  #repere: Repere | null = null

  /** filmVisible : le film, tant que la suite ne le recouvre pas. */
  constructor(toile: HTMLElement, suite: HTMLElement, filmVisible: () => Film | null) {
    this.#toile = toile
    this.#suite = suite
    this.#filmVisible = filmVisible
    addEventListener('scroll', this.#noter, { passive: true })
    addEventListener('resize', this.#retrouver)
  }

  /** La barre d'adresse d'un téléphone change innerHeight sans rien changer à la page : seules comptent la largeur et la hauteur du film. */
  #aChange(): boolean {
    return innerWidth !== this.#largeur || this.#toile.clientHeight !== this.#hauteur
  }

  readonly #noter = (): void => {
    if (this.#hauteur === 0) this.#hauteur = this.#toile.clientHeight
    if (this.#aChange()) return // le navigateur vient de raccourcir la page : ce défilement n'est pas celui du visiteur
    const film = this.#filmVisible()
    this.#repere = film ? { film: film.momentDuDefilement } : this.#endroit()
  }

  #endroit(): Repere | null {
    const milieu = innerHeight * MILIEU
    const boites = [...this.#suite.children].map((partie) => partie.getBoundingClientRect())
    const partie = boites.findIndex(({ bottom }) => bottom > milieu)
    if (partie < 0) return null
    const { top, height } = boites[partie]
    return { partie, part: (milieu - top) / Math.max(1, height) }
  }

  readonly #retrouver = (): void => {
    if (!this.#aChange()) return
    this.#largeur = innerWidth
    this.#hauteur = this.#toile.clientHeight
    const repere = this.#repere
    if (!repere) return
    if ('film' in repere) {
      this.#filmVisible()?.reprendreA(repere.film)
      return
    }
    const boite = this.#suite.children[repere.partie]?.getBoundingClientRect()
    if (boite) scrollBy({ top: boite.top + repere.part * boite.height - innerHeight * MILIEU, behavior: 'instant' })
  }
}
