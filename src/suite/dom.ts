import { cadenas, icone, type Icone } from '../film/surfaces/icones'

/** Une partie de la suite : son élément, et de quoi tout arrêter. */
export interface Partie {
  readonly element: HTMLElement
  detruire(): void
}

export interface Options {
  readonly classe?: string
  readonly texte?: string
  readonly attributs?: Readonly<Record<string, string>>
}

const SVG = 'http://www.w3.org/2000/svg'
const PIXELS_ICONE = 72 // net jusqu'à 24 points sur un écran à trois pixels par point

function completer(element: Element, { classe, texte, attributs = {} }: Options, enfants: readonly (Node | string)[]): void {
  if (classe) element.setAttribute('class', classe)
  if (texte !== undefined) element.textContent = texte
  for (const [nom, valeur] of Object.entries(attributs)) element.setAttribute(nom, valeur)
  element.append(...enfants)
}

export function creer<K extends keyof HTMLElementTagNameMap>(
  balise: K, options: Options = {}, ...enfants: readonly (Node | string)[]
): HTMLElementTagNameMap[K] {
  const element = document.createElement(balise)
  completer(element, options, enfants)
  return element
}

export function creerSvg<K extends keyof SVGElementTagNameMap>(
  balise: K, options: Options = {}, ...enfants: readonly (Node | string)[]
): SVGElementTagNameMap[K] {
  const element = document.createElementNS(SVG, balise)
  completer(element, options, enfants)
  return element
}

/** Une icône de l'app, dessinée par le même code que dans le film. */
export function creerIcone(nom: Icone | 'cadenas', couleur: string, classe = '', plein = false): HTMLCanvasElement {
  const toile = creer('canvas', { classe: `s-icone ${classe}`.trim(), attributs: { 'aria-hidden': 'true' } })
  toile.width = PIXELS_ICONE
  toile.height = PIXELS_ICONE
  const ctx = toile.getContext('2d')
  if (!ctx) throw new Error("Contexte 2D indisponible pour dessiner l'icône.")
  if (nom === 'cadenas') cadenas(ctx, 0, 0, PIXELS_ICONE, couleur)
  else icone(ctx, nom, { x: PIXELS_ICONE / 2, y: PIXELS_ICONE / 2 }, PIXELS_ICONE * 0.92, couleur, plein)
  return toile
}

export const animationsReduites = (): boolean => matchMedia('(prefers-reduced-motion: reduce)').matches
