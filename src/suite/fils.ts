import type { Moteur } from './textes'

/** Les fils bleus de « Où va ta question ? », en calculs purs. */

/** Une courbe de Bézier : départ, deux points de contrôle, arrivée (x, y à la suite). */
export type Fil = readonly [number, number, number, number, number, number, number, number]

export interface Boite {
  readonly gauche: number
  readonly haut: number
  readonly droite: number
  readonly bas: number
}

/** Ce que les fils relient, dans le repère de la scène. */
export interface Reperes {
  readonly bulle: Boite
  readonly ia: Boite
  readonly web: Boite
  /** Celle du moteur choisi : l'IA de ta clé, ou le cloud d'Apple. */
  readonly porte: Boite
}

export interface Fils {
  readonly question: Fil
  readonly recherche: Fil
  /** De l'IA de l'iPhone au cloud privé d'Apple, si on le choisit. */
  readonly cloud: Fil
}

const SERRURE = { x: 0.86, y: 0.52 } as const // place de la serrure dans la porte, comme dans le CSS
const HAUTEUR_WEB = 0.42 // où le fil touche les pages
const TENSION = 0.5

const milieuY = ({ haut, bas }: Boite): number => (haut + bas) / 2

/** La recherche monte plus tôt : elle passe au-dessus de la porte du cloud, sans la couper. */
const MONTEE = { depart: 0.25, arrivee: 0.7 } as const

/** Part et arrive à l'horizontale. */
function versLaDroite(x0: number, y0: number, x1: number, y1: number, { depart, arrivee } = { depart: TENSION, arrivee: TENSION }): Fil {
  const l = x1 - x0
  return [x0, y0, x0 + l * depart, y0, x1 - l * arrivee, y1, x1, y1]
}

/** L'IA de l'appareil y reste : le fil de la question ne sort pas. Avec ta clé, il sort jusqu'à la serrure. */
export function tendre(moteur: Moteur, { bulle, ia, web, porte }: Reperes): Fils {
  const yWeb = web.haut + (web.bas - web.haut) * HAUTEUR_WEB
  const yIa = milieuY(ia)
  const serrure = { x: porte.gauche + (porte.droite - porte.gauche) * SERRURE.x, y: porte.haut + (porte.bas - porte.haut) * SERRURE.y }
  const cloud = versLaDroite(ia.droite, yIa, serrure.x, serrure.y)
  if (moteur === 'cle') {
    const y = milieuY(bulle)
    return { question: versLaDroite(bulle.droite, y, serrure.x, serrure.y), recherche: versLaDroite(bulle.droite, y, web.gauche, yWeb), cloud }
  }
  const x0 = (bulle.gauche + bulle.droite) / 2
  const x1 = (ia.gauche + ia.droite) / 2
  const chute = (ia.haut - bulle.bas) * TENSION
  return {
    question: [x0, bulle.bas, x0, bulle.bas + chute, x1, ia.haut - chute, x1, ia.haut],
    recherche: versLaDroite(ia.droite, yIa, web.gauche, yWeb, MONTEE),
    cloud,
  }
}

/** Entre deux courbes : les huit nombres avancent ensemble. */
export const melanger = (a: Fil, b: Fil, part: number): Fil => a.map((v, i) => v + ((b[i] ?? v) - v) * part) as unknown as Fil

export const tracer = ([a, b, c, d, e, f, g, h]: Fil): string => `M${a} ${b}C${c} ${d} ${e} ${f} ${g} ${h}`

/** Le point de la courbe à la part t. */
export function pointDe([a, b, c, d, e, f, g, h]: Fil, t: number): { readonly x: number; readonly y: number } {
  const u = 1 - t
  const p = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t] as const
  return { x: a * p[0] + c * p[1] + e * p[2] + g * p[3], y: b * p[0] + d * p[1] + f * p[2] + h * p[3] }
}
