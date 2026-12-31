import { creer } from '../dom'
import { creerClavier, creerVider } from './clavier'
import { montrer, ouvrir, type Couche } from './couche'
import { creerIconeApp } from './fonds'
import { creerTrait } from './icones'
import type { EtatIphone } from './progression'
import { RACCOURCIS, SIRI } from './textes'

const MONTEE = 14 // points
const SORTIE = 480 // points : plus que la hauteur de l'échange, il finit sous l'écran
const REPONSE_CACHEE = 220 // points : la réponse arrive d'en bas, sans se lire à travers le Dock

/** Moment 2 : la demande à Siri. Aucun logo de Siri : seulement ce qui se dit. */
export function creerSiri(): Couche<EtatIphone> {
  const reponse = creer('div', { classe: 'y-repond' }, creer('b', {}, creerIconeApp('triva', 64), RACCOURCIS.app), creer('p', { texte: SIRI.reponse }))
  const lignes = [
    creer('p', { classe: 'y-dit', texte: SIRI.demande }),
    creer('p', { classe: 'y-repond', texte: SIRI.relance }),
    creer('p', { classe: 'y-dit', texte: SIRI.question }),
  ]
  const nom = creer('span', { texte: 'Siri' })
  const voile = creer('div', { classe: 'y-plein y-voile' })
  const echange = creer('div', { classe: 'y-echange' }, nom, ...lignes, reponse)
  const element = creer('div', { classe: 'y-plein y-siri' }, voile, echange)
  return {
    element,
    poser({ siri, siriPart, repliques }) {
      montrer(element, siri > 0 ? 1 : 0)
      montrer(voile, siri)
      montrer(nom, siri * (1 - siriPart))
      montrer(echange, 1, `translateY(${siriPart * SORTIE}px)`)
      lignes.forEach((ligne, i) => ouvrir(ligne, repliques[i], `translateY(${(1 - repliques[i]) * MONTEE}px)`))
      ouvrir(reponse, repliques[3], `translateY(${(1 - repliques[3]) * REPONSE_CACHEE}px)`)
    },
  }
}

/** Raccourcis, là où l'on choisit une action : la feuille, l'app cherchée et ses cinq actions, aux cotes de la vraie capture. */
export function creerRaccourcis(): Couche<EtatIphone> {
  const actions = RACCOURCIS.actions.map((nom) =>
    creer('div', { classe: 'y-action' }, creerIconeApp('triva', 64), creer('b', { texte: nom }), creer('i', {}, creerTrait('info'))))
  const feuille = creer('div', { classe: 'y-feuille' },
    creer('i', { classe: 'y-poignee' }),
    creer('div', { classe: 'y-filtre' }, creerTrait('loupe'), creer('span', {}, creerIconeApp('triva', 64), RACCOURCIS.app), creer('i', { classe: 'y-curseur' }), creerVider()),
    creer('div', { classe: 'y-fermer' }, creerTrait('croix')),
    creer('div', { classe: 'y-actions' }, ...actions))
  const element = creer('div', { classe: 'y-plein y-raccourcis' }, feuille, creerClavier('loupe'))
  return { element, poser: ({ raccourcis }) => montrer(element, raccourcis) }
}
