import { REPONSE } from '../film/contenu'
import { ACCENT } from '../film/surfaces/ecranTrivaHabillage'
import { creerTemoins } from './app/icones'
import { creer, creerIcone } from './dom'
import { creerIconeTrait } from './icones'
import { APP, TITRE_CONVERSATION, VERROU } from './textes'

const GRIS_ACTIONS = 'rgba(235, 235, 245, 0.42)'

/** Sur iPad et Mac, ces onglets sont au trait ; l'iPhone les remplit. */
const AU_TRAIT = ['journal', 'horloge', 'engrenage'] as const

export type Systeme = 'ipad' | 'mac'

function iconeOnglet(nom: (typeof APP.onglets)[number]['icone'], couleur: string): Element {
  const trait = AU_TRAIT.find((autre) => autre === nom)
  return trait ? creerIconeTrait(trait) : creerIcone(nom, couleur)
}

function barreLaterale(systeme: Systeme): HTMLElement {
  const onglets = APP.onglets.map(({ nom, icone }, i) =>
    creer('div', { classe: i === 0 ? 'e-onglet e-choisi' : 'e-onglet' },
      iconeOnglet(icone, systeme === 'ipad' && i === 0 ? '#fff' : ACCENT), nom))
  const haut = systeme === 'mac'
    ? [creer('i', { classe: 'e-rouge' }), creer('i', { classe: 'e-jaune' }), creer('i', { classe: 'e-vert' })]
    : [creer('b', { texte: 'Triva' })]
  return creer('div', { classe: 'e-lateral' },
    creer('div', { classe: 'e-lateral-haut' }, ...haut, creer('span', { classe: 'e-rond' }, creerIconeTrait('panneau'))),
    ...onglets)
}

/** L'heure, la date et l'app à gauche, le Wi-Fi et la batterie à droite. */
function barreDEtat(): HTMLElement {
  const date = VERROU.date.charAt(0).toUpperCase() + VERROU.date.slice(1)
  return creer('div', { classe: 'e-etat', attributs: { 'aria-hidden': 'true' } },
    creer('span', { texte: VERROU.heure }), creer('span', { texte: date }), creer('b', { texte: 'Triva' }), creerTemoins(false))
}

function barreDeSaisie(): HTMLElement {
  return creer('div', { classe: 'e-saisie' },
    creer('span', { classe: 'e-bouton' }, creerIcone('trombone', '#fff')),
    creer('span', { classe: 'e-bouton' }, creerIcone('loupeTexte', '#fff'), APP.mode),
    creer('span', { classe: 'e-champ', texte: APP.invite }),
    creer('span', { classe: 'e-bouton e-micro' }, creerIcone('micro', '#fff')))
}

/** La coquille de l'app (barre latérale, titre, saisie) autour d'un contenu. */
export function creerFenetre(systeme: Systeme, titre: string, contenu: readonly HTMLElement[]): HTMLElement {
  const barre = creer('div', { classe: 'e-titre', attributs: { 'aria-hidden': 'true' } },
    creer('b', { texte: titre }), creer('span', { classe: 'e-rond' }, creerIcone('compose', '#fff')))
  const lateral = barreLaterale(systeme)
  const saisie = barreDeSaisie()
  for (const decor of [lateral, saisie]) decor.setAttribute('aria-hidden', 'true')
  const fenetre = creer('div', { classe: `e-fenetre e-${systeme}` }, lateral,
    creer('div', { classe: 'e-zone' }, barre, creer('div', { classe: 'e-fil' }, ...contenu), saisie))
  if (systeme === 'ipad') fenetre.append(barreDEtat())
  return fenetre
}

function enTete(systeme: Systeme): HTMLElement {
  const badge = creer('span', { classe: 'e-badge' }, creerIcone('cadenas', ACCENT), APP.badge)
  const reste = systeme === 'mac'
    ? [creer('span', { classe: 'e-bouton e-changer' }, creerIconeTrait('changer'))]
    : [creer('span', { classe: 'e-legende', texte: APP.legende }), creer('span', { classe: 'e-bouton', texte: APP.changer })]
  return creer('div', { classe: 'e-entete' }, badge, ...reste)
}

function reponse(): HTMLElement {
  const texte = REPONSE.phrases.flatMap((phrase) => {
    const [avant = '', numero = ''] = phrase.split(/\s(?=\[\d\]\.$)/)
    return [`${avant}\u202f`, creer('span', { classe: 'e-citation', texte: numero.slice(0, -1) }), '. ']
  })
  const sources = REPONSE.sources.map(({ numero, titre, domaine }) => {
    const detail = creer('div', {}, creer('b', { texte: titre }), creer('span', { texte: domaine }))
    if (numero === 1) detail.append(creer('span', {}, APP.licence.avant, creer('em', { texte: APP.licence.lien })))
    return creer('div', { classe: 'e-source' }, creer('em', { texte: String(numero) }), detail)
  })
  // AnswerActionsRow.swift ; la poignée « glisser » n'existe que sur iPad et Mac, donc dans ces fenêtres.
  const icone = (nom: 'copier' | 'partager' | 'ecouter' | 'etoile'): Element => creerIcone(nom, GRIS_ACTIONS)
  const actions = [icone('copier'), icone('partager'), icone('ecouter'), creerIconeTrait('glisser'), icone('etoile')]
  return creer('div', { classe: 'e-carte' },
    creer('p', {}, ...texte),
    creer('p', { classe: 'e-legende', texte: APP.avertissement }),
    creer('div', { classe: 'e-section', texte: APP.sources }),
    ...sources,
    creer('div', { classe: 'e-actions' }, ...actions))
}

/** La conversation du film, telle que l'app la montre sur iPad ou sur Mac. */
export function creerConversation(systeme: Systeme): HTMLElement {
  return creerFenetre(systeme, TITRE_CONVERSATION, [
    enTete(systeme),
    creer('div', { classe: 'e-bulle', texte: REPONSE.question }),
    reponse(),
    creer('div', { classe: 'e-medias' },
      creer('span', { classe: 'e-bouton' }, creerIconeTrait('image'), APP.images),
      creer('span', { classe: 'e-bouton' }, creerIconeTrait('video'), APP.videos)),
    creer('div', { classe: 'e-creuser' }, creer('div', { classe: 'e-section', texte: APP.creuser }),
      ...APP.suggestions.map((texte) => creer('span', { classe: 'e-bouton', texte }))),
  ])
}
