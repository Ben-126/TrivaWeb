/** Réglages d'image, du plus beau au plus léger. */
export interface Qualite {
  readonly densiteMax: number
  /** Finesse de l'image vue dans le verre ; 0 = verre simple, sans déformation. */
  readonly verre: number
  /** Part des pages du bazar affichées. */
  readonly pages: number
}

// Règle de Ben : alléger d'abord le verre, puis le nombre de pages, jamais le rythme.
export const QUALITES: readonly Qualite[] = [
  { densiteMax: 2, verre: 0.75, pages: 1 }, // mesuré sur M2 en 1440x900 : 7,4 ms par image, contre 9,9 ms à 1
  { densiteMax: 2, verre: 0.5, pages: 1 },
  { densiteMax: 2, verre: 0.3, pages: 1 },
  { densiteMax: 2, verre: 0, pages: 1 },
  { densiteMax: 2, verre: 0, pages: 0.7 },
  { densiteMax: 2, verre: 0, pages: 0.4 },
  { densiteMax: 1.25, verre: 0, pages: 0.4 },
]

export const NIVEAU_ORDINATEUR = 0
export const NIVEAU_TELEPHONE = 1

const IMAGES_PAR_MESURE = 60
const DUREE_LENTE = 1000 / 50 // en dessous de 50 images par seconde, on allège
const PAUSE = 1000 // onglet caché ou chargement : on ne compte pas
const GAIN_MINIMAL = 0.95
const BAISSES_SANS_EFFET = 2

export function mediane(valeurs: readonly number[]): number {
  const triees = [...valeurs].sort((a, b) => a - b)
  return triees[triees.length >> 1] ?? 0
}

/**
 * Baisse la qualité toute seule quand l'image rame. Si deux baisses de suite ne changent rien,
 * la cause est ailleurs (mode économie d'énergie à 30 images/s) : on revient au niveau de départ.
 */
export class ReglageQualite {
  #niveau: number
  readonly #depart: number
  #durees: number[] = []
  #precedente = 0
  #sansEffet = 0
  #fige = false

  constructor(depart: number, fige = false) {
    this.#depart = Math.min(Math.max(depart, 0), QUALITES.length - 1)
    this.#niveau = this.#depart
    this.#fige = fige
  }

  get niveau(): number { return this.#niveau }
  get qualite(): Qualite { return QUALITES[this.#niveau] }

  /** Reçoit la durée d'une image, en ms ; renvoie true si le niveau vient de changer. */
  mesurer(duree: number): boolean {
    if (this.#fige || duree > PAUSE) return false
    this.#durees.push(duree)
    if (this.#durees.length < IMAGES_PAR_MESURE) return false
    const actuelle = mediane(this.#durees)
    this.#durees = []
    return this.#decider(actuelle)
  }

  #decider(actuelle: number): boolean {
    if (actuelle <= DUREE_LENTE) {
      this.#precedente = 0
      this.#sansEffet = 0
      return false
    }
    const inutile = this.#precedente > 0 && actuelle > this.#precedente * GAIN_MINIMAL
    this.#sansEffet = inutile ? this.#sansEffet + 1 : 0
    this.#precedente = actuelle
    if (this.#sansEffet >= BAISSES_SANS_EFFET) {
      this.#fige = true
      this.#niveau = this.#depart
      return true
    }
    if (this.#niveau === QUALITES.length - 1) return false
    this.#niveau++
    return true
  }
}
