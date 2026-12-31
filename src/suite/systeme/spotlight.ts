import { TAILLE_ECRAN } from '../../film/surfaces/ecranTriva'
import { creer } from '../dom'
import { creerClavier, creerVider } from './clavier'
import { montrer, type Couche } from './couche'
import { creerFondFlou, creerIconeApp } from './fonds'
import { creerTrait } from './icones'
import type { EtatIphone } from './progression'
import { SPOTLIGHT } from './textes'

const CLAVIER_CACHE = 400 // points : le champ et le clavier montent d'en bas, opaques

/** Moment 4 : Spotlight retrouve la conversation par son titre. Comme dans la vraie app, la ligne ne montre que l'icône et le titre. */
export function creerSpotlight(): Couche<EtatIphone> {
  const mot = creer('span')
  const clavier = creerClavier('retour')
  const vider = creerVider()
  const champ = creer('div', { classe: 'y-cherche' }, creerTrait('loupe'), mot, creer('i', { classe: 'y-curseur' }), vider)
  const resultat = creer('div', { classe: 'y-trouve' }, creer('span', { texte: SPOTLIGHT.app }),
    creer('div', {}, creerIconeApp('triva', 64), creer('b', { texte: SPOTLIGHT.titre })))
  const fond = creer('div', { classe: 'y-plein y-assombri' }, creerFondFlou(TAILLE_ECRAN))
  const element = creer('div', { classe: 'y-plein y-spotlight' }, fond, resultat, champ, clavier)
  return {
    element,
    poser({ spotlight, lettres, resultat: trouve }) {
      montrer(element, spotlight > 0 ? 1 : 0)
      montrer(fond, spotlight)
      mot.textContent = SPOTLIGHT.mot.slice(0, lettres)
      montrer(vider, lettres > 0 ? 1 : 0)
      montrer(resultat, trouve, `translateY(${(1 - trouve) * 12}px)`)
      const cache = `translateY(${(1 - spotlight) * CLAVIER_CACHE}px)`
      champ.style.transform = cache
      clavier.style.transform = cache
    },
  }
}
