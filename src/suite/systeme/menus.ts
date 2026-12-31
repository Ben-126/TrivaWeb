import { ACCENT } from '../../film/surfaces/ecranTrivaHabillage'
import { QUESTION } from '../../film/contenu'
import { creer, creerIcone } from '../dom'
import { creerFenetre } from '../ecrans'
import { APP } from '../textes'
import { montrer, ouvrir, type Couche } from './couche'
import { creerTrait } from './icones'
import type { EtatOrdinateur } from './progression'
import { ACCUEIL, MAC } from './textes'

/** Moment 6 : le panneau de la barre des menus, dans l'ordre et aux marges de MenuBarSearchPanel.swift. */
export function creerPanneau(): Couche<EtatOrdinateur> {
  const element = creer('div', { classe: 'y-panneau' },
    creer('span', { classe: 'y-saisie-mac', texte: MAC.champ }),
    creer('div', { classe: 'y-recentes' }, creer('span', { texte: MAC.recentes }), ...MAC.conversations.map((texte) => creer('p', { texte }))),
    creer('i', { classe: 'y-trait' }),
    creer('span', { classe: 'y-bouton-mac', texte: MAC.ouvrir }))
  return { element, poser: ({ panneau }) => montrer(element, panneau, `translateY(${(1 - panneau) * -8}px)`) }
}

export interface Notes extends Couche<EtatOrdinateur> {
  readonly ligne: HTMLElement
  readonly service: HTMLElement
}

/** Une fenêtre de notes neutre : la question sélectionnée, puis clic droit, Services, Rechercher avec Triva. */
export function creerNotes(): Notes {
  const selection = creer('i')
  const ligne = creer('p', {}, creer('mark', {}, selection, creer('span', { texte: QUESTION })))
  const service = creer('span', { classe: 'y-survole', texte: MAC.service })
  const sousMenu = creer('div', { classe: 'y-menu y-sous-menu' }, service)
  const menu = creer('div', { classe: 'y-menu' }, ...MAC.menu.map((texte) => creer('span', { texte })), creer('i', { classe: 'y-trait' }),
    creer('span', { classe: 'y-survole' }, MAC.services, creerTrait('chevron')), sousMenu)
  const [avant, , apres] = MAC.notes.lignes
  const feux = creer('div', { classe: 'y-feux' }, creer('i', { classe: 'e-rouge' }), creer('i', { classe: 'e-jaune' }), creer('i', { classe: 'e-vert' }))
  const element = creer('div', { classe: 'y-notes' }, feux,
    creer('b', { texte: MAC.notes.titre }), creer('p', { texte: avant }), ligne, creer('p', { texte: apres }), menu)
  return {
    element, ligne, service,
    poser({ notes, selection: choisie, menu: ouvert, services }) {
      ouvrir(element, notes, `scale(${0.94 + 0.06 * notes})`)
      selection.style.transform = `scaleX(${choisie})`
      montrer(menu, ouvert)
      montrer(sousMenu, services)
    },
  }
}

/** La question est arrivée dans le champ de Triva. Le bouton d'envoi attend : rien n'est parti. */
export function creerBrouillon(): Couche<EtatOrdinateur> {
  const badge = creer('span', { classe: 'e-badge' }, creerIcone('cadenas', ACCENT), APP.badge)
  const element = creerFenetre('mac', ACCUEIL.nouvelle, [
    creer('div', { classe: 'e-entete y-entete' }, badge, creer('span', { classe: 'e-legende', texte: APP.legende }), creer('span', { classe: 'e-bouton', texte: APP.changer })),
    creer('b', { classe: 'y-que', texte: ACCUEIL.titre }),
    creer('div', { classe: 'e-section', texte: ACCUEIL.essaie }),
    ...ACCUEIL.suggestions.map((texte) => creer('span', { classe: 'e-bouton', texte })),
  ])
  const champ = element.querySelector('.e-champ')
  const envoi = element.querySelector('.e-micro')
  if (!champ || !envoi) throw new Error("Barre de saisie absente de l'écran du Mac.")
  champ.textContent = QUESTION
  champ.classList.add('y-rempli')
  envoi.replaceChildren(creerTrait('envoyer'))
  return { element, poser: ({ brouillon }) => ouvrir(element, brouillon, `scale(${0.94 + 0.06 * brouillon})`) }
}
