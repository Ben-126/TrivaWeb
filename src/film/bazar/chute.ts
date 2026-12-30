import { MathUtils } from 'three'
import type { Cadre } from '../types'
import type { PlaceSurface, Surface } from './surfaces'

const SURSAUT = 0.42 // la page saute un peu sous le coup avant que son poids l'emporte
const DERIVE = 0.13 // part de la largeur parcourue sur le côté
const TOUR = { rz: 0.95, rx: 0.7, ry: 0.55 }
const AVANCE = { mm: 3, limite: 40.5 } // une page qui tombe passe devant les autres, jamais devant la loupe

/**
 * Une vraie chute : un petit saut, puis la pesanteur, jusqu'à sortir entièrement par le bas.
 * part : temps écoulé, de 0 à 1. cote : -1 à gauche, 1 à droite, et tout ce qui est entre les deux.
 */
export function tomber(place: PlaceSurface, part: number, { taille }: Surface, cadre: Cadre, cote: number): PlaceSurface {
  if (part <= 0) return place
  const diagonale = Math.hypot(taille.largeur, taille.hauteur) * place.echelle
  const bas = -(cadre.hauteur / 2 + diagonale * 0.6)
  const descente = (1 + SURSAUT) * part * part - SURSAUT * part
  return {
    ...place,
    x: place.x + cote * part * cadre.largeur * DERIVE,
    y: place.y + (bas - place.y) * descente,
    rz: place.rz - cote * part * TOUR.rz, rx: place.rx + part * TOUR.rx, ry: place.ry + cote * part * TOUR.ry,
    distance: Math.min(place.distance, Math.max(place.distance - AVANCE.mm, AVANCE.limite)),
  }
}

const EXTINCTION = 0.7 // part du temps où la page passe au noir ; le reste, elle laisse voir ce qu'il y a derrière

/** Une bonne page s'éteint comme une lampe : seule sa phrase reste allumée. */
export function eteindre(place: PlaceSurface, part: number): PlaceSurface {
  if (part <= 0) return place
  return {
    ...place,
    lumiere: place.lumiere * (1 - MathUtils.smoothstep(part, 0, EXTINCTION)),
    opacite: 1 - MathUtils.smoothstep(part, EXTINCTION, 1),
  }
}
