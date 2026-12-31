import { creer } from '../dom'
import { creerTrait, type Trait } from './icones'

const RANGEES = ['AZERTYUIOP', 'QSDFGHJKLM', "WXCVBN'"] as const

/** Le clavier de l'iPhone, pour Raccourcis et Spotlight. Sa dernière touche dépend de l'app. */
export function creerClavier(valider: Trait): HTMLElement {
  const large = (trait: Trait): HTMLElement => creer('b', { classe: 'y-touche-large' }, creerTrait(trait))
  const rangees = RANGEES.map((lettres, i) => {
    const touches = [...lettres].map((lettre) => creer('b', { texte: lettre }))
    return creer('div', {}, ...(i === RANGEES.length - 1 ? [large('majuscule'), ...touches, large('effacer')] : touches))
  })
  return creer('div', { classe: 'y-clavier' }, ...rangees,
    creer('div', {}, creer('b', { classe: 'y-touche-bas', texte: '123' }), creer('b', { classe: 'y-touche-espace' }), creer('b', { classe: `y-touche-bas y-valider-${valider}` }, creerTrait(valider))),
    creer('div', { classe: 'y-sous-clavier' }, creerTrait('sourire'), creerTrait('micro')))
}

/** Le bouton rond qui vide un champ. */
export const creerVider = (): HTMLElement => creer('span', { classe: 'y-vider' }, creerTrait('croix'))
