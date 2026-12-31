import { creer } from './dom'

const MOTS_PAR_GROUPE = 3

/** Une ligne de la réponse, découpée en petits groupes de mots qui arrivent l'un après l'autre. */
function grouper(texte: string): string[] {
  const groupes: string[] = []
  let groupe: string[] = []
  const mots = texte.split(' ') // les espaces insécables restent dans leur mot
  mots.forEach((mot, i) => {
    groupe.push(i < mots.length - 1 ? `${mot} ` : mot)
    if (groupe.length === MOTS_PAR_GROUPE || /[.,:]$/.test(mot) || i === mots.length - 1) {
      groupes.push(groupe.join(''))
      groupe = []
    }
  })
  return groupes
}

/** La carte de la réponse : le texte s'écrit et la carte grandit avec lui, sans que la page bouge. */
export class Reponse {
  readonly #carte: HTMLElement
  readonly #paragraphes: readonly (readonly [HTMLElement, string])[]
  readonly groupes: readonly HTMLElement[]

  constructor(carte: HTMLElement, paragraphes: readonly HTMLElement[]) {
    this.#carte = carte
    this.#paragraphes = paragraphes.map((p) => [p, p.textContent ?? ''] as const)
    this.groupes = this.#paragraphes.flatMap(([p, texte]) => {
      const groupes = grouper(texte).map((morceau) => creer('span', { classe: 'h-avenir', texte: morceau }))
      p.replaceChildren(...groupes)
      return groupes
    })
  }

  /** Le bas de la carte vient juste sous cet élément. Elle ne change que ce qu'on voit d'elle. */
  grandirJusqua(element: HTMLElement): void {
    const bas = [...element.getClientRects()].at(-1)?.bottom ?? 0
    const marge = parseFloat(getComputedStyle(this.#carte).paddingBottom)
    const reste = this.#carte.getBoundingClientRect().bottom - bas - marge
    this.#carte.style.setProperty('--reste', `${Math.max(0, reste)}px`)
  }

  /** Tout est arrivé : la carte est entière et le texte redevient d'un seul tenant. */
  finir(): void {
    this.#carte.style.removeProperty('--reste')
    for (const [p, texte] of this.#paragraphes) p.textContent = texte
  }
}
