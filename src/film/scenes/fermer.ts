import { MathUtils, PerspectiveCamera, Quaternion, Vector3 } from 'three'
import type { Acteurs } from '../acteurs'
import { appliquerVue, melangerVues, vueSerrure } from '../cadrages'
import { COULEURS } from '../constantes'
import { CLE } from '../loupe'
import type { Moteur } from '../moteur'
import { SERRURE } from '../porte'
import { creerPose, melangerPoses, poseEcran, tailleDuPixel, type PlaceEcran, type Pose } from '../poses'
import { DISTANCE_LOUPE_DEDANS } from '../raccords'
import type { Cadre, SceneFilm } from '../types'
import { ECLAT_DEHORS, placerLoupe, vuePorteEntiere } from '../vues-porte'
import { ECHELLE_CLE, orientationSerrure } from './porte'
import { GRANDE_OUVERTE } from './repondre'

const DEVANT = CLE.bout + 14 // comme à l'ouverture
const DEDANS = CLE.debutDents - 3
const COURBE = 1.6 // la hauteur suit avec un léger retard : une courbe, sans jamais revenir en arrière
const PROFONDEUR = new Vector3(0, 0, 1)

/** Une pose décrite depuis la caméra : elle garde sa place à l'image quand la caméra bouge. */
interface PoseVue {
  readonly place: PlaceEcran
  readonly distance: number
  readonly tourne: Quaternion
}

/** Trajet d'un seul élan, légèrement courbe, sans que la clé rétrécisse en route. */
function glisser(a: PoseVue, b: PoseVue, part: number): PoseVue {
  const geometrique = (x: number, y: number): number => x * (y / x) ** part
  return {
    place: {
      x: MathUtils.lerp(a.place.x, b.place.x, part),
      y: MathUtils.lerp(a.place.y, b.place.y, part ** COURBE),
      echelle: geometrique(a.place.echelle, b.place.echelle),
    },
    distance: geometrique(a.distance, b.distance),
    tourne: a.tourne.clone().slerp(b.tourne, part),
  }
}

/** Scène 6 : la porte se ferme en silence ; la clé fait un tour dans la serrure et en sort. */
export class SceneFermer implements SceneFilm {
  readonly nom = 'fermer'
  readonly duree = 4.8
  readonly textes: readonly string[] = []
  readonly #etat = { ferme: 0, approche: 0, presente: 0, insere: 0, tour: 0, sort: 0, recule: 0, envol: 0 }
  readonly #versSerrure = orientationSerrure()
  /** La caméra telle qu'elle est devant la serrure. */
  readonly #devantSerrure = new PerspectiveCamera()
  readonly #moteur: Moteur
  readonly #acteurs: Acteurs

  constructor(moteur: Moteur, acteurs: Acteurs) {
    this.#moteur = moteur
    this.#acteurs = acteurs
  }

  animer(timeline: gsap.core.Timeline, debut: number): void {
    const e = this.#etat
    timeline
      // Lourde : elle s'ébranle lentement, prend de l'élan, et se pose sans claquer.
      .to(e, { ferme: 1, duration: 1.75, ease: 'power2.inOut' }, debut)
      // La caméra et la clé arrivent ensemble devant la serrure.
      .to(e, { approche: 1, duration: 1.35, ease: 'power2.inOut' }, debut + 0.6)
      .to(e, { presente: 1, duration: 1.45, ease: 'sine.inOut' }, debut + 0.5)
      .to(e, { insere: 1, duration: 0.5, ease: 'sine.inOut' }, debut + 1.9)
      .to(e, { tour: 1, duration: 0.8, ease: 'power2.inOut' }, debut + 2.4)
      .to(e, { sort: 1, duration: 0.5, ease: 'sine.inOut' }, debut + 3.2)
      .to(e, { envol: 1, duration: 1.2, ease: 'sine.inOut' }, debut + 3.55)
      .to(e, { recule: 1, duration: 1.15, ease: 'power2.inOut' }, debut + 3.6)
  }

  cadrer(cadre: Cadre): void {
    this.#devantSerrure.aspect = cadre.largeur / cadre.hauteur
    appliquerVue(this.#devantSerrure, vueSerrure(cadre))
  }

  actualiser(): void {
    const { camera, cadre } = this.#moteur
    const { question, porte, sol, reponse } = this.#acteurs
    const e = this.#etat
    appliquerVue(camera, melangerVues(vuePorteEntiere(cadre), vueSerrure(cadre), e.approche * (1 - e.recule), 1 - (1 - e.approche * (1 - e.recule)) ** 2))
    this.#moteur.reglerFond(COULEURS.fond)
    sol.regler(1, 1)
    question.placer(0, 0, 1, 0)
    porte.reglerHauteur(1)
    porte.reglerOuverture(GRANDE_OUVERTE * (1 - e.ferme))
    porte.reglerCameraDedans(false)
    reponse.objet.visible = e.ferme < 1
    reponse.poser({ grandit: 1, ecrit: 1, range: 1, ecran: 1, citations: [1, 1, 1], fils: [0, 0, 0] })
    this.#poserLoupe(cadre)
  }

  afficher(visible: boolean): void {
    this.#acteurs.reponse.objet.visible = visible
  }

  #poserLoupe(cadre: Cadre): void {
    const { camera } = this.#moteur
    const { loupe } = this.#acteurs
    const e = this.#etat
    const places = placerLoupe(cadre)
    const deFace = (place: PlaceEcran): PoseVue => ({ place, distance: DISTANCE_LOUPE_DEDANS, tourne: new Quaternion() })
    const serrure = this.#voir(melangerPoses(this.#dansLAxe(DEVANT), this.#dansLAxe(DEDANS), e.insere * (1 - e.sort)), cadre)
    const vue = e.envol > 0
      ? glisser(serrure, deFace(places.pourLeVisiteur), e.envol)
      : glisser(deFace(places.devantLaPorte), serrure, e.presente)
    const { position, orientation, echelle } = poseEcran(camera, cadre.hauteur, vue.place, vue.distance)
    loupe.poser({ position, orientation: orientation.multiply(vue.tourne), echelle })
    loupe.reglerDents(1)
    loupe.reglerNuit(0)
    loupe.reglerEclat(ECLAT_DEHORS)
    loupe.reglerVie(Math.max(1 - e.presente, e.envol))
  }

  /** Décrit une pose du monde comme on la voit devant la serrure. */
  #voir({ position, orientation, echelle }: Pose, { hauteur }: Cadre): PoseVue {
    const camera = this.#devantSerrure
    const versCamera = camera.quaternion.clone().invert()
    const local = position.clone().sub(camera.position).applyQuaternion(versCamera)
    const pixel = tailleDuPixel(camera, hauteur, -local.z)
    return {
      place: { x: local.x / pixel, y: local.y / pixel, echelle: echelle / pixel },
      distance: -local.z,
      tourne: versCamera.multiply(orientation),
    }
  }

  /** Clé alignée sur la serrure ; un tour complet, puis elle ressort droite. */
  #dansLAxe(distance: number): Pose {
    const tour = new Quaternion().setFromAxisAngle(PROFONDEUR, -this.#etat.tour * Math.PI * 2)
    return creerPose(SERRURE.clone().add(new Vector3(0, 0, distance * ECHELLE_CLE)), tour.multiply(this.#versSerrure), ECHELLE_CLE)
  }
}
