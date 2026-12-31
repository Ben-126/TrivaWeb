/** Un morceau d'écran qui se règle sur un état, dans un sens comme dans l'autre. */
export interface Couche<Etat> {
  readonly element: HTMLElement
  poser(etat: Etat): void
}

const INVISIBLE = 0.001

/** Montre un élément en partie. À zéro, il ne coûte plus rien à dessiner. */
export function montrer({ style }: HTMLElement | SVGElement, part: number, transform = ''): void {
  style.opacity = String(part)
  style.visibility = part > INVISIBLE ? '' : 'hidden'
  style.transform = transform
}

export const OUVERTURE = 12 // presque tout de suite opaque : deux écrans ne se lisent jamais l'un sur l'autre

/** Ouvre une app ou une fenêtre : elle grandit, et cache vite ce qu'elle couvre. */
export const ouvrir = (element: HTMLElement, part: number, transform: string): void =>
  montrer(element, Math.min(1, part * OUVERTURE), transform)

const PETIT = 0.4

/** Fait surgir un menu ou une fenêtre au-dessus d'un texte : opaque dès le début, pour qu'on ne lise jamais les deux à la fois. */
export const surgir = (element: HTMLElement, part: number): void =>
  montrer(element, part > 0 ? 1 : 0, `scale(${PETIT + (1 - PETIT) * part})`)

/** Une couche n'est créée que lorsqu'elle sert, ou quand on la prépare d'avance. */
export class Paresseuse<Etat> {
  readonly #creer: () => Couche<Etat>
  readonly #utile: (etat: Etat) => boolean
  readonly #place: HTMLElement
  #couche: Couche<Etat> | undefined

  constructor(place: HTMLElement, creer: () => Couche<Etat>, utile: (etat: Etat) => boolean) {
    this.#place = place
    this.#creer = creer
    this.#utile = utile
  }

  preparer(): Couche<Etat> {
    if (!this.#couche) {
      this.#couche = this.#creer()
      this.#place.append(this.#couche.element)
    }
    return this.#couche
  }

  poser(etat: Etat): void {
    if (this.#couche) this.#couche.poser(etat)
    else if (this.#utile(etat)) this.preparer().poser(etat)
  }
}

export const borner = (v: number): number => Math.min(1, Math.max(0, v))
export const entreDeux = (de: number, a: number, part: number): number => de + (a - de) * part

const DOIGT = { grand: 1.5, pose: 1 } as const

/** Le doigt qui touche l'écran, posé au milieu de sa place. */
export function creerDoigt(classe: string): { readonly element: HTMLElement; poser(part: number): void } {
  const element = document.createElement('i')
  element.className = `y-doigt ${classe}`
  return { element, poser: (part) => montrer(element, part, `scale(${entreDeux(DOIGT.grand, DOIGT.pose, part)})`) }
}
