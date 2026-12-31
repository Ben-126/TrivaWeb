import './mots.css'
import { creer } from './dom'

export function creerMot(texte: string, classe: string, toucher: () => void): HTMLButtonElement {
  const bouton = creer('button', { classe: `${classe} s-mot`, texte, attributs: { type: 'button' } })
  bouton.addEventListener('click', toucher)
  return bouton
}

export const presser = (bouton: HTMLButtonElement, presse: boolean): void => bouton.setAttribute('aria-pressed', String(presse))
