import { temoinsDEtat } from '../../film/surfaces/icones'
import { creer, creerSvg } from '../dom'
import type { Mode, Vignette } from './textes'

/** Icônes au trait que le film n'a pas, dans un carré de 24, proches des symboles de l'app. */
const TRACES = {
  rapide: 'M13.500 2L5 13.500h6L9.500 22 19 10h-6.500z',
  approfondie: 'M17 10a7.500 7.500 0 1 1-15 0 7.500 7.500 0 1 1 15 0zM15 15.500L22 22M6 8.500h7M6 12h5',
  fiable: 'M12 2l2.600 2 3.200-.3 1 3.100 2.700 1.700-.9 3.100.9 3.100-2.700 1.700-1 3.100-3.200-.3L12 21.200l-2.600-2-3.200.3-1-3.100-2.700-1.700.9-3.100-.9-3.100 2.700-1.700 1-3.100 3.200.3zM8 12l3 3 5-6',
  coche: 'M5 13l5 6L19 5',
  sansWifi: 'M2 9a15 15 0 0 1 20 0M5.500 13a10 10 0 0 1 13 0M9 16.500a5 5 0 0 1 6 0M12 20h.01M4 3l16 18',
  jouer: 'M7 4.500v15l12.500-7.500z',
  pause: 'M8 5v14M16 5v14',
  dehors: 'M7 17L17 7M8.500 7H17v8.500',
  lecture: 'M4 5h16a1.500 1.500 0 0 1 1.500 1.500v11A1.500 1.500 0 0 1 20 19H4a1.500 1.500 0 0 1-1.500-1.500v-11A1.500 1.500 0 0 1 4 5zM10 9l5 3-5 3z',
} as const satisfies Record<Mode | 'coche' | 'sansWifi' | 'lecture' | 'jouer' | 'pause' | 'dehors', string>

export function creerTrace(nom: keyof typeof TRACES, classe = ''): SVGSVGElement {
  return creerSvg('svg', { classe: `s-icone ${classe}`.trim(), attributs: { viewBox: '0 0 24 24', 'aria-hidden': 'true' } },
    creerSvg('path', { attributs: {
      d: TRACES[nom], fill: 'none', stroke: 'currentColor', 'stroke-width': '1.8', 'stroke-linecap': 'round', 'stroke-linejoin': 'round',
    } }))
}

const TEMOINS = { largeur: 92, hauteur: 24, droite: 88, milieu: 12, finReseau: 62 } as const
const PIXELS = 3
const AVION = 'M21 16v-2l-8-5V3.500a1.500 1.500 0 0 0-3 0V9l-8 5v2l8-2.500V19l-2 1.500V22l3.500-1 3.500 1v-1.500L13 19v-5.500z'

/** Réseau, Wi-Fi et batterie, dessinés par le film ; en mode Avion, un avion remplace le réseau et le Wi-Fi. */
export function creerTemoins(avion: boolean): HTMLCanvasElement {
  const toile = creer('canvas', { classe: avion ? 'x-temoins x-avion' : 'x-temoins', attributs: { 'aria-hidden': 'true' } })
  toile.width = TEMOINS.largeur * PIXELS
  toile.height = TEMOINS.hauteur * PIXELS
  const ctx = toile.getContext('2d')
  if (!ctx) throw new Error("Contexte 2D indisponible pour dessiner la barre d'état.")
  ctx.scale(PIXELS, PIXELS)
  temoinsDEtat(ctx, TEMOINS.droite, TEMOINS.milieu)
  if (!avion) return toile
  ctx.clearRect(0, 0, TEMOINS.finReseau, TEMOINS.hauteur)
  ctx.translate(TEMOINS.finReseau - 12, TEMOINS.milieu)
  ctx.rotate(Math.PI / 2)
  ctx.scale(0.8, 0.8)
  ctx.translate(-11.5, -12)
  ctx.fillStyle = '#fff'
  ctx.fill(new Path2D(AVION))
  return toile
}

type Forme = readonly ['rect' | 'circle' | 'path', Readonly<Record<string, string>>]

/** Vignettes des articles : aplats simples, sans bleu, dans un cadre de 112 sur 84. */
const VIGNETTES: Readonly<Record<Vignette, { readonly fond: string; readonly formes: readonly Forme[] }>> = {
  batterie: { fond: '#3f4a45', formes: [
    ['rect', { x: '27', y: '28', width: '54', height: '28', rx: '7', fill: 'none', stroke: '#fff', 'stroke-width': '3' }],
    ['rect', { x: '84', y: '37', width: '4', height: '10', rx: '2', fill: '#fff' }],
    ['rect', { x: '32', y: '33', width: '34', height: '18', rx: '3', fill: '#30d158' }],
  ] },
  wifi: { fond: '#6b4a3a', formes: [
    ['path', { d: 'M30 38a37 37 0 0 1 52 0M39 47a24 24 0 0 1 34 0M48 56a11 11 0 0 1 16 0', fill: 'none', stroke: '#fff1d6', 'stroke-width': '5', 'stroke-linecap': 'round' }],
  ] },
  maison: { fond: '#e0a458', formes: [
    ['path', { d: 'M56 18L88 46H80V68H32V46H24z', fill: '#4a2a22' }],
    ['rect', { x: '50', y: '50', width: '12', height: '18', fill: '#e0a458' }],
  ] },
  affiches: { fond: '#ece5d8', formes: [
    ['rect', { x: '16', y: '18', width: '22', height: '44', fill: '#b23a2e' }],
    ['rect', { x: '45', y: '18', width: '22', height: '44', fill: '#2b2233' }],
    ['circle', { cx: '56', cy: '34', r: '7', fill: '#e0a458' }],
    ['rect', { x: '74', y: '18', width: '22', height: '44', fill: '#7a8450' }],
  ] },
  terrain: { fond: '#3f7d4e', formes: [
    ['path', { d: 'M10 12H102V72H10zM56 12V72M10 28H26V56H10M102 28H86V56H102', fill: 'none', stroke: '#fff', 'stroke-width': '2.500' }],
    ['circle', { cx: '56', cy: '42', r: '12', fill: 'none', stroke: '#fff', 'stroke-width': '2.500' }],
  ] },
  serie: { fond: '#5c1f2b', formes: [
    ['rect', { x: '24', y: '18', width: '64', height: '42', rx: '5', fill: '#f6e7d8' }],
    ['path', { d: 'M50 29l16 10-16 10zM42 68h28', fill: '#5c1f2b', stroke: '#f6e7d8', 'stroke-width': '4', 'stroke-linecap': 'round' }],
  ] },
}

export function creerVignette(nom: Vignette): SVGSVGElement {
  const { fond, formes } = VIGNETTES[nom]
  return creerSvg('svg', { classe: 'x-vignette', attributs: { viewBox: '0 0 112 84', 'aria-hidden': 'true' } },
    creerSvg('rect', { attributs: { width: '112', height: '84', fill: fond } }),
    ...formes.map(([balise, attributs]) => creerSvg(balise, { attributs })))
}
