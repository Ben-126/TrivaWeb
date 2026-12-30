import { BONNES_PAGES, MOTS } from './contenu'
import type { PlaceEcran } from './poses'
import { couper, mesurer, police, type Contexte } from './surfaces/commun'
import { MEDIAS } from './surfaces/medias'
import type { Cadre } from './types'

/*
 * Les images où une scène passe la main à la suivante. Tout est en pixels CSS depuis le centre de
 * l'image, y vers le haut. La scène qui finit et celle qui commence lisent les mêmes nombres.
 */

/** Distance entre la caméra et la loupe dès qu'on est dans le noir (portes, bazar, tri). */
export const DISTANCE_LOUPE_DEDANS = 30
/** Distance entre la caméra et les phrases et images en place, à la fin du tri. */
export const DISTANCE_RACCORD = 48
export const GRAISSE_PHRASE = 600
/**
 * Les phrases sont dessinées et mesurées à cette taille (celle des bonnes pages), puis agrandies : la police
 * d'Apple change d'espacement avec la taille, les mesurer à leur taille finale donnerait d'autres lignes.
 */
export const TAILLE_PHRASE = 19

export interface MotEnPlace {
  readonly texte: string
  readonly taille: number
  /** Centre du mot. */
  readonly x: number
  readonly y: number
}

export interface PhraseEnPlace {
  readonly lignes: readonly string[]
  /** Hauteur des lettres et des lignes. */
  readonly taille: number
  readonly interligne: number
  /** Coin haut gauche du bloc. */
  readonly gauche: number
  readonly haut: number
}

export interface ImageEnPlace {
  /** Centre de l'image. */
  readonly x: number
  readonly y: number
  readonly largeur: number
  readonly hauteur: number
}

/** Ce qui reste à l'écran à la fin de « Trier. », sur fond noir pur ; rien d'autre. */
export interface FinDuTri {
  readonly mot: MotEnPlace
  /** Dans l'ordre de la réponse. */
  readonly phrases: readonly PhraseEnPlace[]
  readonly schema: ImageEnPlace
  readonly video: ImageEnPlace
  readonly loupe: PlaceEcran
}

const DIAMETRE_ANNEAU = 108 // millimètres du modèle
const APPROCHE = -0.035 // comme dans texte.ts
const INTERLIGNE = 1.32

let mesureur: Contexte | null = null

function lireMesureur(): Contexte {
  mesureur ??= document.createElement('canvas').getContext('2d')
  if (!mesureur) throw new Error('Canvas 2D indisponible pour mesurer le texte')
  return mesureur
}

/** Largeur d'un grand mot tel que TexteEcran le dessine. */
function largeurDuMot(texte: string, taille: number): number {
  return mesurer(lireMesureur(), texte, police(taille, 700)) + texte.length * taille * APPROCHE
}

interface Colonne {
  readonly gauche: number
  readonly haut: number
  readonly largeur: number
  readonly taille: number
  /** Espace entre deux phrases. */
  readonly ecart: number
}

function empiler({ gauche, haut, largeur, taille, ecart }: Colonne): PhraseEnPlace[] {
  const interligne = taille * INTERLIGNE
  let sommet = haut
  return BONNES_PAGES.map(({ phrase }) => {
    const lignes = couper(lireMesureur(), phrase, police(TAILLE_PHRASE, GRAISSE_PHRASE), (largeur * TAILLE_PHRASE) / taille)
    const place: PhraseEnPlace = { lignes, taille, interligne, gauche, haut: sommet }
    sommet -= lignes.length * interligne + ecart
    return place
  })
}

export const basDePhrase = ({ haut, lignes, interligne }: PhraseEnPlace): number => haut - lignes.length * interligne

function image(x: number, haut: number, largeur: number, media: { readonly largeur: number; readonly hauteur: number }): ImageEnPlace {
  const hauteur = (largeur * media.hauteur) / media.largeur
  return { x, y: haut - hauteur / 2, largeur, hauteur }
}

function finLarge({ largeur, hauteur }: Cadre): FinDuTri {
  const gauche = -largeur * 0.43
  const tailleMot = Math.min(largeur * 0.08, hauteur * 0.13)
  const taille = Math.min(largeur * 0.0235, hauteur * 0.038)
  const phrases = empiler({ gauche, haut: hauteur * 0.205, largeur: largeur * 0.56, taille, ecart: taille * 1.05 })
  const largeurImage = Math.min(largeur * 0.2, hauteur * 0.34)
  const xImages = largeur * 0.43 - largeurImage / 2
  const schema = image(xImages, hauteur * 0.37, largeurImage, MEDIAS.schema)
  const video = image(xImages, schema.y - schema.hauteur / 2 - taille * 0.7, largeurImage, MEDIAS.video)
  return {
    mot: { texte: MOTS.trier, taille: tailleMot, x: gauche + largeurDuMot(MOTS.trier, tailleMot) / 2, y: hauteur * 0.315 },
    phrases, schema, video,
    loupe: { x: xImages - largeurImage * 0.12, y: -hauteur * 0.245, echelle: (hauteur * 0.2) / DIAMETRE_ANNEAU },
  }
}

function finHaute({ largeur, hauteur }: Cadre): FinDuTri {
  const taille = Math.min(largeur * 0.05, hauteur * 0.0232)
  const demiColonne = Math.min(largeur * 0.44, taille * 11)
  const gauche = -demiColonne
  const tailleMot = taille * 2.7
  const phrases = empiler({ gauche, haut: hauteur * 0.335, largeur: demiColonne * 2, taille, ecart: taille * 0.85 })
  const derniere = phrases[phrases.length - 1]
  const hautImages = basDePhrase(derniere) - taille * 1.3
  const largeurImage = demiColonne - taille * 0.35
  const schema = image(gauche + largeurImage / 2, hautImages, largeurImage, MEDIAS.schema)
  const video = image(-gauche - largeurImage / 2, hautImages, largeurImage, MEDIAS.video)
  const diametre = taille * 5
  return {
    mot: { texte: MOTS.trier, taille: tailleMot, x: gauche + largeurDuMot(MOTS.trier, tailleMot) / 2, y: hauteur * 0.385 },
    phrases, schema, video,
    loupe: { x: -taille * 0.6, y: schema.y - schema.hauteur / 2 - taille * 1.2 - diametre / 2, echelle: diametre / DIAMETRE_ANNEAU },
  }
}

/** La dernière image de « Trier. », et donc la première de « Répondre. ». */
export function finDuTri(cadre: Cadre): FinDuTri {
  return cadre.portrait ? finHaute(cadre) : finLarge(cadre)
}
