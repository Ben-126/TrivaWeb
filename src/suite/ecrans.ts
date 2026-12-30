import { REPONSE } from '../film/contenu'
import { ACCENT } from '../film/surfaces/ecranTrivaHabillage'
import { creerEcranTriva } from '../film/surfaces/ecranTriva'
import { creer, creerIcone, creerSvg } from './dom'
import { APP } from './textes'

const GRIS_ACTIONS = 'rgba(235, 235, 245, 0.6)'
const ECHELLE_IPHONE = 1.5 // pixels par point : l'iPhone est petit à l'écran

export type Systeme = 'ipad' | 'mac'

export interface Appareil {
  readonly element: HTMLElement
  readonly ecran: HTMLElement
}

function panneauLateral(): SVGSVGElement {
  const trait = { fill: 'none', stroke: '#fff', 'stroke-width': '1.8' }
  return creerSvg('svg', { classe: 's-icone', attributs: { viewBox: '0 0 24 24', 'aria-hidden': 'true' } },
    creerSvg('rect', { attributs: { x: '2', y: '4', width: '20', height: '16', rx: '4', ...trait } }),
    creerSvg('path', { attributs: { d: 'M9 4v16M4.800 8h1.700M4.800 11h1.700', ...trait } }),
  )
}

function barreLaterale(systeme: Systeme): HTMLElement {
  const onglets = APP.onglets.map(({ nom, icone }, i) =>
    creer('div', { classe: i === 0 ? 'e-onglet e-choisi' : 'e-onglet' },
      creerIcone(icone, systeme === 'ipad' && i === 0 ? '#fff' : ACCENT), nom))
  const haut = systeme === 'mac'
    ? [creer('i', { classe: 'e-rouge' }), creer('i', { classe: 'e-jaune' }), creer('i', { classe: 'e-vert' })]
    : [creer('b', { texte: 'Triva' })]
  return creer('div', { classe: 'e-lateral' },
    creer('div', { classe: 'e-lateral-haut' }, ...haut, creer('span', { classe: 'e-rond' }, panneauLateral())),
    ...onglets)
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
  return creer('div', { classe: `e-fenetre e-${systeme}` }, lateral,
    creer('div', { classe: 'e-zone' }, barre, creer('div', { classe: 'e-fil' }, ...contenu), saisie))
}

function enTete(systeme: Systeme): HTMLElement[] {
  const badge = creer('span', { classe: 'e-badge' }, creerIcone('cadenas', ACCENT), APP.badge)
  if (systeme === 'mac') return [creer('div', { classe: 'e-entete' }, badge)]
  return [creer('div', { classe: 'e-entete' }, badge,
    creer('span', { classe: 'e-legende', texte: APP.legende }),
    creer('span', { classe: 'e-bouton', texte: APP.changer }))]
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
  const actions = (['copier', 'partager', 'ecouter', 'etoile'] as const).map((nom) => creerIcone(nom, GRIS_ACTIONS))
  return creer('div', { classe: 'e-carte' },
    creer('p', {}, ...texte),
    creer('p', { classe: 'e-legende', texte: APP.avertissement }),
    creer('div', { classe: 'e-section', texte: APP.sources }),
    ...sources,
    creer('div', { classe: 'e-actions' }, ...actions))
}

function conversation(systeme: Systeme): HTMLElement {
  return creerFenetre(systeme, REPONSE.question, [
    ...enTete(systeme),
    creer('div', { classe: 'e-bulle', texte: REPONSE.question }),
    reponse(),
    creer('div', { classe: 'e-medias' },
      creer('span', { classe: 'e-bouton', texte: APP.images }), creer('span', { classe: 'e-bouton', texte: APP.videos })),
  ])
}

export function creerIphone(): Appareil {
  const { canvas } = creerEcranTriva({ mode: 'iphone' }, ECHELLE_IPHONE)
  const ecran = creer('div', { classe: 'a-ecran' }, canvas)
  return { element: creer('div', { classe: 'appareil a-iphone' }, ecran), ecran }
}

export function creerIpad(): Appareil {
  const ecran = creer('div', { classe: 'a-ecran' }, conversation('ipad'))
  return { element: creer('div', { classe: 'appareil a-ipad' }, ecran), ecran }
}

/** Le Mac : un écran et son socle. Sans contenu donné, il montre la conversation. */
export function creerMac(contenu: HTMLElement = conversation('mac')): Appareil {
  const ecran = creer('div', { classe: 'a-ecran' }, contenu)
  const capot = creer('div', { classe: 'a-capot' }, ecran)
  return { element: creer('div', { classe: 'appareil a-mac' }, capot, creer('div', { classe: 'a-socle' })), ecran }
}
