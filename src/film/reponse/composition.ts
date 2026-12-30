import { BONNES_PAGES } from '../contenu'
import { finDuTri, GRAISSE_PHRASE, TAILLE_PHRASE } from '../raccords'
import { couper, mesurer, police, type Contexte, type Graisse } from '../surfaces/commun'
import { creerEcranTriva } from '../surfaces/ecranTriva'
import { CITATION, CORPS, DESCENTE_CITATION, mettreEnPageReponse } from '../surfaces/ecranTrivaTexte'
import type { Cadre } from '../types'
import { MM_PAR_POINT, OUVERTURE, pixelDePres, pointDeLEcran } from '../vues-porte'

/* Où se tient chaque mot de la réponse, en millimètres sur la porte, à trois moments. */

export type Sorte = 'mot' | 'point' | 'citation'

export interface Jeton {
  readonly texte: string
  readonly phrase: number
  readonly sorte: Sorte
  /** Rang du premier caractère : les mots s'écrivent dans cet ordre. */
  readonly debut: number
}

export interface PlaceJeton {
  /** Bord gauche et milieu de la ligne. */
  readonly x: number
  readonly y: number
  /** Hauteur des lettres. */
  readonly taille: number
  readonly ligne: number
}

/**
 * La police d'Apple espace ses lettres selon leur taille : on mesure et on dessine à la vraie taille,
 * agrandie ensuite. Sinon les mots ne tomberaient pas exactement à leur place dans l'écran.
 */
export interface Fonte { readonly graisse: Graisse; readonly corps: number }
const MARGE_CARTE = 16 // points, comme dans ecranTriva.ts
const INTERLIGNE_GRAND = 1.2
const PAS_DE_RECHERCHE = 0.98
const RAPPORT_CITATION = 13 / 17 // tailles « footnote » et « body » de l'app

export const fonteDeDepart = (sorte: Sorte): Fonte => ({ graisse: sorte === 'citation' ? 500 : GRAISSE_PHRASE, corps: TAILLE_PHRASE })
export const fonteDArrivee = (sorte: Sorte): Fonte => (sorte === 'citation' ? { graisse: 500, corps: 13 } : { graisse: 400, corps: 17 })

/** Largeur pour des lettres de hauteur 1. */
export const largeurRelative = (ctx: Contexte, texte: string, { graisse, corps }: Fonte): number => mesurer(ctx, texte, police(corps, graisse)) / corps

interface Bloc {
  readonly lignes: readonly string[]
  readonly taille: number
  readonly interligne: number
  /** Coin haut gauche, en pixels CSS depuis le centre, y vers le haut. */
  readonly gauche: number
  readonly haut: number
}

/** Range les mots d'un bloc de lignes dans l'ordre des jetons : mot, …, dernier mot, citation, point. */
function placerBloc(ctx: Contexte, bloc: Bloc, premiereLigne = 0): PlaceJeton[] {
  const mesure = (texte: string): number => largeurRelative(ctx, texte, fonteDeDepart('mot')) * bloc.taille
  return bloc.lignes.flatMap((ligne, rang) => {
    const y = bloc.haut - (rang + 0.5) * bloc.interligne
    const mots = ligne.split(' ')
    return mots.flatMap((mot, i) => {
      const x = bloc.gauche + mesure(mots.slice(0, i).map((m) => `${m} `).join(''))
      const place = { x, y, taille: bloc.taille, ligne: premiereLigne + rang }
      if (!mot.endsWith('.')) return [place]
      const fin = { ...place, x: x + mesure(mot.slice(0, -1)) }
      return [place, { ...fin, taille: bloc.taille * RAPPORT_CITATION }, fin]
    })
  })
}

/** Les pixels vus de tout près deviennent des millimètres sur la porte. */
function surLaPorte(places: readonly PlaceJeton[], cadre: Cadre): PlaceJeton[] {
  const pixel = pixelDePres(cadre)
  return places.map(({ x, y, taille, ligne }) => ({ ligne, x: x * pixel, y: OUVERTURE.centre + y * pixel, taille: taille * pixel }))
}

/** Les trois phrases bleues, exactement là où « Trier. » les laisse. */
export function placerPhrasesBleues(ctx: Contexte, cadre: Cadre): PlaceJeton[] {
  let lignes = 0
  const places = finDuTri(cadre).phrases.flatMap((phrase) => {
    const bloc = placerBloc(ctx, phrase, lignes)
    lignes += phrase.lignes.length
    return bloc
  })
  return surLaPorte(places, cadre)
}

/** Place de « Répondre. », petit, en haut à gauche. */
export function placerPetitMot({ largeur, hauteur, portrait }: Cadre): { gauche: number; y: number; taille: number } {
  return portrait
    ? { gauche: -largeur * 0.44, y: hauteur * 0.385, taille: largeur * 0.058 }
    : { gauche: -largeur * 0.43, y: hauteur * 0.405, taille: Math.min(largeur * 0.022, hauteur * 0.036) }
}

/** La réponse en plein écran : les plus grandes lettres possibles. */
export function placerEnGrand(ctx: Contexte, cadre: Cadre): PlaceJeton[] {
  const { largeur, hauteur, portrait } = cadre
  const zone = portrait
    ? { gauche: -largeur * 0.44, haut: hauteur * 0.355, largeur: largeur * 0.88, hauteur: hauteur * 0.58 }
    : { gauche: -largeur * 0.43, haut: hauteur * 0.355, largeur: largeur * 0.86, hauteur: hauteur * 0.7 }
  const texte = BONNES_PAGES.map(({ phrase }) => phrase).join(' ')
  for (let taille = zone.hauteur / 4; taille > 1; taille *= PAS_DE_RECHERCHE) {
    // Mesuré à la taille de référence, comme à la fin du tri.
    const fonte = police(TAILLE_PHRASE, GRAISSE_PHRASE)
    const largeurMax = (zone.largeur * TAILLE_PHRASE) / taille
    const lignes = couper(ctx, texte, fonte, largeurMax)
    const interligne = taille * INTERLIGNE_GRAND
    const tient = lignes.every((ligne) => mesurer(ctx, ligne, fonte) <= largeurMax)
    if (tient && lignes.length * interligne <= zone.hauteur) return surLaPorte(placerBloc(ctx, { ...zone, lignes, taille, interligne }), cadre)
  }
  throw new Error('La réponse ne tient pas dans cette image')
}

/** La même réponse dans l'écran de Triva, à la place exacte de l'app. */
export function placerDansLEcran(ctx: Contexte): { jetons: Jeton[]; places: PlaceJeton[] } {
  const { carte } = creerEcranTriva({ mode: 'porte' }, 1).zones
  const origine = { x: carte.x + MARGE_CARTE, y: carte.y + MARGE_CARTE }
  const { fragments } = mettreEnPageReponse(ctx, origine.x, origine.y, carte.l - 2 * MARGE_CARTE)
  const [corps, citation] = [CORPS, CITATION].map(({ fonte }) => Number.parseFloat(fonte.split(' ')[1] ?? ''))
  return {
    jetons: fragments.map(({ texte, phrase, citation: estCitation, debut }) => ({
      texte, phrase, debut, sorte: estCitation ? 'citation' : texte === '.' ? 'point' : 'mot',
    })),
    places: fragments.map((f) => ({
      ...pointDeLEcran(origine.x + f.x, origine.y + (f.ligne + 0.5) * CORPS.interligne + (f.citation ? DESCENTE_CITATION : 0)),
      taille: (f.citation ? citation : corps) * MM_PAR_POINT,
      ligne: f.ligne,
    })),
  }
}
