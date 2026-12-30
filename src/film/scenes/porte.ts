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
import type { Cadre, SceneFilm } from '../types'
import { DISTANCE_LOUPE, QUESTION } from './questions'

const ECHELLE_CLE = 0.07 // ses dents entrent dans la serrure
const ECHELLE_PIED = 0.045 // minuscule au pied de la porte
const SAUTS = 3
const DISTANCE_DEDANS = 30
const SEUIL_DEDANS = 1.5 // l'ouverture remplit alors toute l'image : le changement de fond ne se voit pas

/** Oriente la clé vers la porte, dents en bas. Dans le modèle, le manche va vers (1,-1,0) et les dents vers (1,1,0). */
function orientationSerrure(): Quaternion {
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
    porte: 0, sol: 0, descente: 0, montee: 0, approche: 0, question: 1, demiTour: 0, dents: 0,
    presente: 0, insere: 0, tour: 0, ouverture: 0, entree: 0, avance: 0, envol: 0,
  }
  readonly #versSerrure = orientationSerrure()
  readonly #moteur: Moteur
  readonly #acteurs: Acteurs
  #disposition: Disposition | null = null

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
      .to(e, { descente: 1, duration: 1.3, ease: 'power2.inOut' }, debut + 0.5)
      .to(e, { montee: 1, duration: 1.6, ease: 'power1.inOut' }, debut + 1.95)
      .to(e, { question: 0, duration: 0.5, ease: 'none' }, debut + 3.2)
      .to(e, { approche: 1, duration: 1.4, ease: 'power2.inOut' }, debut + 3.0)
      .to(e, { demiTour: 1, duration: 0.8, ease: 'power2.inOut' }, debut + 4.1)
      .to(e, { dents: 1, duration: 0.6, ease: 'power2.out' }, debut + 4.55)
      .to(e, { presente: 1, duration: 0.7, ease: 'power2.inOut' }, debut + 5.4)
      .to(e, { insere: 1, duration: 0.4, ease: 'power2.in' }, debut + 6.1)
      .to(e, { tour: 1, duration: 0.5, ease: 'power2.inOut' }, debut + 6.55)
      .to(e, { ouverture: 1, duration: 1.7, ease: 'power2.inOut' }, debut + 7.25)
      .to(e, { entree: 1, duration: 1.1, ease: 'power2.inOut' }, debut + 7)
      .to(e, { avance: 1, duration: 1.6, ease: 'power2.inOut' }, debut + 8.2)
      .to(e, { envol: 1, duration: 1.2, ease: 'power2.inOut' }, debut + 8.1)
  }

  cadrer(cadre: Cadre): void {
    this.#disposition = disposer(cadre)
  }

  actualiser(): void {
    const disposition = this.#disposition
    if (!disposition) return
    const { camera, cadre } = this.#moteur
    const { question, porte, sol } = this.#acteurs
    const e = this.#etat
    // Le regard part avant la caméra : la loupe reste dans l'image pendant qu'elle monte.
    const versSerrure = melangerVues(vueDuBas(cadre), vueSerrure(cadre), e.approche, 1 - (1 - e.approche) ** 2)
    appliquerVue(camera, melangerVues(versSerrure, vueEntree(cadre, e.avance), e.entree, e.entree ** 2))

    const dedans = camera.position.z < SEUIL_DEDANS
    this.#moteur.reglerFond(dedans ? COULEURS.noir : COULEURS.fond)
    porte.reglerHauteur(e.porte)
    porte.reglerOuverture(e.ouverture)
    porte.reglerCameraDedans(dedans)
    sol.regler(dedans ? 0 : e.sol, e.porte)
    question.placer(disposition.question.x, disposition.question.y, 1, e.question)
    this.#poserLoupe(disposition)
  }

  afficher(): void {
    // Tous les objets de cette scène sont partagés : rien à cacher.
  }

  #poserLoupe(disposition: Disposition): void {
    const { camera, cadre } = this.#moteur
    const { loupe, porte } = this.#acteurs
    const e = this.#etat
    let pose = poseEcran(camera, cadre.hauteur, disposition.loupe, DISTANCE_LOUPE)
    pose = melangerPoses(pose, this.#auPied(), e.descente)
    pose = melangerPoses(pose, this.#devantSerrure(), e.montee)
    pose = melangerPoses(pose, this.#dansAxe(CLE.bout + 14), e.presente)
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
    loupe.objet.rotateY(e.demiTour * Math.PI * 2)
    loupe.reglerDents(e.dents)
    loupe.reglerNuit(e.envol)
    loupe.reglerVie(Math.max(1 - e.presente, e.envol))
  }

  #auPied(): Pose {
    return creerPose(new Vector3(6, 5.5, 18), this.#moteur.camera.quaternion.clone(), ECHELLE_PIED)
  }

  /** Près de la serrure, face à la caméra ; elle y monte par petits bonds. */
  #devantSerrure(): Pose {
    const { montee } = this.#etat
    const bond = Math.abs(Math.sin(montee * Math.PI * SAUTS)) * 3 * (1 - montee)
    const x = this.#moteur.cadre.portrait ? 4 : 10
    return creerPose(SERRURE.clone().add(new Vector3(x, 1 + bond, 5)), this.#moteur.camera.quaternion.clone(), ECHELLE_CLE)
  }

  /** Clé alignée sur la serrure, le centre de l'anneau à « distance » mm (du modèle) de la porte. */
  #dansAxe(distance: number): Pose {
    const tour = new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), (this.#etat.tour * Math.PI) / 2)
    return creerPose(SERRURE.clone().add(new Vector3(0, 0, distance * ECHELLE_CLE)), tour.multiply(this.#versSerrure), ECHELLE_CLE)
  }
}
