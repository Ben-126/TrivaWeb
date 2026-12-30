import { CubicBezierCurve, MathUtils, PerspectiveCamera, Quaternion, Vector2, Vector3 } from 'three'
import { appliquerVue, vueDuBas, vueSerrure, type PriseDeVue } from './cadrages'
import { creerPose, poseEcran, tailleDuPixel, type PlaceEcran, type Pose } from './poses'
import type { Cadre } from './types'

/** Points de contrôle, en part de l'image : elle s'écarte un peu vers la droite, monte, et revient vers la serrure. */
const ELAN = {
  large: { depart: new Vector2(0.03, 0.05), arrivee: new Vector2(0.12, 0) },
  haut: { depart: new Vector2(0.24, 0), arrivee: new Vector2(0.24, -0.02) },
}
const PENTE = 0.3 // part de la direction du mouvement qu'elle suit : elle se penche, sans se coucher
const DIRECTION_DROITE = (3 * Math.PI) / 4 // son manche traîne derrière elle quand elle va vers le haut et la gauche
const FACE = new Vector3(0, 0, 1)

function voir(vue: PriseDeVue): PerspectiveCamera {
  const camera = new PerspectiveCamera()
  appliquerVue(camera, vue)
  camera.updateMatrixWorld()
  return camera
}

/**
 * Le vol de la loupe, de sa place à côté de la question jusqu'à la serrure : une seule courbe, dessinée sur l'image.
 * La caméra avance pendant ce temps ; la courbe, elle, reste la même à l'écran, donc sans aucun à-coup.
 */
export class TrajetLoupe {
  readonly #hauteur: number
  readonly #courbe: CubicBezierCurve
  /** Profondeur et échelle dans le monde, au départ et à l'arrivée. */
  readonly #profondeurs: readonly [number, number]
  readonly #echelles: readonly [number, number]

  constructor(cadre: Cadre, place: PlaceEcran, distance: number, arrivee: { readonly position: Vector3; readonly echelle: number }) {
    this.#hauteur = cadre.hauteur
    const depart = poseEcran(voir(vueDuBas(cadre)), cadre.hauteur, place, distance)
    const camera = voir(vueSerrure(cadre))
    const local = camera.worldToLocal(arrivee.position.clone())
    const pixel = tailleDuPixel(camera, cadre.hauteur, -local.z)
    const elan = cadre.portrait ? ELAN.haut : ELAN.large
    const image = new Vector2(cadre.largeur, cadre.hauteur)
    const [debut, fin] = [new Vector2(place.x, place.y), new Vector2(local.x / pixel, local.y / pixel)]
    this.#courbe = new CubicBezierCurve(
      debut, debut.clone().add(elan.depart.clone().multiply(image)), fin.clone().add(elan.arrivee.clone().multiply(image)), fin,
    )
    this.#profondeurs = [depart.position.z, arrivee.position.z]
    this.#echelles = [depart.echelle, arrivee.echelle]
  }

  /** part : 0 à côté de la question, 1 devant la serrure. Elle fait face à la caméra, penchée dans le sens du vol. */
  poser(part: number, camera: PerspectiveCamera): Pose {
    // Elle file d'abord vers le fond : elle est minuscule bien avant d'arriver.
    const loin = 1 - (1 - part) ** 2
    const { x, y } = this.#courbe.getPoint(part)
    const versElle = poseEcran(camera, this.#hauteur, { x, y, echelle: 1 }, 1).position.sub(camera.position)
    const profondeur = MathUtils.lerp(...this.#profondeurs, loin)
    const position = versElle.multiplyScalar((profondeur - camera.position.z) / versElle.z).add(camera.position)
    return creerPose(position, camera.quaternion.clone().multiply(this.#pencher(part)), MathUtils.lerp(...this.#echelles, loin))
  }

  #pencher(part: number): Quaternion {
    const { x, y } = this.#courbe.getTangent(part)
    const ecart = MathUtils.euclideanModulo(Math.atan2(y, x) - DIRECTION_DROITE + Math.PI, 2 * Math.PI) - Math.PI
    return new Quaternion().setFromAxisAngle(FACE, ecart * PENTE * Math.sin(Math.PI * part))
  }
}
