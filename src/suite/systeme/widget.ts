import { creer } from '../dom'
import { entreDeux, montrer, OUVERTURE, ouvrir, type Couche } from './couche'
import { creerArret, creerTrait } from './icones'
import type { EtatIphone } from './progression'
import { ACCUEIL, WIDGET } from './textes'

const DE_PRES = 1.4 // l'iPhone, quand on regarde sa tranche
const COURSE = 85 // % de l'épaisseur du bouton : il s'enfonce presque au ras du bord
const ELAN = -20 // % : le doigt arrive de plus loin
const POUSSEE = 8 // % : il suit le bouton

/** Moment 3 : le widget « Recherche rapide », petit et sans aucune question, comme par défaut (QuickSearchSmallView). */
export function creerWidget(): Couche<EtatIphone> {
  const element = creer('div', { classe: 'y-widget' },
    creer('div', {}, creerTrait('ecrire'), creer('b', { texte: WIDGET.geste })), creer('span', { texte: WIDGET.app }))
  return { element, poser: ({ widget, icones }) => montrer(element, Math.min(1, widget * OUVERTURE, icones), `scale(${0.86 + 0.14 * widget})`) }
}

/** Le bouton Action ouvre Triva, qui écoute. La scène s'arrête là : l'app n'envoie rien toute seule. */
export function creerEcoute(fond: HTMLCanvasElement): Couche<EtatIphone> {
  const element = creer('div', { classe: 'y-plein y-ecoute' }, fond,
    creer('div', { classe: 'y-vide' },
      creer('b', { texte: ACCUEIL.titre }), creer('span', { texte: ACCUEIL.essaie }),
      ...ACCUEIL.suggestions.map((texte) => creer('i', { texte }))),
    creer('div', { classe: 'y-champ' }, ACCUEIL.ecoute, creerTrait('vague')),
    creer('div', { classe: 'y-stop' }, creerArret()))
  return { element, poser: ({ ecoute }) => ouvrir(element, ecoute, `scale(${0.8 + 0.2 * ecoute})`) }
}

/** On s'approche de la tranche, puis on recule. Le coin en haut à gauche ne bouge pas : la phrase reste libre. */
export const grossissement = ({ approche }: EtatIphone): number => entreDeux(1, DE_PRES, approche)

/** Les boutons de la tranche. Celui du haut, à gauche, est le bouton Action. */
export function creerBoutons(): Couche<EtatIphone> {
  const action = creer('i', { classe: 'y-bouton y-bouton-action' })
  const repere = creer('span', { classe: 'y-repere', texte: WIDGET.bouton })
  const doigt = creer('i', { classe: 'y-doigt y-doigt-action' })
  const element = creer('div', { classe: 'y-boutons' }, doigt, action, creer('i', { classe: 'y-bouton y-bouton-plus' }),
    creer('i', { classe: 'y-bouton y-bouton-moins' }), creer('i', { classe: 'y-bouton y-bouton-veille' }), repere)
  return {
    element,
    poser(etat) {
      action.style.transform = `translateX(${etat.bouton * COURSE}%)`
      montrer(doigt, etat.appui, `translateX(${entreDeux(ELAN, etat.bouton * POUSSEE, etat.appui)}%)`)
      montrer(repere, etat.repere, `scale(${1 / grossissement(etat)})`) // le nom garde sa taille
    },
  }
}
