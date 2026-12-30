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
  { texte: 'Combien pèse un nuage\u00a0?', large: [0.02, 0.42], haut: [0.2, 0.44], proximite: 0.25 },
  { texte: 'Est-ce que les poissons dorment\u00a0?', large: [-0.26, 0.35], haut: [-0.1, 0.36], proximite: 0.8 },
  { texte: 'Qui a inventé les frites\u00a0?', large: [0.34, 0.31], haut: [0.18, 0.27], proximite: 0.95 },
  { texte: 'Les chats voient-ils la nuit\u00a0?', large: [-0.36, 0.2], haut: [-0.22, 0.2], proximite: 0.1 },
  { texte: 'C’est loin, Mars\u00a0?', large: [0.4, 0.17], haut: [0.3, -0.03], proximite: 0.45 },
  { texte: 'Comment naît un volcan\u00a0?', large: [0.03, -0.22], haut: [-0.12, -0.24], proximite: 0.55 },
  { texte: 'Quel vélo pour 300\u00a0€\u00a0?', large: [-0.25, -0.32], haut: [0.12, -0.33], proximite: 1 },
  { texte: 'Pourquoi on bâille\u00a0?', large: [0.32, -0.36], haut: [-0.16, -0.42], proximite: 0.3 },
]
const FORCE = { loin: 0.24, pres: 0.52 }
const FLOU_MAX = 3.2
const QUESTION_DEPART = { echelle: 0.36, force: 0.5 }

/** Scène 1 : des questions flottent, l'une grandit toute seule ; à côté, une simple loupe. */
export class SceneQuestions implements SceneFilm {
  readonly nom = 'questions'
  readonly duree = 3
  readonly textes = [QUESTION, ...FLOTTANTES.map(({ texte }) => texte)]
  readonly #groupe = new Group()
  readonly #flottantes = FLOTTANTES.map((modele) => ({ modele, texte: new TexteEcran() }))
  readonly #etat = { eloignement: 0, grandit: 0, arrivee: 0, lecture: 0 }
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
      .to(this.#etat, { eloignement: 1, duration: 1.9, ease: 'power1.in' }, debut + 0.6)
      .to(this.#etat, { arrivee: 1, duration: 0.9, ease: 'power2.out' }, debut + 0.75)
      .to(this.#etat, { lecture: 1, duration: 1.1, ease: 'power2.inOut' }, debut + 1.6)
  }

  cadrer(cadre: Cadre): void {
    this.#disposition = disposer(cadre)
    const base = this.#disposition.question.taille
    for (const { modele, texte } of this.#flottantes) {
      const taille = base * (cadre.portrait ? 0.3 + modele.proximite * 0.17 : 0.25 + modele.proximite * 0.2)
      texte.composer({ lignes: [modele.texte], taille, flou: (1 - modele.proximite) * FLOU_MAX, graisse: 600 })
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

    // La loupe arrive par la droite, glisse sur la question comme pour la lire, puis se range à côté.
    const { loupe: repos } = disposition
    const passage = Math.sin(Math.PI * Math.min(e.lecture, 1))
    const entree = 1 - e.arrivee
    const glisse = cadre.portrait ? { x: 0.05 * cadre.largeur, y: place.y - repos.y } : { x: -question.largeur * 0.3, y: 0 }
    loupe.poser(poseEcran(camera, cadre.hauteur, {
      x: repos.x + entree * cadre.largeur * 0.75 + passage * glisse.x,
      y: repos.y + entree * cadre.hauteur * 0.12 + passage * glisse.y,
      echelle: repos.echelle,
    }, DISTANCE_LOUPE))
    loupe.objet.rotateZ(entree * -0.7 + passage * 0.12)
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
      const derive = 5 + modele.proximite * 7
      const ecart = 1 + eloignement * (0.35 + modele.proximite * 0.5) // les plus proches partent plus vite
      const force = FORCE.loin + (FORCE.pres - FORCE.loin) * modele.proximite
      texte.placer(
        x * cadre.largeur * ecart + Math.sin(temps * vitesse + i * 2.1) * derive,
        y * cadre.hauteur * ecart + Math.cos(temps * vitesse * 0.8 + i * 1.3) * derive * 0.7,
        1 + eloignement * 0.25 * modele.proximite,
        force * (1 - eloignement),
      )
    })
  }
}
