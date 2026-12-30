import type { Loupe } from '../loupe'
import type { PlaceEcran } from '../poses'

/**
 * Le caractère de la loupe. Chaque geste est un compteur : passer de 0 à 1, puis de 1 à 2, le joue une fois,
 * et il ne reste rien du geste aux nombres entiers.
 */
export interface Gestes {
  /** Elle secoue la tête. */
  readonly non: number
  /** Elle hoche la tête. */
  readonly oui: number
  /** Elle sursaute : un bond en arrière, vers nous. */
  readonly sursaut: number
  /** Un petit coup de tête sec, une fois à gauche, une fois à droite. */
  readonly tac: number
  /** Inclinaison, en radians. */
  readonly penche: number
  /** Elle sautille : deux petits bonds, le second plus bas. */
  readonly hop?: number
}

const NON = { angle: 0.75, allers: 2.5 }
const OUI = { angle: 0.6, allers: 2 }
const SURSAUT = { grossit: 0.3, monte: 0.28, tourne: 0.3 }
const TAC = { angle: 0.32, plonge: 0.1 }
const HOP = { monte: 0.26, second: 0.45, tourne: 0.16 }
const DIAMETRE = 108

function elan(compteur: number): { part: number; force: number } {
  const part = compteur - Math.floor(compteur)
  return { part, force: Math.sin(Math.PI * part) }
}

/** Hauteur des deux bonds, de 0 à 1 : elle décolle d'un coup et retombe comme une balle. */
function rebondir(compteur: number): number {
  const part = (compteur - Math.floor(compteur)) * 2
  const [saut, force] = part < 1 ? [part, 1] : [part - 1, HOP.second]
  return 4 * saut * (1 - saut) * force
}

/** Le bond change la place ; à appliquer avant de poser la loupe. */
export function bondir(place: PlaceEcran, { sursaut, tac, hop = 0 }: Gestes): PlaceEcran {
  const saut = elan(sursaut).force
  const plonge = elan(tac).force * TAC.plonge
  const diametre = place.echelle * DIAMETRE
  return {
    x: place.x,
    y: place.y + diametre * (SURSAUT.monte * saut - plonge + HOP.monte * rebondir(hop)),
    echelle: place.echelle * (1 + SURSAUT.grossit * saut - plonge),
  }
}

/** Les rotations ; à appliquer après avoir posé la loupe. */
export function gesticuler({ objet }: Loupe, gestes: Gestes): void {
  const non = elan(gestes.non)
  const oui = elan(gestes.oui)
  const saut = elan(gestes.sursaut)
  const tac = elan(gestes.tac)
  const cote = Math.floor(gestes.tac) % 2 === 0 ? 1 : -1
  const joie = rebondir(gestes.hop ?? 0) * HOP.tourne
  objet.rotateZ(gestes.penche + saut.force * SURSAUT.tourne + tac.force * TAC.angle * cote + joie)
  objet.rotateY(Math.sin(non.part * Math.PI * 2 * NON.allers) * non.force * NON.angle)
  objet.rotateX(Math.sin(oui.part * Math.PI * 2 * OUI.allers) * oui.force * OUI.angle)
}
