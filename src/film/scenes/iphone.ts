import { MathUtils, Vector3 } from 'three'
import type { Acteurs } from '../acteurs'
import { appliquerVue, melangerVues, type PriseDeVue } from '../cadrages'
import { COULEURS, PORTE } from '../constantes'
import { placeIphone } from '../iphone'
import type { Moteur } from '../moteur'
import type { SceneFilm } from '../types'
import { vuePorteEntiere } from '../vues-porte'

const HAUT = new Vector3(0, 1, 0)
const CENTRE = new Vector3(0, PORTE.hauteur / 2, -PORTE.epaisseur / 2)
const DE_COTE = -0.72 // radians : assez pour voir l'épaisseur et les boutons
const AU_LOIN = 0.17 // hauteur de la porte à l'image quand on est le plus loin, en part de l'image
const MONTEE = 0.24 // radians : on la voit d'un peu au-dessus, posée au milieu d'un sol immense

/** Tourner autour de l'iPhone sur fond blanc, c'est le voir tourner dans une main. */
function tournerAutour(vue: PriseDeVue, angle: number): PriseDeVue {
  const tourner = (point: Vector3): Vector3 => point.clone().sub(CENTRE).applyAxisAngle(HAUT, angle).add(CENTRE)
  return { ...vue, position: tourner(vue.position), cible: tourner(vue.cible) }
}

/** Distance, hauteur de vue et taille à l'image d'un cadrage de face. */
function mesurerVue({ position, cible, champ }: PriseDeVue): { taille: number; montee: number } {
  const distance = position.distanceTo(cible)
  return { taille: PORTE.hauteur / (2 * distance * Math.tan(MathUtils.degToRad(champ) / 2)), montee: Math.asin((position.y - cible.y) / distance) }
}

/**
 * Un seul mouvement de grue : l'immeuble devient minuscule au milieu du sol, puis revient, objet qu'on tient en main.
 * La taille à l'image varie en proportion, pour que l'œil sente une vitesse régulière.
 */
function vueDeGrue(depart: PriseDeVue, arrivee: PriseDeVue, part: number): PriseDeVue {
  const [a, b] = [mesurerVue(depart), mesurerVue(arrivee)]
  const loin = Math.sin(Math.PI * part) ** 2
  const taille = Math.exp(MathUtils.lerp(MathUtils.lerp(Math.log(a.taille), Math.log(b.taille), part), Math.log(AU_LOIN), loin))
  const montee = MathUtils.lerp(a.montee, b.montee, part) + MONTEE * loin
  const { cible, champ, axe } = melangerVues(depart, arrivee, part)
  const distance = PORTE.hauteur / (2 * taille * Math.tan(MathUtils.degToRad(champ) / 2))
  return { position: cible.clone().add(new Vector3(0, Math.sin(montee), Math.cos(montee)).multiplyScalar(distance)), cible, champ, axe }
}

/** Scène 8 : on recule très loin, la porte géante devient minuscule, le sol s'efface, elle revient : c'était un iPhone. */
export class SceneIphone implements SceneFilm {
  readonly nom = 'iphone'
  readonly duree = 6.6
  readonly textes: readonly string[] = []
  readonly #etat = { recule: 0, sol: 1, cote: 0, arrondi: 0, metal: 0, bord: 0, boutons: 0, ecran: 0, allume: 0 }
  readonly #moteur: Moteur
  readonly #acteurs: Acteurs

  constructor(moteur: Moteur, acteurs: Acteurs) {
    this.#moteur = moteur
    this.#acteurs = acteurs
  }

  animer(timeline: gsap.core.Timeline, debut: number): void {
    const e = this.#etat
    timeline
      .to(e, { recule: 1, duration: 5.3, ease: 'sine.inOut' }, debut + 0.1)
      .to(e, { sol: 0, duration: 0.9, ease: 'none' }, debut + 2.7)
      .to(e, { cote: 1, duration: 1.7, ease: 'sine.inOut' }, debut + 1.9)
      .to(e, { arrondi: 1, duration: 0.8, ease: 'power2.inOut' }, debut + 2.9)
      .to(e, { ecran: 1, duration: 0.45, ease: 'none' }, debut + 2.9)
      .to(e, { metal: 1, duration: 0.6, ease: 'none' }, debut + 3)
      // Quand il est assez près pour qu'on le voie : le trait de lumière glisse et devient le bord de l'iPhone.
      .to(e, { bord: 1, duration: 1.15, ease: 'sine.inOut' }, debut + 4.05)
      .to(e, { boutons: 1, duration: 0.35, ease: 'power2.out' }, debut + 3.5)
      .to(e, { cote: 0, duration: 1.8, ease: 'sine.inOut' }, debut + 3.6)
      .to(e, { allume: 1, duration: 0.4, ease: 'power1.in' }, debut + 5.35)
  }

  cadrer(): void {
    // Rien à préparer : tout se calcule depuis le cadre du moteur.
  }

  actualiser(): void {
    const { camera, cadre } = this.#moteur
    const { question, porte, sol, iphone, loupe } = this.#acteurs
    const e = this.#etat
    appliquerVue(camera, tournerAutour(vueDeGrue(vuePorteEntiere(cadre), placeIphone(cadre).vue, e.recule), e.cote * DE_COTE))
    this.#moteur.reglerFond(COULEURS.fond)
    sol.regler(e.sol, e.sol)
    question.placer(0, 0, 1, 0)
    porte.reglerHauteur(1)
    porte.reglerOuverture(0)
    porte.reglerCameraDedans(false)
    iphone.poser({ ...e, vitre: e.cote * e.metal })
    loupe.objet.visible = false
  }

  afficher(visible: boolean): void {
    if (visible) return
    this.#acteurs.iphone.ranger()
    this.#acteurs.loupe.objet.visible = true
  }
}
