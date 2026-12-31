import './suite.css'
import './portes.css'
import './moteurs.css'
import './appareils.css'
import './ecrans.css'
import './voyage.css'
import './histoire.css'
import './contraste.css'
import { creerApp } from './app/app'
import { creer } from './dom'
import { creerFin } from './fin'
import { creerHistoire } from './histoire'
import { creerMoteurs } from './moteurs'
import { creerSysteme } from './systeme/systeme'
import { creerVoyage } from './voyage'

export interface Suite {
  detruire(): void
}

/** Place de la partie A (« L'app en vrai »), en premier. */
export const PLACE_APP = 'app-en-vrai'

/** Tout ce qui suit le film. Le conteneur doit rester caché tant que l'iPhone du film est verrouillé. */
export function creerSuite(conteneur: HTMLElement): Suite {
  const app = creerApp()
  const parties = [creerMoteurs(), creerVoyage(), creerSysteme(), creerHistoire(), creerFin()]
  conteneur.classList.add('suite')
  conteneur.replaceChildren(creer('div', { attributs: { id: PLACE_APP } }, app.element), ...parties.map(({ element }) => element))
  return {
    detruire(): void {
      for (const partie of [app, ...parties]) partie.detruire()
      conteneur.replaceChildren()
      conteneur.classList.remove('suite')
    },
  }
}
