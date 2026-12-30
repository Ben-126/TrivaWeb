import { creer } from '../dom'

/** Un bouton de l'app, avec une cible d'au moins 44 pixels réels (telephone.css). */
export function creerTouche(classe: string, action: () => void, ...contenu: readonly (Node | string)[]): HTMLButtonElement {
  const touche = creer('button', { classe: `x-touche ${classe}`, attributs: { type: 'button' } }, ...contenu)
  touche.addEventListener('click', action)
  return touche
}
