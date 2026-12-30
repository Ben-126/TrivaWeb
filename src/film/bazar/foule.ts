import { MathUtils } from 'three'
import type { Cadre } from '../types'
import type { PlaceSurface, Surface } from './surfaces'

/*
 * La foule des pages : un tunnel autour du mot « Chercher. ». Chaque page a sa place à l'écran
 * une fois arrivée, et une profondeur ; la faire venir du fond, c'est seulement réduire sa profondeur.
 */

export interface PlaceDansLaFoule {
  /** Place à l'écran une fois arrivée, en part de la demi-image. */
  readonly x: number
  readonly y: number
  /** 1 : tout près. 3 : trois fois plus loin, donc trois fois plus petite. */
  readonly profondeur: number
  readonly rz: number
}

type Choix = readonly [id: string, x: number, y: number, profondeur: number, rz: number]

/** Les pages du premier rang, placées à la main : ce sont elles qu'on lit. */
const PREMIER_RANG_LARGE: readonly Choix[] = [
  ['site-0-0', -0.72, 0.56, 1.05, 0.09], ['site-1-2', 0.74, 0.7, 1, -0.06], ['pub-1', 0.33, 0.68, 1.02, 0.12],
  ['site-2-2', -0.62, -0.74, 1, -0.07], ['pub-0', -0.8, -0.12, 0.98, 0.13], ['popup-2', 0.76, 0.06, 0.95, -0.08],
  ['site-3-0', 0.76, -0.68, 1.05, 0.07], ['site-4-0', -0.27, 0.95, 1.2, -0.05], ['site-8-0', 0.34, -0.98, 1.15, -0.09],
  ['video', -0.16, -0.8, 1.15, 0.06], ['schema', 0.05, 0.82, 1.35, -0.07], ['popup-1', 0.5, -0.36, 1.2, 0.05],
  ['site-6-1', 1.04, -0.28, 1.1, 0.1], ['site-5-0', -1.06, 0.2, 1.1, -0.08], ['popup-3', -0.47, -0.32, 1.15, -0.1],
  ['pub-2', 1.0, 0.34, 1.05, 0.05], ['popup-4', -0.12, 0.46, 1.25, 0.05],
]
const PREMIER_RANG_HAUT: readonly Choix[] = [
  ['site-0-0', -0.46, 0.72, 1, 0.08], ['site-1-2', 0.72, 0.9, 1.1, -0.07], ['pub-1', 0.5, 0.36, 1, 0.1],
  ['site-2-2', -0.4, -0.8, 1, -0.06], ['pub-0', -0.6, 0.35, 1.08, -0.1], ['popup-2', 0.46, -0.4, 1, -0.07],
  ['site-3-0', 0.66, -0.76, 1.05, 0.08], ['site-4-0', 0.12, 1.02, 1.15, 0.05], ['site-8-0', -0.9, -0.52, 1.15, 0.07],
  ['video', 0.2, -1, 1.05, -0.08], ['schema', 0.1, 0.56, 1.3, -0.05], ['popup-1', -0.52, -0.35, 1.05, 0.08],
  ['site-6-1', 1.36, -0.08, 1.15, -0.04], ['site-5-0', -1.4, 0.04, 1.2, 0.05], ['popup-3', 0.1, -0.56, 1.2, 0.06],
  ['pub-2', 0.98, 0.56, 1.1, 0.08], ['popup-4', -0.1, 0.3, 1.15, -0.05],
]

const ANGLE_D_OR = Math.PI * (3 - Math.sqrt(5))
/** Portrait : hauteur réservée au mot, en part de la largeur, et décalage du mot, en part de la hauteur (voir placeDeChercher). */
const BANDE_DU_MOT = { demi: 0.12, centre: 0.035 }
const SUR_LE_COTE = 1.2 // ces pages-là ne montrent qu'un bord, à côté du mot
const MARGE_AVANCEE = 1.12 // les pages grandissent encore un peu quand on avance
const FOND = { pres: 1.3, loin: 2.5, rayonPres: 0.98, rayonLoin: 0.64 }

/** Un nombre entre -1 et 1, toujours le même pour le même rang. */
export function varier(rang: number, graine: number): number {
  return Math.sin(rang * 12.9898 + graine * 78.233)
}

const demiHauteurDe = ({ taille }: Surface, profondeur: number, cadre: Cadre): number =>
  (Math.hypot(taille.largeur * 0.16, taille.hauteur) * echelleDeBase(cadre)) / profondeur / 2

/** Écarte vers le haut ou le bas une page qui toucherait le mot. */
function degager(y: number, demiPage: number, { largeur, hauteur }: Cadre): number {
  const centre = BANDE_DU_MOT.centre * hauteur
  const ecart = largeur * BANDE_DU_MOT.demi + demiPage * MARGE_AVANCEE
  const pixels = (y * hauteur) / 2
  if (Math.abs(pixels - centre) >= ecart) return y
  return ((centre + (pixels < centre ? -ecart : ecart)) * 2) / hauteur
}

/** Les autres remplissent le tunnel derrière, de plus en plus loin. En portrait, on dégage les côtés du mot. */
function placerAuFond(surface: Surface, rang: number, nombre: number, cadre: Cadre): PlaceDansLaFoule {
  const part = nombre > 1 ? rang / (nombre - 1) : 0
  const angle = rang * ANGLE_D_OR + 0.4
  const rayon = MathUtils.lerp(FOND.rayonPres, FOND.rayonLoin, part) + varier(rang, 1) * 0.06
  const profondeur = MathUtils.lerp(FOND.pres, FOND.loin, part)
  const y = Math.sin(angle) * rayon
  return {
    x: Math.cos(angle) * rayon * 1.12,
    y: cadre.portrait ? degager(y, demiHauteurDe(surface, profondeur, cadre), cadre) : y,
    profondeur,
    rz: varier(rang, 2) * 0.16,
  }
}

/** Les pages du premier rang, et donc les plus lues. */
export const PREMIER_RANG: ReadonlySet<string> = new Set(PREMIER_RANG_LARGE.map(([id]) => id))

export function disposerFoule(foule: readonly Surface[], cadre: Cadre): PlaceDansLaFoule[] {
  const choix = new Map((cadre.portrait ? PREMIER_RANG_HAUT : PREMIER_RANG_LARGE).map(([id, x, y, profondeur, rz]) => [id, { x, y, profondeur, rz }]))
  const autres = foule.filter(({ id }) => !choix.has(id))
  return foule.map((surface) => {
    const place = choix.get(surface.id)
    if (!place) return placerAuFond(surface, autres.indexOf(surface), autres.length, cadre)
    if (!cadre.portrait || Math.abs(place.x) > SUR_LE_COTE) return place
    return { ...place, y: degager(place.y, demiHauteurDe(surface, place.profondeur, cadre), cadre) }
  })
}

export interface EtatFoule {
  /** 0 : au fond, dans la pénombre. 1 : arrivée. */
  readonly jaillit: number
  /** On avance dans le tunnel, de 0 à 1. */
  readonly avance: number
  /** 1 : la foule recule et s'assombrit, pour laisser la scène à la page examinée. */
  readonly recul: number
}

export const DISTANCE_FOULE = 62 // d'une page de profondeur 1 à la caméra
const PROFONDEUR_DEPART = { min: 3.4, ecart: 1.6 }
const AVANCEE = 0.13
const RECUL = 0.45
const LUMIERE = { fond: 0.17, loin: 0.5, recul: 0.3 }
const FLOTTEMENT = 5
const TAILLE = { large: 0.00112, haut: 0.00152, hautMax: 0.00085 } // pixels par point, en part de la hauteur ou de la largeur
const TOURNE_VERS_LE_CENTRE = { x: 0.2, y: 0.3 }

/** Taille des pages de profondeur 1, en pixels CSS par point. */
export function echelleDeBase({ largeur, hauteur, portrait }: Cadre): number {
  return portrait ? Math.min(largeur * TAILLE.haut, hauteur * TAILLE.hautMax) : Math.min(hauteur * TAILLE.large, largeur * 0.00068)
}

export function placeDansLaFoule(place: PlaceDansLaFoule, rang: number, etat: EtatFoule, cadre: Cadre, temps: number): PlaceSurface {
  const { jaillit, avance, recul } = etat
  const depart = PROFONDEUR_DEPART.min + PROFONDEUR_DEPART.ecart * Math.abs(varier(rang, 3))
  const profondeur = (depart ** (1 - jaillit) * place.profondeur ** jaillit - AVANCEE * avance * jaillit) * (1 + RECUL * recul)
  const ecart = place.profondeur / profondeur
  const flotte = FLOTTEMENT / profondeur
  const eloignement = MathUtils.clamp((place.profondeur - 1) / (FOND.loin - 1), 0, 1)
  const lumiere = MathUtils.lerp(LUMIERE.fond, MathUtils.lerp(1, LUMIERE.loin, eloignement), Math.min(jaillit * 1.6, 1))
  return {
    x: (place.x * ecart * cadre.largeur) / 2 + Math.sin(temps * 0.6 + rang * 1.7) * flotte,
    y: (place.y * ecart * cadre.hauteur) / 2 + Math.cos(temps * 0.5 + rang * 2.3) * flotte,
    distance: DISTANCE_FOULE * profondeur,
    echelle: echelleDeBase(cadre) / profondeur,
    rx: place.y * TOURNE_VERS_LE_CENTRE.x,
    ry: -place.x * TOURNE_VERS_LE_CENTRE.y,
    rz: place.rz + (1 - jaillit) * varier(rang, 4) * 0.9,
    lumiere: lumiere * MathUtils.lerp(1, LUMIERE.recul, recul),
    opacite: 1,
  }
}

/** Passe d'une place à l'autre ; tailles et distances changent en proportion. */
export function melangerPlaces(depart: PlaceSurface, arrivee: PlaceSurface, part: number): PlaceSurface {
  if (part <= 0) return depart
  if (part >= 1) return arrivee
  const mixer = (a: number, b: number): number => a + (b - a) * part
  return {
    x: mixer(depart.x, arrivee.x), y: mixer(depart.y, arrivee.y),
    distance: depart.distance * (arrivee.distance / depart.distance) ** part,
    echelle: depart.echelle * (arrivee.echelle / depart.echelle) ** part,
    rx: mixer(depart.rx, arrivee.rx), ry: mixer(depart.ry, arrivee.ry), rz: mixer(depart.rz, arrivee.rz),
    lumiere: mixer(depart.lumiere, arrivee.lumiere), opacite: mixer(depart.opacite, arrivee.opacite),
  }
}
