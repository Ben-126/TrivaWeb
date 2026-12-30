import { creer } from './dom'

/** La loupe-clé du film, photographiée pendant un quart de tour (atelier/outils/cle-tour.mjs). */
const PLANCHE = { url: '/medias/cle-tour.webp', colonnes: 6, rangees: 4 } as const
const DERNIERE = PLANCHE.colonnes * PLANCHE.rangees - 1

/** Bout de la clé, en part de l'image : c'est lui qui entre dans la serrure. */
export const BOUT = { x: 0.88, y: 0.915 } as const

export interface Cle {
  readonly element: HTMLElement
  /** L'image se charge quand on approche, pas avant. */
  preparer(): void
  /** 0 : de face, comme le logo. 1 : un quart de tour dans la serrure. */
  tourner(part: number): void
}

export function creerCle(classe: string): Cle {
  const element = creer('div', { classe, attributs: { 'aria-hidden': 'true' } })
  element.style.backgroundSize = `${PLANCHE.colonnes * 100}% ${PLANCHE.rangees * 100}%`
  return {
    element,
    preparer: () => { element.style.backgroundImage = `url(${PLANCHE.url})` },
    tourner(part) {
      const image = Math.round(part * DERNIERE)
      const x = (image % PLANCHE.colonnes) / (PLANCHE.colonnes - 1)
      const y = Math.floor(image / PLANCHE.colonnes) / (PLANCHE.rangees - 1)
      element.style.backgroundPosition = `${x * 100}% ${y * 100}%`
    },
  }
}
