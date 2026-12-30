import { creerSvg } from './dom'
import { MOTEURS, type Moteur, type TexteMoteur } from './textes'

const TEXTES = MOTEURS.schema
const BLANC = { fill: 'none', stroke: '#fff', 'stroke-width': '2' } as const

const ligne = (d: string): SVGPathElement => creerSvg('path', { classe: 't-trajet', attributs: { d, pathLength: '1' } })
const mot = (texte: string, x: number, y: number, classe = 't-mot'): SVGTextElement =>
  creerSvg('text', { classe, texte, attributs: { x: String(x), y: String(y) } })

function globe(x: number, y: number): SVGGElement {
  return creerSvg('g', { attributs: { transform: `translate(${x} ${y})`, ...BLANC } },
    creerSvg('circle', { attributs: { r: '26' } }),
    creerSvg('ellipse', { attributs: { rx: '11', ry: '26' } }),
    creerSvg('path', { attributs: { d: 'M-26 0H26M-22.500 -13H22.500M-22.500 13H22.500' } }))
}

/** L'IA dehors : la question part jusqu'à elle. */
function iaDehors(): SVGElement[] {
  return [
    ligne('M62 104H314'),
    creerSvg('circle', { classe: 't-point', attributs: { cx: '188', cy: '104', r: '5' } }),
    mot(TEXTES.question, 188, 128),
    creerSvg('circle', { attributs: { cx: '340', cy: '104', r: '26', ...BLANC } }),
    mot(TEXTES.ia, 340, 109.5, 't-ia'),
  ]
}

/** Le petit trajet : ce qui est dans le contour de l'iPhone y reste, les lignes bleues en sortent. */
export function creerSchema({ id, trajet }: TexteMoteur): SVGSVGElement {
  const dehors = id === ('cle' satisfies Moteur)
  const hauteur = dehors ? 34 : 70
  return creerSvg('svg', { classe: 't-schema', attributs: { viewBox: '0 0 372 140', role: 'img', 'aria-label': trajet } },
    creerSvg('rect', { attributs: { x: '6', y: '20', width: '56', height: '100', rx: '11', ...BLANC } }),
    ligne(`M62 ${hauteur}H314`),
    creerSvg('circle', { classe: 't-point', attributs: { cx: '188', cy: String(hauteur), r: '5' } }),
    mot(TEXTES.recherche, 188, hauteur - 15),
    globe(340, hauteur),
    ...(dehors ? iaDehors() : [mot(TEXTES.ia, 34, 75.5, 't-ia t-dedans')]))
}
