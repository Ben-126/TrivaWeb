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

const OUVERTURE = 2.5 // un écran qui s'ouvre devient opaque bien avant d'avoir fini de grandir

/** Ouvre une app ou une fenêtre : elle grandit, et cache vite ce qu'elle couvre. */
export const ouvrir = (element: HTMLElement, part: number, transform: string): void =>
  montrer(element, Math.min(1, part * OUVERTURE), transform)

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
