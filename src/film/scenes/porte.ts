import { Matrix4, Quaternion, Vector3 } from 'three'
import type { Acteurs } from '../acteurs'
import {
  appliquerVue, disposer, melangerVues, vueDuBas, vueEntree, vueSerrure, type Disposition,
} from '../cadrages'
import { COULEURS } from '../constantes'
import { CLE } from '../loupe'
import type { Moteur } from '../moteur'
import { SERRURE } from '../porte'
import { creerPose, melangerPoses, poseEcran, type Pose } from '../poses'
import { TrajetLoupe } from '../trajet'
import type { Cadre, SceneFilm } from '../types'
import { DISTANCE_LOUPE, QUESTION } from './questions'

export const ECHELLE_CLE = 0.07 // ses dents entrent dans la serrure
const DISTANCE_DEDANS = 30
/** Elle lève la tête vers la porte qui monte : vers le haut, et un peu vers elle. */
const REGARD_PORTE = { haut: -0.55, cote: -0.3 }
/** Quand les dents sortent, elle tressaille : elle grandit un instant et tourne un peu. */
const FIERTE = { grossit: 0.09, tourne: 0.2 }
const DECOLLE = 0.035 // la porte cède d'un doigt, puis son poids suit
const SEUIL_DEDANS = 1.5 // l'ouverture remplit alors toute l'image : le changement de fond ne se voit pas

/** Oriente la clé vers la porte, dents en bas. Dans le modèle, le manche va vers (1,-1,0) et les dents vers (1,1,0). */
export function orientationSerrure(): Quaternion {
  const r = Math.SQRT1_2
  const modele = new Matrix4().makeBasis(new Vector3(r, -r, 0), new Vector3(r, r, 0), new Vector3(0, 0, 1))
  const monde = new Matrix4().makeBasis(new Vector3(0, 0, -1), new Vector3(0, -1, 0), new Vector3(-1, 0, 0))
  return new Quaternion().setFromRotationMatrix(monde.multiply(modele.transpose()))
}

/** Scène 2 : la porte se dresse derrière la question ; la loupe devient la clé, ouvre, et on entre. */
export class ScenePorte implements SceneFilm {
  readonly nom = 'porte'
  readonly duree = 10
  readonly textes: readonly string[] = [QUESTION]
  readonly #etat = {
    porte: 0, sol: 0, vol: 0, approche: 0, question: 1, demiTour: 0, dents: 0,
    regard: 0, fierte: 0, presente: 0, insere: 0, tour: 0, ouverture: 0, entree: 0, avance: 0, envol: 0,
  }
  readonly #versSerrure = orientationSerrure()
  readonly #moteur: Moteur
  readonly #acteurs: Acteurs
  #disposition: Disposition | null = null
  #trajet: TrajetLoupe | null = null

  constructor(moteur: Moteur, acteurs: Acteurs) {
    this.#moteur = moteur
    this.#acteurs = acteurs
  }

  /** Part de la porte ouverte, de 0 à 1. */
  get ouverture(): number { return this.#etat.ouverture }

  animer(timeline: gsap.core.Timeline, debut: number): void {
    const e = this.#etat
    timeline
      .to(e, { sol: 1, duration: 0.6, ease: 'none' }, debut)
      .to(e, { porte: 1, duration: 1.7, ease: 'power2.inOut' }, debut + 0.15)
      .to(e, { regard: 1, duration: 0.7, ease: 'power2.inOut' }, debut + 0.35)
      .to(e, { regard: 0, duration: 0.8, ease: 'power2.inOut' }, debut + 1.35)
      .to(e, { vol: 1, duration: 3.4, ease: 'sine.inOut' }, debut + 1.1)
      .to(e, { question: 0, duration: 0.5, ease: 'none' }, debut + 3.2)
      .to(e, { approche: 1, duration: 2, ease: 'power2.inOut' }, debut + 2.5)
      .to(e, { demiTour: 1, duration: 0.8, ease: 'power2.inOut' }, debut + 4.25)
      .to(e, { dents: 1, duration: 0.55, ease: 'power2.out' }, debut + 4.7)
      .to(e, { fierte: 1, duration: 0.5, ease: 'power1.out' }, debut + 4.88)
      .to(e, { presente: 1, duration: 0.7, ease: 'power2.inOut' }, debut + 5.4)
      .to(e, { insere: 1, duration: 0.4, ease: 'power2.in' }, debut + 6.1)
      .to(e, { tour: 1, duration: 0.5, ease: 'power2.inOut' }, debut + 6.55)
      .to(e, { ouverture: DECOLLE, duration: 0.25, ease: 'power3.out' }, debut + 7)
      .to(e, { ouverture: 1, duration: 1.75, ease: 'power2.inOut' }, debut + 7.25)
      .to(e, { entree: 1, duration: 1.1, ease: 'power2.inOut' }, debut + 7)
      .to(e, { avance: 1, duration: 1.6, ease: 'power2.inOut' }, debut + 8.2)
      .to(e, { envol: 1, duration: 1.2, ease: 'power2.inOut' }, debut + 8.1)
  }

  cadrer(cadre: Cadre): void {
    const disposition = disposer(cadre)
    const position = SERRURE.clone().add(new Vector3(cadre.portrait ? 4 : 10, 1, 5))
    this.#disposition = disposition
    this.#trajet = new TrajetLoupe(cadre, disposition.loupe, DISTANCE_LOUPE, { position, echelle: ECHELLE_CLE })
  }

  actualiser(): void {
    const [disposition, trajet] = [this.#disposition, this.#trajet]
    if (!disposition || !trajet) return
    const { camera, cadre } = this.#moteur
    const { question, porte, sol } = this.#acteurs
    const e = this.#etat
    // Le regard part avant la caméra : la loupe reste dans l'image pendant la fin de son vol.
    const versSerrure = melangerVues(vueDuBas(cadre), vueSerrure(cadre), e.approche, 1 - (1 - e.approche) ** 2)
    appliquerVue(camera, melangerVues(versSerrure, vueEntree(cadre, e.avance), e.entree, e.entree ** 2))

    const dedans = camera.position.z < SEUIL_DEDANS
    this.#moteur.reglerFond(dedans ? COULEURS.noir : COULEURS.fond)
    porte.reglerHauteur(e.porte)
    porte.reglerOuverture(e.ouverture)
    porte.reglerCameraDedans(dedans)
    sol.regler(dedans ? 0 : e.sol, e.porte)
    question.placer(disposition.question.x, disposition.question.y, 1, e.question)
    this.#poserLoupe(disposition, trajet)
  }

  afficher(): void {
    // Tous les objets de cette scène sont partagés : rien à cacher.
  }

  #poserLoupe(disposition: Disposition, trajet: TrajetLoupe): void {
    const { camera, cadre } = this.#moteur
    const { loupe, porte } = this.#acteurs
    const e = this.#etat
    let pose = melangerPoses(trajet.poser(e.vol, camera), this.#dansAxe(CLE.bout + 14), e.presente)
    pose = melangerPoses(pose, this.#dansAxe(CLE.debutDents - 3), e.insere)
    if (e.ouverture > 0) {
      const mouvement = porte.mouvementBattant()
      pose = creerPose(
        pose.position.clone().applyMatrix4(mouvement),
        new Quaternion().setFromRotationMatrix(mouvement).multiply(pose.orientation),
        pose.echelle,
      )
    }
    pose = melangerPoses(pose, poseEcran(camera, cadre.hauteur, disposition.loupeDedans, DISTANCE_DEDANS), e.envol)
    loupe.poser(pose)
    // Elle pivote sur elle-même avant de montrer ses dents.
    loupe.objet.rotateY(e.demiTour * Math.PI * 2 + REGARD_PORTE.cote * e.regard)
    loupe.objet.rotateX(REGARD_PORTE.haut * e.regard)
    const fierte = Math.sin(Math.PI * e.fierte)
    loupe.objet.rotateZ((cadre.portrait ? -FIERTE.tourne : FIERTE.tourne) * fierte) // au téléphone, vers le bas : les dents restent dans l'image
    loupe.objet.scale.multiplyScalar(1 + FIERTE.grossit * fierte)
    loupe.reglerDents(e.dents)
    loupe.reglerNuit(e.envol)
    loupe.reglerVie(Math.max(1 - e.presente, e.envol))
  }

  /** Clé alignée sur la serrure, le centre de l'anneau à « distance » mm (du modèle) de la porte. */
  #dansAxe(distance: number): Pose {
    const tour = new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), (this.#etat.tour * Math.PI) / 2)
    return creerPose(SERRURE.clone().add(new Vector3(0, 0, distance * ECHELLE_CLE)), tour.multiply(this.#versSerrure), ECHELLE_CLE)
  }
}
