import { MathUtils } from 'three'
import type { Acteurs } from '../acteurs'
import { appliquerVue, melangerVues } from '../cadrages'
import { COULEURS } from '../constantes'
import { REPONSE } from '../contenu'
import type { EcransDeFin } from '../ecrans-fin'
import { IPHONE_COMPLET, placeIphone } from '../iphone'
import type { Moteur } from '../moteur'
import type { SceneFilm } from '../types'
import type { EtatVerrou } from '../verrou/verrou'
import { vueFinale } from '../vues-fin'

const ACCUEIL_ASSOMBRI = 0.3 // derrière l'app qui s'ouvre

/** Scène 10 : l'app s'ouvre depuis son icône, avec toute son interface et la même réponse à la même place. */
export class SceneApp implements SceneFilm {
  readonly nom = 'app'
  readonly duree = 3.2
  readonly textes: readonly string[] = [...REPONSE.phrases, ...REPONSE.sources.map(({ nom }) => nom)]
  readonly #etat = { ouvre: 0, approche: 0, credit: 0 }
  readonly #moteur: Moteur
  readonly #acteurs: Acteurs
  readonly #ecrans: EcransDeFin
  readonly #verrou: () => EtatVerrou

  constructor(moteur: Moteur, acteurs: Acteurs, ecrans: EcransDeFin, verrou: () => EtatVerrou) {
    this.#moteur = moteur
    this.#acteurs = acteurs
    this.#ecrans = ecrans
    this.#verrou = verrou
  }

  /** Présence du crédit de la vidéo, de 0 à 1 : c'est la fin du film. */
  get credit(): number { return this.#etat.credit }

  animer(timeline: gsap.core.Timeline, debut: number): void {
    const e = this.#etat
    timeline
      .to(e, { ouvre: 1, duration: 1.2, ease: 'power2.inOut' }, debut + 0.25)
      .to(e, { approche: 1, duration: 1.7, ease: 'sine.inOut' }, debut + 0.25)
      .to(e, { credit: 1, duration: 0.4, ease: 'none' }, debut + 2.2)
  }

  cadrer(): void {
    // Rien à préparer : tout se calcule depuis le cadre du moteur.
  }

  actualiser(): void {
    const { camera, cadre } = this.#moteur
    const { question, porte, sol, iphone, loupe } = this.#acteurs
    const e = this.#etat
    appliquerVue(camera, melangerVues(placeIphone(cadre).vue, vueFinale(cadre), e.approche))
    this.#moteur.reglerFond(COULEURS.fond)
    sol.regler(0, 0)
    question.placer(0, 0, 1, 0)
    porte.reglerHauteur(1)
    porte.reglerOuverture(0)
    porte.reglerCameraDedans(false)
    iphone.poser({ ...IPHONE_COMPLET, allume: MathUtils.lerp(1, ACCUEIL_ASSOMBRI, e.ouvre) })
    this.#ecrans.poserVerrou(1, 0)
    this.#ecrans.poserApp(e.ouvre)
    loupe.objet.visible = false
  }

  afficher(visible: boolean): void {
    if (visible) return
    this.#ecrans.ranger(this.#verrou().ouvert)
    this.#acteurs.loupe.objet.visible = true
  }
}
