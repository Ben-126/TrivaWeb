import { TAILLE_ECRAN } from '../../film/surfaces/ecranTriva'
import { creer } from '../dom'
import { montrer, type Couche } from './couche'
import { creerFondFlou, creerIconeApp } from './fonds'
import { creerTrait } from './icones'
import type { EtatIphone } from './progression'
import { SPOTLIGHT } from './textes'

const RANGEES = ['AZERTYUIOP', 'QSDFGHJKLM', "WXCVBN'"] as const

function creerClavier(): HTMLElement {
  const rangees = RANGEES.map((lettres, i) => {
    const touches: Node[] = [...lettres].map((lettre) => creer('b', { texte: lettre }))
    if (i === 2) {
      touches.unshift(creer('b', { classe: 'y-touche-large' }, creerTrait('majuscule')))
      touches.push(creer('b', { classe: 'y-touche-large' }, creerTrait('effacer')))
    }
    return creer('div', {}, ...touches)
  })
  return creer('div', { classe: 'y-clavier' }, ...rangees,
    creer('div', {}, creer('b', { classe: 'y-touche-bas', texte: '123' }), creer('b', { classe: 'y-touche-espace' }), creer('b', { classe: 'y-touche-bas' }, creerTrait('retour'))))
}

/** Moment 4 : Spotlight retrouve la conversation par son titre. Il n'en connaît que le titre et la date. */
export function creerSpotlight(): Couche<EtatIphone> {
  const mot = creer('span')
  const clavier = creerClavier()
  const champ = creer('div', { classe: 'y-cherche' }, creerTrait('loupe'), mot, creer('i', { classe: 'y-curseur' }))
  const resultat = creer('div', { classe: 'y-trouve' }, creer('span', { texte: SPOTLIGHT.app }),
    creer('div', {}, creerIconeApp('triva', 64), creer('p', {}, creer('b', { texte: SPOTLIGHT.titre }), SPOTLIGHT.date)))
  const element = creer('div', { classe: 'y-plein y-spotlight' }, creerFondFlou(TAILLE_ECRAN), resultat, champ, clavier)
  return {
    element,
    poser({ spotlight, lettres, resultat: trouve }) {
      montrer(element, spotlight)
      mot.textContent = SPOTLIGHT.mot.slice(0, lettres)
      montrer(resultat, trouve, `translateY(${(1 - trouve) * 12}px)`)
      const cache = `translateY(${(1 - spotlight) * 60}px)`
      champ.style.transform = cache
      clavier.style.transform = cache
    },
  }
}
