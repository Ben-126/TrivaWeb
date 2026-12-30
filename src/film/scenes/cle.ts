import { MathUtils } from 'three'
import type { Acteurs } from '../acteurs'
import { gesticuler } from '../bazar/gestes'
import { appliquerVue } from '../cadrages'
import { COULEURS } from '../constantes'
import { PHRASES_DU_FILM } from '../contenu'
import type { Moteur } from '../moteur'
import { poseEcran, tailleDuPixel } from '../poses'
import { DISTANCE_LOUPE_DEDANS } from '../raccords'
import { TexteEcran } from '../texte'
import type { Cadre, SceneFilm } from '../types'
import { ECLAT_DEHORS, placerLoupe, placerPhraseCle, vuePorteEntiere } from '../vues-porte'

/** Là où la clé sort de l'image, et d'où elle revient à la scène 9 : tout contre nous, sous le bord (en hauteurs d'image). */
export const SORTIE = { distance: 3.2, sousLImage: 1.75 } as const

const CHUTE = 4 // elle vient d'abord droit vers nous

/** Scène 7 : la clé vient vers le visiteur, s'arrête, puis sort de l'écran par l'avant. */
export class SceneCle implements SceneFilm {
  readonly nom = 'cle'
  readonly duree = 4.8
  readonly textes: readonly string[] = [PHRASES_DU_FILM.cle]
  readonly #etat = { phrase: 0, adieu: 0, avance: 0, non: 0, oui: 0, sursaut: 0, tac: 0, penche: 0 }
  readonly #phrase = new TexteEcran()
  readonly #moteur: Moteur
  readonly #acteurs: Acteurs

  constructor(moteur: Moteur, acteurs: Acteurs) {
    this.#moteur = moteur
    this.#acteurs = acteurs
    moteur.ecran.add(this.#phrase.objet)
  }

  animer(timeline: gsap.core.Timeline, debut: number): void {
    const e = this.#etat
    timeline
      .to(e, { phrase: 1, duration: 0.4, ease: 'power2.out' }, debut + 0.05)
      .to(e, { oui: 1, duration: 1, ease: 'sine.inOut' }, debut + 0.6)
      .to(e, { penche: 0.22, duration: 1, ease: 'sine.inOut' }, debut + 2.9)
      .to(e, { avance: 1, duration: 1.35, ease: 'power2.in' }, debut + 3.2)
      .to(e, { adieu: 1, duration: 0.45, ease: 'none' }, debut + 3.35) // la phrase est partie avant que la clé passe devant
  }

  cadrer(cadre: Cadre): void {
    this.#phrase.composer(placerPhraseCle(cadre, PHRASES_DU_FILM.cle))
  }

  actualiser(): void {
    const { camera, cadre } = this.#moteur
    const { question, porte, sol } = this.#acteurs
    const e = this.#etat
    appliquerVue(camera, vuePorteEntiere(cadre))
    this.#moteur.reglerFond(COULEURS.fond)
    sol.regler(1, 1)
    question.placer(0, 0, 1, 0)
    porte.reglerHauteur(1)
    porte.reglerOuverture(0)
    porte.reglerCameraDedans(false)
    const { x, y } = placerPhraseCle(cadre, PHRASES_DU_FILM.cle)
    this.#phrase.placer(x, y, 1, e.phrase * (1 - e.adieu))
    this.#poserLoupe(cadre)
  }

  afficher(visible: boolean): void {
    this.#phrase.objet.visible = visible
    if (!visible) this.#acteurs.loupe.objet.visible = true
  }

  /** Sa taille réelle ne change pas : elle grandit à l'image parce qu'elle s'approche. */
  #poserLoupe(cadre: Cadre): void {
    const { camera } = this.#moteur
    const { loupe } = this.#acteurs
    const e = this.#etat
    const repos = placerLoupe(cadre).pourLeVisiteur
    const distance = DISTANCE_LOUPE_DEDANS * (SORTIE.distance / DISTANCE_LOUPE_DEDANS) ** e.avance
    const grossit = tailleDuPixel(camera, cadre.hauteur, DISTANCE_LOUPE_DEDANS) / tailleDuPixel(camera, cadre.hauteur, distance)
    const place = {
      x: repos.x * (1 - e.avance),
      y: MathUtils.lerp(repos.y, -SORTIE.sousLImage * cadre.hauteur, e.avance ** CHUTE),
      echelle: repos.echelle * grossit,
    }
    loupe.poser(poseEcran(camera, cadre.hauteur, place, distance))
    gesticuler(loupe, e)
    loupe.reglerDents(1)
    loupe.reglerNuit(0)
    loupe.reglerEclat(ECLAT_DEHORS)
    loupe.reglerVie(1)
    loupe.objet.visible = e.avance < 1
  }
}
