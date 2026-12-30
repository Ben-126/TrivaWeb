import { Group } from 'three'
import { appliquerVue, disposer, vueDuBas, type Disposition } from '../cadrages'
import { COULEURS } from '../constantes'
import type { Acteurs } from '../acteurs'
import type { Moteur } from '../moteur'
import { poseEcran } from '../poses'
import { TexteEcran } from '../texte'
import type { Cadre, SceneFilm } from '../types'

export const QUESTION = 'Pourquoi le ciel est bleu ?'
/** Distance de la loupe à la caméra dans cette scène ; la scène de la porte repart du même endroit. */
export const DISTANCE_LOUPE = 60

interface Flottante {
  readonly texte: string
  /** Place, en part de l'image depuis le centre (y vers le haut) : ordinateur, puis téléphone. */
  readonly large: readonly [number, number]
  readonly haut: readonly [number, number]
  /** 1 : tout près et nette. 0 : loin, petite et floue. */
  readonly proximite: number
}

const FLOTTANTES: readonly Flottante[] = [
  { texte: 'Combien pèse un nuage\u00a0?', large: [0.02, 0.42], haut: [-0.2, 0.44], proximite: 0.25 },
  { texte: 'Est-ce que les poissons dorment\u00a0?', large: [-0.26, 0.35], haut: [-0.07, 0.36], proximite: 0.8 },
  { texte: 'Qui a inventé les frites\u00a0?', large: [0.3, 0.31], haut: [0.18, 0.27], proximite: 0.95 },
  { texte: 'Les chats voient-ils la nuit\u00a0?', large: [-0.36, 0.2], haut: [-0.22, 0.2], proximite: 0.1 },
  { texte: 'C’est loin, Mars\u00a0?', large: [0.4, 0.17], haut: [0.3, -0.03], proximite: 0.45 },
  { texte: 'Comment naît un volcan\u00a0?', large: [0.03, -0.22], haut: [-0.12, -0.24], proximite: 0.55 },
  { texte: 'Quel vélo pour 300\u00a0€\u00a0?', large: [-0.25, -0.32], haut: [0.12, -0.33], proximite: 1 },
  { texte: 'Pourquoi on bâille\u00a0?', large: [0.32, -0.36], haut: [-0.16, -0.42], proximite: 0.3 },
]
const FORCE = { loin: 0.3, pres: 0.62 }
/** Taille des lettres, en part de celle de la question. */
const TAILLE = { large: { loin: 0.25, pres: 0.6 }, haut: { loin: 0.3, pres: 0.52 } }
/** Seules les plus lointaines perdent un peu de netteté : elles restent lisibles. */
const FLOU = { des: 0.35, max: 0.8 }
/** D'où vient la loupe, en part de l'image depuis sa place : de la droite, par le haut (ordinateur) ou par le bas (téléphone). */
const ARRIVEE = { large: { x: 0.75, y: 1.1 }, haut: { x: 0.75, y: -0.3 } }
const QUESTION_DEPART = { echelle: 0.4, force: 0.62 }
/** Elle se penche pour lire : inclinaison, puis regard vers la question (à gauche, ou au-dessus au téléphone), du premier au dernier mot. */
const LECTURE = { penche: 0.2, large: { debut: -0.62, fin: -0.2, monte: 0 }, haut: { debut: -0.35, fin: 0.35, monte: -0.5 } }

/** Scène 1 : des questions flottent, l'une grandit toute seule ; à côté, une simple loupe. */
export class SceneQuestions implements SceneFilm {
  readonly nom = 'questions'
  readonly duree = 3.6
  readonly textes = [QUESTION, ...FLOTTANTES.map(({ texte }) => texte)]
  readonly #groupe = new Group()
  readonly #flottantes = FLOTTANTES.map((modele) => ({ modele, texte: new TexteEcran() }))
  readonly #etat = { eloignement: 0, grandit: 0, arrivee: 0, penchee: 0, lecture: 0 }
  #disposition: Disposition | null = null
  readonly #moteur: Moteur
  readonly #acteurs: Acteurs

  constructor(moteur: Moteur, acteurs: Acteurs) {
    this.#moteur = moteur
    this.#acteurs = acteurs
    this.#groupe.add(...this.#flottantes.map(({ texte }) => texte.objet))
    moteur.ecran.add(this.#groupe)
  }

  animer(timeline: gsap.core.Timeline, debut: number): void {
    timeline
      .to(this.#etat, { grandit: 1, duration: 1.5, ease: 'power2.inOut' }, debut + 0.3)
      .to(this.#etat, { eloignement: 1, duration: 2.3, ease: 'power1.in' }, debut + 0.6)
      .to(this.#etat, { arrivee: 1, duration: 1.5, ease: 'power2.out' }, debut + 0.7)
      // Une fois posée, elle se penche et lit la question, puis se redresse.
      .to(this.#etat, { penchee: 1, duration: 0.5, ease: 'power2.inOut' }, debut + 1.85)
      .to(this.#etat, { lecture: 1, duration: 0.85, ease: 'sine.inOut' }, debut + 2.2)
      .to(this.#etat, { penchee: 0, duration: 0.5, ease: 'power2.inOut' }, debut + 3.05)
  }

  cadrer(cadre: Cadre): void {
    this.#disposition = disposer(cadre)
    const base = this.#disposition.question.taille
    for (const { modele, texte } of this.#flottantes) {
      const { loin, pres } = cadre.portrait ? TAILLE.haut : TAILLE.large
      const flou = Math.max(1 - modele.proximite / FLOU.des, 0) * FLOU.max
      texte.composer({ lignes: [modele.texte], taille: base * (loin + (pres - loin) * modele.proximite), flou, graisse: 600 })
    }
  }

  actualiser(temps: number): void {
    const disposition = this.#disposition
    if (!disposition) return
    const { camera, cadre } = this.#moteur
    const { question, loupe, porte, sol } = this.#acteurs
    const e = this.#etat
    appliquerVue(camera, vueDuBas(cadre))
    this.#moteur.reglerFond(COULEURS.fond)
    porte.reglerHauteur(0)
    sol.regler(0, 0)

    const { question: place } = disposition
    question.placer(
      place.x, place.y,
      QUESTION_DEPART.echelle + (1 - QUESTION_DEPART.echelle) * e.grandit,
      QUESTION_DEPART.force + (1 - QUESTION_DEPART.force) * e.grandit,
    )
    this.#placerFlottantes(temps, cadre)

    // La loupe arrive une seule fois, d'une courbe qui se couche en se posant, et attend à côté de la question.
    const { loupe: repos } = disposition
    const entree = 1 - e.arrivee
    const origine = cadre.portrait ? ARRIVEE.haut : ARRIVEE.large
    loupe.poser(poseEcran(camera, cadre.hauteur, {
      x: repos.x + entree * cadre.largeur * origine.x,
      y: repos.y + entree ** 2 * cadre.hauteur * origine.y,
      echelle: repos.echelle,
    }, DISTANCE_LOUPE))
    loupe.objet.rotateZ(entree * -0.7)
    const lecture = cadre.portrait ? LECTURE.haut : LECTURE.large
    loupe.objet.rotateY((lecture.debut + (lecture.fin - lecture.debut) * e.lecture) * e.penchee)
    loupe.objet.rotateX(lecture.monte * e.penchee)
    loupe.objet.rotateZ(LECTURE.penche * e.penchee)
    loupe.reglerDents(0)
    loupe.reglerNuit(0)
    loupe.reglerVie(1)
  }

  afficher(visible: boolean): void {
    this.#groupe.visible = visible
  }

  #placerFlottantes(temps: number, cadre: Cadre): void {
    const { eloignement } = this.#etat
    this.#flottantes.forEach(({ modele, texte }, i) => {
      const [x, y] = cadre.portrait ? modele.haut : modele.large
      const vitesse = 0.25 + modele.proximite * 0.2
      const derive = 4 + modele.proximite * 12
      const ecart = 1 + eloignement * (0.2 + modele.proximite * 0.9) // les plus proches partent plus vite
      const force = FORCE.loin + (FORCE.pres - FORCE.loin) * modele.proximite
      texte.placer(
        x * cadre.largeur * ecart + Math.sin(temps * vitesse + i * 2.1) * derive,
        y * cadre.hauteur * ecart + Math.cos(temps * vitesse * 0.8 + i * 1.3) * derive * 0.7,
        1 + eloignement * 0.6 * modele.proximite,
        force * (1 - eloignement),
      )
    })
  }
}
