import { TAILLE_ECRAN, creerEcranTriva } from '../film/surfaces/ecranTriva'
import { creer, creerSvg } from './dom'
import { creerConversation, type Systeme } from './ecrans'
import { VERROU } from './textes'

const ECHELLE_IPHONE = 1.5 // pixels par point : l'iPhone est petit à l'écran

export interface Appareil {
  readonly element: HTMLElement
  readonly ecran: HTMLElement
}

/** Un écran verrouillé, posé sur la conversation qu'il cache. */
export interface Verrou {
  readonly element: HTMLElement
  readonly cadenas: Element
  /** serrure : le cadenas s'ouvre, de 0 à 1. ouvert : l'écran s'allume, de 0 à 1. */
  regler(serrure: number, ouvert: number): void
}

/** L'iPhone de la partie A : même cadre (app/telephone.css), même écran que le film. */
export function creerIphone(): Appareil {
  const { canvas } = creerEcranTriva({ mode: 'iphone' }, ECHELLE_IPHONE)
  const ecran = creer('div', { classe: 'a-ecran' }, canvas)
  ecran.style.aspectRatio = `${TAILLE_ECRAN.largeur} / ${TAILLE_ECRAN.hauteur}`
  return { element: creer('div', { classe: 'appareil a-iphone' }, creer('div', { classe: 'x-telephone' }, ecran)), ecran }
}

export function creerIpad(): Appareil {
  const ecran = creer('div', { classe: 'a-ecran' }, creerConversation('ipad'))
  return { element: creer('div', { classe: 'appareil a-ipad' }, creer('div', { classe: 'a-corps' }, ecran)), ecran }
}

/** Le Mac : son écran à encoche, sa charnière et sa base. Sans contenu donné, il montre la conversation. */
export function creerMac(contenu: HTMLElement = creerConversation('mac')): Appareil {
  const barre = creer('div', { classe: 'a-menus', attributs: { 'aria-hidden': 'true' } },
    creer('b', { texte: 'Triva' }), creer('i', { classe: 'a-encoche' }), creer('span', { texte: `${VERROU.dateBarre}\u2002${VERROU.heure}` }))
  const ecran = creer('div', { classe: 'a-ecran' }, barre, contenu)
  const base = creer('div', { classe: 'a-base' }, creer('i', {}))
  return { element: creer('div', { classe: 'appareil a-mac' }, creer('div', { classe: 'a-capot' }, ecran), base), ecran }
}

/** Le même cadenas que sur l'iPhone du film (cadenas, surfaces/icones.ts), avec une anse qui se lève. */
function creerCadenas(): SVGSVGElement {
  return creerSvg('svg', { classe: 'a-cadenas', attributs: { viewBox: '0 -3 16 19' } },
    creerSvg('path', { attributs: { d: 'M4.400 8V5.500a3.600 3.600 0 0 1 7.200 0V8', fill: 'none', stroke: '#fff', 'stroke-width': '1.8' } }),
    creerSvg('rect', { attributs: { x: '2', y: '7', width: '12', height: '9', rx: '2', fill: '#fff' } }))
}

export function verrouiller({ ecran }: Appareil, systeme: Systeme): Verrou {
  const cadenas = creerCadenas()
  const contenu = creer('div', { classe: 'a-verrou' }, cadenas,
    creer('span', { classe: 'a-date', texte: VERROU.date }), creer('b', { classe: 'a-heure', texte: VERROU.heure }))
  const element = creer('div', { classe: `a-veille a-veille-${systeme}`, attributs: { 'aria-hidden': 'true' } }, contenu)
  ecran.append(element)
  return {
    element,
    cadenas,
    regler(serrure, ouvert) {
      ecran.style.setProperty('--serrure', String(serrure))
      ecran.style.setProperty('--ouvert', String(ouvert))
    },
  }
}
