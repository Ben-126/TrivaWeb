import { ECRANS, type Ecran } from './textes'

/** Où en est le visiteur : l'écran montré, et la part de cet écran déjà parcourue, de 0 à 1. */
export interface Etape {
  readonly ecran: Ecran
  readonly part: number
}

const DEBUT_LECTURE = 0.4 // la réponse reste d'abord immobile, le temps de la lire
const FIN_LECTURE = 0.9
/** Où se poser dans un écran choisi : la réponse est en haut, et il faut un vrai défilement pour en changer. */
export const PART_CHOISIE = 0.35

const borner = (v: number): number => Math.min(1, Math.max(0, v))
const adoucir = (t: number): number => t * t * (3 - 2 * t)

/** avancement : défilement de la partie, de 0 à 1. */
export function etapeA(avancement: number): Etape {
  const position = borner(avancement) * ECRANS.length
  const rang = Math.min(ECRANS.length - 1, Math.floor(position))
  return { ecran: ECRANS[rang] ?? 'sources', part: borner(position - rang) }
}

const DEBUT_ARRIVEE = 0.25 // la suite vient d'apparaître : l'iPhone est encore exactement celui du film

/**
 * Le passage du film à la partie A, de 0 (l'iPhone du film) à 1 (à sa place entre les mots).
 * parcouru : pixels depuis le haut de la partie ; avance : pixels où elle recouvre la fin du film.
 */
export function arriveeDe(parcouru: number, avance: number): number {
  if (avance === 0) return parcouru >= -1 ? 1 : 0
  return adoucir(borner((parcouru / avance - DEBUT_ARRIVEE) / (1 - DEBUT_ARRIVEE)))
}

/** Avancement auquel se poser pour montrer cet écran. */
export const avancementDe = (ecran: Ecran): number => (ECRANS.indexOf(ecran) + PART_CHOISIE) / ECRANS.length

/** Défilement de la conversation pendant « Sources » : de la question jusqu'au bas des sources. */
export const lectureDesSources = (part: number): number => adoucir(borner((part - DEBUT_LECTURE) / (FIN_LECTURE - DEBUT_LECTURE)))

/**
 * Espace entre les lettres, en em, pour retrouver les fins de ligne du film. La police du système
 * s'écarte quand elle est petite ; dans le film, elle est dessinée en grand puis réduite. Mesuré à 14,4 pixels.
 */
export const serrageDe = (taille: number): number => -Math.min(0.035, Math.max(0, 0.0128 + (14.4 - taille) * 0.0052))

export interface PlaceTelephone {
  readonly echelle: number
  /** Décalage vers le bas, en pixels. */
  readonly decalage: number
}

/** Sur un écran étroit, l'iPhone du film se réduit pour laisser la place à la phrase (dessus) et aux mots (dessous). */
export function placerTelephone(
  corps: { readonly haut: number; readonly hauteur: number },
  zone: { readonly hauteur: number; readonly dessus: number; readonly dessous: number },
): PlaceTelephone {
  const libre = Math.max(1, zone.hauteur - zone.dessus - zone.dessous)
  const echelle = Math.min(1, libre / corps.hauteur)
  const demi = (corps.hauteur * echelle) / 2
  const actuel = corps.haut + corps.hauteur / 2
  // Au plus près de sa place dans le film, sans toucher la phrase ni les mots.
  const centre = Math.min(zone.hauteur - zone.dessous - demi, Math.max(zone.dessus + demi, actuel))
  return { echelle, decalage: centre - actuel }
}
