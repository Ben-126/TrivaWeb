import { REPONSE } from '../../film/contenu'
import { creer } from '../dom'
import { borner, montrer, type Couche } from './couche'
import { creerFondVerrou } from './fonds'
import { creerSymbole, creerTrait } from './icones'
import type { EtatIphone } from './progression'
import { REPONSE_PRETE } from './textes'

/** Fin du moment 1 : l'écran verrouillé et l'activité en direct (SearchActivityLockScreenView, SearchLiveActivity.swift). */
export function creerVerrou(): Couche<EtatIphone> {
  const activite = creer('div', { classe: 'y-activite' }, creerSymbole(),
    creer('p', {}, creer('b', { texte: REPONSE_PRETE }), creer('span', { texte: REPONSE.question })), creerTrait('cocheRonde'))
  const allume = creer('div', { classe: 'y-plein' }, creerFondVerrou(), activite)
  const element = creer('div', { classe: 'y-plein y-verrou' }, allume)
  return {
    element,
    /** L'écran s'éteint, puis se rallume verrouillé. */
    poser({ verrou }) {
      montrer(element, borner(verrou * 2))
      montrer(allume, borner(verrou * 2 - 1))
    },
  }
}
