import { creer } from '../dom'
import { montrer, type Couche } from './couche'
import { creerIconeApp } from './fonds'
import { creerTrait } from './icones'
import type { EtatIphone } from './progression'
import { RACCOURCIS, SIRI } from './textes'

const MONTEE = 14 // points

/** Moment 2 : la demande à Siri. Aucun logo de Siri : seulement ce qui se dit. */
export function creerSiri(): Couche<EtatIphone> {
  const lignes = [
    creer('p', { classe: 'y-dit', texte: SIRI.demande }),
    creer('p', { classe: 'y-repond', texte: SIRI.relance }),
    creer('p', { classe: 'y-dit', texte: SIRI.question }),
    creer('div', { classe: 'y-repond' }, creer('b', {}, creerIconeApp('triva', 64), RACCOURCIS.app), creer('p', { texte: SIRI.reponse })),
  ]
  const element = creer('div', { classe: 'y-plein y-siri' }, creer('div', { classe: 'y-echange' }, creer('span', { texte: 'Siri' }), ...lignes))
  return {
    element,
    poser({ siri, repliques }) {
      montrer(element, siri)
      lignes.forEach((ligne, i) => montrer(ligne, repliques[i], `translateY(${(1 - repliques[i]) * MONTEE}px)`))
    },
  }
}

/** Les cinq actions de TrivaShortcuts.swift, dans Raccourcis. */
export function creerRaccourcis(): Couche<EtatIphone> {
  const actions = RACCOURCIS.actions.map(({ nom, icone }) => creer('div', { classe: 'y-action' }, creerTrait(icone), creer('b', { texte: nom })))
  const element = creer('div', { classe: 'y-plein y-raccourcis' },
    creer('b', { classe: 'y-grand-titre', texte: RACCOURCIS.titre }),
    creer('div', { classe: 'y-section-app' }, creerIconeApp('triva', 64), RACCOURCIS.app),
    creer('div', { classe: 'y-actions' }, ...actions))
  return { element, poser: ({ raccourcis }) => montrer(element, raccourcis) }
}
