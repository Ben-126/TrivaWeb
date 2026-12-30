import { MathUtils, Quaternion, Vector3, type PerspectiveCamera } from 'three'

export interface Pose {
  readonly position: Vector3
  readonly orientation: Quaternion
  readonly echelle: number
}

export function creerPose(position: Vector3, orientation = new Quaternion(), echelle = 1): Pose {
  return { position, orientation, echelle }
}

/** Passe d'une pose à l'autre ; l'échelle change en proportion, pour un mouvement régulier à l'œil. */
export function melangerPoses(depart: Pose, arrivee: Pose, part: number): Pose {
  if (part <= 0) return depart
  if (part >= 1) return arrivee
  return {
    position: depart.position.clone().lerp(arrivee.position, part),
    orientation: depart.orientation.clone().slerp(arrivee.orientation, part),
    echelle: depart.echelle * (arrivee.echelle / depart.echelle) ** part,
  }
}

/** Taille, dans le monde, d'un pixel CSS vu à cette distance de la caméra. */
export function tailleDuPixel(camera: PerspectiveCamera, hauteur: number, distance: number): number {
  return (2 * distance * Math.tan(MathUtils.degToRad(camera.fov) / 2)) / hauteur
}

/** Écart entre le centre de l'image et l'axe de la caméra, en pixels CSS (voir PriseDeVue.axe). */
export function axeEnPixels(camera: PerspectiveCamera, hauteur: number): number {
  return camera.view?.enabled ? -camera.view.offsetX * camera.aspect * hauteur : 0
}

export interface PlaceEcran {
  /** Pixels CSS depuis le centre de l'image, y vers le haut. */
  readonly x: number
  readonly y: number
  /** Pixels CSS par millimètre du modèle. */
  readonly echelle: number
}

/** Pose qui tient à cet endroit de l'écran, face à la caméra. */
export function poseEcran(camera: PerspectiveCamera, hauteur: number, place: PlaceEcran, distance: number): Pose {
  const pixel = tailleDuPixel(camera, hauteur, distance)
  const position = new Vector3((place.x - axeEnPixels(camera, hauteur)) * pixel, place.y * pixel, -distance).applyQuaternion(camera.quaternion).add(camera.position)
  return { position, orientation: camera.quaternion.clone(), echelle: place.echelle * pixel }
}
