import { creerSvg } from '../dom'

/** Icônes que la suite n'a pas encore, dans un carré de 24, proches des symboles nommés dans le code de l'app. */
const TRAITS = {
  bulle: 'M12 3.500c5.200 0 9.300 3.300 9.300 7.600s-4.100 7.600-9.300 7.600c-.9 0-1.800-.1-2.600-.3-1.200 1.100-2.900 1.800-4.900 1.900.9-.9 1.400-1.900 1.500-3C3.900 16 2.700 13.700 2.700 11.100c0-4.300 4.100-7.600 9.300-7.600zM9.700 9.200a2.300 2.300 0 1 1 3.500 2c-.8.5-1.200.9-1.200 1.700M12 15.300v.1',
  ecrire: 'M20 11.500v6a3 3 0 0 1-3 3H6.500a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3h6M9.500 14.500l.7-2.900 8.700-8.700 2.200 2.200-8.700 8.700z',
  micro: 'M9 5a3 3 0 0 1 6 0v6.500a3 3 0 0 1-6 0zM5.500 10.500v1a6.500 6.500 0 0 0 13 0v-1M12 18v3.500M8 21.500h8',
  loupe: 'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0zM15 15l6 6',
  horloge: 'M12 2.500a9.500 9.500 0 1 1 0 19 9.500 9.500 0 1 1 0-19zM12 6.500V12H7.500',
  coche: 'M5 13l5 6L19 5',
  cocheRonde: 'M12 2.500a9.500 9.500 0 1 1 0 19 9.500 9.500 0 1 1 0-19zM7.800 12.500l3 3.500 5.200-7.500',
  points: 'M5 12h.01M12 12h.01M19 12h.01',
  vague: 'M3 10.500v3M6.600 7.500v9M10.200 4v16M13.800 8v8M17.400 5.500v13M21 10.500v3',
  envoyer: 'M12 20V4.500M5.500 11L12 4.500l6.500 6.500',
  chevron: 'M9 5l7 7-7 7',
  effacer: 'M8 5h11a2.500 2.500 0 0 1 2.500 2.500v9A2.500 2.500 0 0 1 19 19H8l-6-7zM11 9l6 6M17 9l-6 6',
  majuscule: 'M12 3.500L3 12.500h5V20h8v-7.500h5z',
  retour: 'M20 5.500v6a2.500 2.500 0 0 1-2.500 2.500H4.500M9 9l-5 5 5 5',
} as const

export type Trait = keyof typeof TRAITS
const EPAISSEURS: Partial<Record<Trait, string>> = { points: '3.4', coche: '2.6', vague: '1.9', envoyer: '2.2' }

export function creerTrait(nom: Trait, classe = ''): SVGSVGElement {
  return creerSvg('svg', { classe: `y-icone ${classe}`.trim(), attributs: { viewBox: '0 0 24 24' } },
    creerSvg('path', { attributs: {
      d: TRAITS[nom], fill: 'none', stroke: 'currentColor', 'stroke-width': EPAISSEURS[nom] ?? '1.7', 'stroke-linecap': 'round', 'stroke-linejoin': 'round',
    } }))
}

export const creerArret = (): SVGSVGElement =>
  creerSvg('svg', { classe: 'y-icone', attributs: { viewBox: '0 0 24 24' } },
    creerSvg('rect', { attributs: { x: '5', y: '5', width: '14', height: '14', rx: '3', fill: 'currentColor' } }))

/** La flèche du Mac. */
export const creerPointeur = (): SVGSVGElement =>
  creerSvg('svg', { classe: 'y-pointeur', attributs: { viewBox: '0 0 18 26' } },
    creerSvg('path', { attributs: { d: 'M2 2v18.500l4.300-4.100 2.900 6.800 3.200-1.400-2.900-6.600h6z', fill: '#000', stroke: '#fff', 'stroke-width': '1.6', 'stroke-linejoin': 'round' } }))

const INCLINE = 'rotate(-45 120 122)'
const barre = (x: number, y: number, width: number, height: number, attributs: Readonly<Record<string, string>> = {}): SVGRectElement =>
  creerSvg('rect', { attributs: { x: `${x}`, y: `${y}`, width: `${width}`, height: `${height}`, rx: `${Math.min(width, height) / 2}`, transform: INCLINE, ...attributs } })

let masques = 0

/** Le symbole de Triva d'une seule teinte (TrivaSymbol, triva-menubar.svg), forme pour forme : l'île et la barre des menus. */
export function creerSymbole(classe = ''): SVGSVGElement {
  const id = `y-reflet-${++masques}`
  const fond = creerSvg('rect', { attributs: { width: '170', height: '170', fill: '#fff' } })
  const masque = creerSvg('mask', { attributs: { id } }, fond, barre(115, 104, 4, 32, { fill: '#000' }))
  const corps = creerSvg('g', { attributs: { fill: 'currentColor', mask: `url(#${id})` } },
    creerSvg('circle', { attributs: { cx: '66', cy: '66', r: '47', fill: 'none', stroke: 'currentColor', 'stroke-width': '14' } }),
    barre(112, 87, 16, 61), barre(113, 118, 35, 14), barre(113, 134, 29, 14))
  const reflet = creerSvg('path', { attributs: { d: 'M32 66A34 34 0 0 1 40.500 43.600', fill: 'none', stroke: 'currentColor', 'stroke-opacity': '0.5', 'stroke-width': '5', 'stroke-linecap': 'round' } })
  return creerSvg('svg', { classe: `y-symbole ${classe}`.trim(), attributs: { viewBox: '8 8 151 151' } },
    masque, corps, reflet, barre(115, 104, 4, 32, { fill: 'currentColor', 'fill-opacity': '0.5' }))
}
