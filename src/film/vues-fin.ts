import { MathUtils, Vector3 } from 'three'
import type { PriseDeVue } from './cadrages'
import { PORTE } from './constantes'
import type { PlaceEcran } from './poses'
import type { Cadre } from './types'

/* Mise en page de la révélation et de l'app ouverte (scènes 9 et 10). Pixels CSS depuis le centre, y vers le haut. */

const CHAMP = 28 // comme placeIphone
/**
 * Le logo officiel « loupe et nom », d'après triva-lockup-clair.svg (344 x 152) : centre de l'anneau,
 * bord gauche et milieu du texte. Une unité du dessin de la loupe vaut un millimètre du modèle.
 */
const LOGO = { gauche: 27.2, anneau: { x: 59.6, y: 63.6 }, echelle: 0.6, texte: { x: 138, y: 72, taille: 76 }, milieu: 73, bas: 115 } as const
export const GRAISSE_NOM = 400
export const APPROCHE_NOM = 1 / 76

export interface PlaceRevelation {
  readonly loupe: PlaceEcran
  readonly nom: { readonly taille: number; readonly x: number; readonly y: number }
  readonly phrase: { readonly taille: number; readonly x: number; readonly y: number }
}

/** Logo et nom côte à côte, la phrase dessous, le tout centré. partNom : largeur du nom pour une taille de 1. */
export function placerRevelation({ largeur, hauteur, portrait }: Cadre, partNom: number): PlaceRevelation {
  const largeurLogo = LOGO.texte.x - LOGO.gauche + partNom * LOGO.texte.taille
  const unite = portrait ? (largeur * 0.8) / largeurLogo : Math.min((largeur * 0.52) / largeurLogo, (hauteur * 0.36) / (LOGO.bas - LOGO.gauche))
  const gauche = (-largeurLogo * unite) / 2
  const y = hauteur * 0.075
  const place = (point: { readonly x: number; readonly y: number }): { x: number; y: number } => ({
    x: gauche + (point.x - LOGO.gauche) * unite, y: y - (point.y - LOGO.milieu) * unite,
  })
  const taille = portrait ? Math.min(largeur * 0.05, hauteur * 0.034) : Math.min(largeur * 0.0265, hauteur * 0.046)
  return {
    loupe: { ...place(LOGO.anneau), echelle: LOGO.echelle * unite },
    nom: { taille: LOGO.texte.taille * unite, x: place(LOGO.texte).x + (partNom * LOGO.texte.taille * unite) / 2, y: place(LOGO.texte).y },
    phrase: { taille, x: 0, y: y - (LOGO.bas - LOGO.milieu) * unite - taille * (portrait ? 3.25 : 2.6) }, // trois lignes en hauteur, deux sinon
  }
}

/** À la fin, l'iPhone est plus grand pour qu'on lise la réponse, et un peu haut : le crédit tient dessous. */
export function vueFinale({ portrait }: Cadre): PriseDeVue {
  const { hauteur, monte } = portrait ? { hauteur: 0.76, monte: 0.035 } : { hauteur: 0.84, monte: 0.018 }
  const visible = PORTE.hauteur / hauteur
  const y = PORTE.hauteur / 2 - monte * visible
  const distance = visible / (2 * Math.tan(MathUtils.degToRad(CHAMP) / 2))
  return { position: new Vector3(0, y, distance), cible: new Vector3(0, y, 0), champ: CHAMP }
}
