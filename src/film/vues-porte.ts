import { Vector3 } from 'three'
import type { PriseDeVue } from './cadrages'
import { PORTE } from './constantes'
import type { PlaceEcran } from './poses'
import { TAILLE_ECRAN } from './surfaces/ecranTriva'
import type { Cadre } from './types'

/* Caméras et places de la loupe, de « Répondre. » à l'iPhone (scènes 5 à 8). */

/** Devant la porte noire, les lampes de la pièce feraient des taches dans le verre. */
export const ECLAT_DEHORS = 0.15
const DIAMETRE_LOUPE = 108 // millimètres du modèle
const DEMI_TOUR = Math.PI / 180

/** Hauteur de l'ouverture de la porte : l'écran de Triva la remplit exactement. */
export const OUVERTURE = { hauteur: PORTE.hauteur - 2 * 1.74, centre: PORTE.hauteur / 2 } as const
export const MM_PAR_POINT = OUVERTURE.hauteur / TAILLE_ECRAN.hauteur
/** L'écran de la réponse est un peu en retrait, derrière le battant fermé. */
export const RECUL_ECRAN = 3.6

/** Place, dans le monde, d'un point de l'écran donné en points iOS (y vers le bas). */
export function pointDeLEcran(x: number, y: number): { x: number; y: number } {
  return { x: (x - TAILLE_ECRAN.largeur / 2) * MM_PAR_POINT, y: OUVERTURE.centre + OUVERTURE.hauteur / 2 - y * MM_PAR_POINT }
}

function deFace(x: number, y: number, hauteurVue: number, champ: number): PriseDeVue {
  const distance = hauteurVue / (2 * Math.tan((champ * DEMI_TOUR) / 2)) - RECUL_ECRAN
  return { position: new Vector3(x, y, distance), cible: new Vector3(x, y, 0), champ }
}

const CHAMP_PRES = 40
const LARGEUR_PRES = 62 // la porte (68 mm d'ouverture) déborde de l'image : tout est noir
const HAUTEUR_PRES_MAX = 140

/** Millimètres vus en hauteur, sur le plan de l'écran, quand on est tout près. */
function hauteurDePres({ aspect }: Cadre): number {
  return Math.min(LARGEUR_PRES / aspect, HAUTEUR_PRES_MAX)
}

/** Taille d'un pixel CSS, en millimètres, sur le plan de l'écran vu de tout près. */
export const pixelDePres = (cadre: Cadre): number => hauteurDePres(cadre) / cadre.hauteur

/** Tout près de la réponse, exactement de face. */
export function vuePres(cadre: Cadre): PriseDeVue {
  return deFace(0, OUVERTURE.centre, hauteurDePres(cadre), CHAMP_PRES)
}

/** La réponse et ses sources remplissent l'image : c'est là que les fils se tendent. */
export function vueCarte({ portrait, aspect }: Cadre): PriseDeVue {
  return portrait ? deFace(0, OUVERTURE.centre - 2, 71 / aspect, 44) : deFace(9, 61, 97, 44)
}

/** La porte entière, vue d'en bas : elle est encore haute comme un immeuble. */
export function vuePorteEntiere({ portrait }: Cadre): PriseDeVue {
  return portrait
    ? { position: new Vector3(0, 14, 196), cible: new Vector3(0, 67, 0), champ: 52 }
    : { position: new Vector3(12, 15, 232), cible: new Vector3(12, 67, 0), champ: 39, axe: -0.265 }
}

/** Place de la loupe à l'écran à chaque étape, en pixels CSS depuis le centre. */
export interface PlacesLoupe {
  readonly pendantLEcriture: PlaceEcran
  readonly pendantLesFils: PlaceEcran
  readonly devantLaPorte: PlaceEcran
  readonly pourLeVisiteur: PlaceEcran
}

export function placerLoupe({ largeur, hauteur, portrait }: Cadre): PlacesLoupe {
  const place = (x: number, y: number, diametre: number): PlaceEcran => ({ x: x * largeur, y: y * hauteur, echelle: diametre / DIAMETRE_LOUPE })
  return portrait
    ? {
        pendantLEcriture: place(0.1, -0.33, largeur * 0.25),
        pendantLesFils: place(0.25, -0.432, largeur * 0.2),
        devantLaPorte: place(-0.06, -0.352, largeur * 0.33),
        pourLeVisiteur: place(-0.04, -0.1, largeur * 0.42),
      }
    : {
        pendantLEcriture: place(0.405, -0.35, hauteur * 0.155),
        pendantLesFils: place(0.3, 0.02, hauteur * 0.29),
        devantLaPorte: place(0.2, 0.04, hauteur * 0.4),
        pourLeVisiteur: place(0.358, 0.03, hauteur * 0.22),
      }
}

export interface PlaceTexte {
  readonly lignes: readonly string[]
  readonly taille: number
  readonly x: number
  readonly y: number
}

/** « C'est toi qui as la clé. » : entre la porte et la clé, ou sur la porte au téléphone. */
export function placerPhraseCle({ largeur, hauteur, portrait }: Cadre, phrase: string): PlaceTexte {
  if (!portrait) return { lignes: [phrase], taille: Math.min(largeur * 0.043, hauteur * 0.075), x: largeur * 0.066, y: hauteur * 0.01 }
  const coupe = phrase.indexOf(' qui ')
  if (coupe < 0) throw new Error(`Phrase de la clé inattendue : ${phrase}`)
  return { lignes: [phrase.slice(0, coupe), phrase.slice(coupe + 1)], taille: largeur * 0.108, x: 0, y: hauteur * 0.13 }
}
