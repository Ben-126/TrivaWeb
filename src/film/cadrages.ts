import { MathUtils, Matrix4, Vector3, type PerspectiveCamera } from 'three'
import type { PlaceEcran } from './poses'
import { PORTE } from './constantes'
import { SERRURE } from './porte'
import type { Cadre } from './types'

/** Position de la caméra, point visé et ouverture. */
export interface PriseDeVue {
  readonly position: Vector3
  readonly cible: Vector3
  readonly champ: number
  /** Où tombe l'axe de la caméra, en part de la largeur depuis le centre : décale l'image sans pencher la porte. */
  readonly axe?: number
}

const HAUT = new Vector3(0, 1, 0)

/** « regard » : avancement du point visé, qui peut précéder celui de la caméra. */
export function melangerVues(depart: PriseDeVue, arrivee: PriseDeVue, part: number, regard = part): PriseDeVue {
  return {
    position: depart.position.clone().lerp(arrivee.position, part),
    cible: depart.cible.clone().lerp(arrivee.cible, regard),
    champ: MathUtils.lerp(depart.champ, arrivee.champ, part),
    axe: MathUtils.lerp(depart.axe ?? 0, arrivee.axe ?? 0, part),
  }
}

export function appliquerVue(camera: PerspectiveCamera, vue: PriseDeVue): void {
  camera.position.copy(vue.position)
  camera.quaternion.setFromRotationMatrix(new Matrix4().lookAt(vue.position, vue.cible, HAUT))
  camera.fov = vue.champ
  camera.view = vue.axe ? { enabled: true, fullWidth: 1, fullHeight: 1, offsetX: -vue.axe, offsetY: 0, width: 1, height: 1 } : null
}

/** Vue d'en bas : la porte est haute comme un immeuble. */
export function vueDuBas({ portrait }: Cadre): PriseDeVue {
  return portrait
    ? { position: new Vector3(0, 9, 138), cible: new Vector3(0, 62, 0), champ: 66 }
    : { position: new Vector3(0, 7, 100), cible: new Vector3(0, 47, 0), champ: 58 }
}

/** De trois quarts, tout près de la serrure : la clé entre par la droite. */
export function vueSerrure({ portrait }: Cadre): PriseDeVue {
  const autour = (x: number, y: number, z: number): Vector3 => SERRURE.clone().add(new Vector3(x, y, z))
  return portrait
    ? { position: autour(-16, 6, 48), cible: autour(3.2, 0, 2), champ: 42 }
    : { position: autour(-14, 5, 24), cible: autour(4.5, -1.8, 2), champ: 38 }
}

const ENTREE = {
  large: { depart: new Vector3(0, 30, 96), regard: 0.12, champ: 50 },
  haut: { depart: new Vector3(0, 45, 158), regard: 0.1, champ: 62 },
}
const ARRIVEE = new Vector3(0, PORTE.hauteur / 2, -40)
const LONGUEUR_REGARD = 30

/** Face à la porte, assez bas pour voir le pied du battant tourner, puis droit dans le noir. avance : de 0 à 1. */
export function vueEntree({ portrait }: Cadre, avance: number): PriseDeVue {
  const { depart, regard, champ } = portrait ? ENTREE.haut : ENTREE.large
  const position = depart.clone().lerp(ARRIVEE, avance)
  // On monte pendant l'avancée, sans jamais toucher le bord de l'ouverture.
  const cible = position.clone().add(new Vector3(0, regard * LONGUEUR_REGARD * (1 - avance), -LONGUEUR_REGARD))
  return { position, cible, champ }
}

export interface Disposition {
  readonly question: { readonly lignes: readonly string[]; readonly taille: number; readonly x: number; readonly y: number }
  readonly loupe: PlaceEcran
  /** Loupe dans le noir, devant les pages. */
  readonly loupeDedans: PlaceEcran
}

const DIAMETRE_LOUPE = 108 // millimètres du modèle

/** Plus l'écran est trapu, plus la question monte : la serrure, elle, reste à la même hauteur. Largeur sur hauteur, puis part de la hauteur. */
const HAUTEUR_QUESTION = { elance: 0.46, trapu: 0.56, bas: 0.1, haut: 0.15 } as const

function hauteurDeLaQuestion(largeur: number, hauteur: number): number {
  const { elance, trapu, bas, haut } = HAUTEUR_QUESTION
  return hauteur * MathUtils.mapLinear(MathUtils.clamp(largeur / hauteur, elance, trapu), elance, trapu, bas, haut)
}

/** Place de la question et de la loupe à l'écran, en pixels CSS depuis le centre. */
export function disposer({ largeur, hauteur, portrait }: Cadre): Disposition {
  if (portrait) {
    const taille = Math.min(largeur * 0.115, hauteur * 0.07)
    return {
      question: { lignes: ['Pourquoi le ciel', 'est bleu\u00a0?'], taille, x: 0, y: hauteurDeLaQuestion(largeur, hauteur) },
      loupe: { x: largeur * 0.02, y: -hauteur * 0.1, echelle: (largeur * 0.27) / DIAMETRE_LOUPE },
      loupeDedans: { x: -largeur * 0.05, y: -hauteur * 0.12, echelle: (largeur * 0.36) / DIAMETRE_LOUPE },
    }
  }
  const taille = Math.min(largeur * 0.0555, hauteur * 0.13)
  return {
    question: { lignes: ['Pourquoi le ciel est bleu\u00a0?'], taille, x: -taille * 1.25, y: hauteur * 0.02 },
    loupe: { x: taille * 5.35, y: hauteur * 0.035, echelle: (taille * 1.8) / DIAMETRE_LOUPE },
    loupeDedans: { x: 0, y: -hauteur * 0.06, echelle: (hauteur * 0.24) / DIAMETRE_LOUPE },
  }
}
