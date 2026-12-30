import { creerSvg } from './dom'

/** La loupe-clé, forme pour forme comme TrivaApp/triva_logos/triva-logo-clair.svg. */
const BLEU = '#007AFF'
const REFLET = '#7FB8FF'
const PENCHE = 'rotate(-45 120 122)'

/** Bout de la clé, en part de l'image : c'est lui qui entre dans la serrure. */
export const BOUT = { x: 0.877, y: 0.917 } as const

export function creerCle(classe: string): SVGSVGElement {
  const barre = (x: number, y: number, width: number, height: number, fill: string): SVGRectElement =>
    creerSvg('rect', { attributs: {
      x: String(x), y: String(y), width: String(width), height: String(height),
      rx: String(Math.min(width, height) / 2), fill, transform: PENCHE,
    } })
  return creerSvg('svg', { classe, attributs: { viewBox: '6 2 151 151', 'aria-hidden': 'true' } },
    creerSvg('circle', { attributs: { cx: '66', cy: '66', r: '47', fill: 'none', stroke: BLEU, 'stroke-width': '14' } }),
    barre(112, 87, 16, 61, BLEU),
    barre(113, 118, 35, 14, BLEU),
    barre(113, 134, 29, 14, BLEU),
    creerSvg('path', { attributs: {
      d: 'M32 66 A34 34 0 0 1 40.5 43.6', fill: 'none', stroke: REFLET, 'stroke-width': '5', 'stroke-linecap': 'round',
    } }),
    barre(115, 104, 4, 32, REFLET),
  )
}
