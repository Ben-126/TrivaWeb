/** Le voyage de la clé, en calculs purs : tout dépend de l'avancement, donc tout se rejoue à l'envers. */

export interface Point {
  readonly x: number
  readonly y: number
}

export interface EtatVoyage {
  /** Étapes parcourues : 0 dans l'iPhone, 1 sur l'iPad, 2 sur le Mac. */
  readonly etape: number
  /** Taille de la clé, de 0 à 1 : elle sort de l'iPhone et finit dans le Mac. */
  readonly taille: number
  /** Tour de clé, de 0 à 1. */
  readonly tour: number
  /** Allumage des écrans, de 0 à 1. */
  readonly ipad: number
  readonly mac: number
  /** Ouverture des deux cadenas, de 0 à 1 : juste avant l'écran. */
  readonly serrures: readonly [number, number]
}

/** Moments du voyage où la clé est sur l'iPhone, l'iPad et le Mac. */
export const HALTES = [0.04, 0.48, 0.9] as const

const M = {
  sortie: [0.04, 0.14], versIpad: [0.06, 0.42], tourIpad: [0.42, 0.49], ipad: [0.47, 0.55],
  versMac: [0.53, 0.84], retour: [0.53, 0.62], tourMac: [0.84, 0.91], mac: [0.89, 0.97], rentree: [0.92, 1],
} as const satisfies Record<string, readonly [number, number]>

const INCLINAISON = -14 // degrés, au milieu d'un trajet

export const borner = (v: number): number => Math.min(1, Math.max(0, v))
const doux = (v: number): number => v * v * (3 - 2 * v)
const part = (p: number, [debut, fin]: readonly [number, number]): number => doux(borner((p - debut) / (fin - debut)))

export function etatVoyage(p: number): EtatVoyage {
  return {
    etape: part(p, M.versIpad) + part(p, M.versMac),
    taille: part(p, M.sortie) - part(p, M.rentree),
    tour: part(p, M.tourIpad) - part(p, M.retour) + part(p, M.tourMac),
    serrures: [part(p, M.tourIpad), part(p, M.tourMac)],
    ipad: part(p, M.ipad),
    mac: part(p, M.mac),
  }
}

/** Écrans empilés : la clé est sur un appareil quand il passe à la hauteur `y`. */
export function avancementEmpile(y: number, centres: readonly [number, number, number], apres: number): number {
  const reperes = [[centres[0], HALTES[0]], [centres[1], HALTES[1]], [centres[2], HALTES[2]], [centres[2] + apres, 1]] as const
  if (y <= reperes[0][0]) return 0
  for (let i = 1; i < reperes.length; i++) {
    const [y0, p0] = reperes[i - 1]
    const [y1, p1] = reperes[i]
    if (y <= y1) return p0 + ((y - y0) / (y1 - y0)) * (p1 - p0)
  }
  return 1
}

/** La clé s'incline dans son élan, et se redresse à l'arrivée. faits : part du trajet en cours. */
export const pencher = (faits: number): number => Math.sin(borner(faits) * Math.PI) * INCLINAISON

/** Une courbe qui passe au-dessus des appareils côte à côte, ou à côté des appareils empilés. */
export function courbe(a: Point, b: Point, hautLibre: number, empile: boolean): string {
  const [c, d] = empile
    ? [{ x: a.x + hautLibre, y: a.y + (b.y - a.y) * 0.3 }, { x: b.x + hautLibre, y: a.y + (b.y - a.y) * 0.75 }]
    : [{ x: a.x, y: hautLibre }, { x: b.x, y: hautLibre }]
  return `M${a.x} ${a.y}C${c.x} ${c.y} ${d.x} ${d.y} ${b.x} ${b.y}`
}
