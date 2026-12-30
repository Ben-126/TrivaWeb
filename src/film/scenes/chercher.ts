import { AdditiveBlending } from 'three'
import type { Acteurs } from '../acteurs'
import { appliquerVue, disposer, vueEntree } from '../cadrages'
import { COULEURS } from '../constantes'
import { MOTS, POP_UPS, PUBS, SITES } from '../contenu'
import { bondir, gesticuler } from '../bazar/gestes'
import { disposerFoule, placeDansLaFoule, PREMIER_RANG, type PlaceDansLaFoule } from '../bazar/foule'
import type { Moteur } from '../moteur'
import { poseEcran, type PlaceEcran } from '../poses'
import { DISTANCE_LOUPE_DEDANS } from '../raccords'
import { TexteEcran } from '../texte'
import type { Cadre, SceneFilm } from '../types'

const DIAMETRE_LOUPE = 108
const DEBUT_JAILLIT = 0.1
const VAGUE = { devant: 1.2, fond: 3 } // durée pendant laquelle les pages partent, l'une après l'autre : le fond se remplit longtemps
const DUREE_JAILLIT = 0.95
const ECLOSION = 0.35
/** Celles-là arrivent exprès plus tard, chacune de son côté : la loupe se tourne vers elles (voir « animer »). */
const ERUPTIONS: ReadonlyMap<string, number> = new Map([
  ['popup-4', 1.7], ['popup-3', 2.25], ['pub-0', 2.05], ['popup-2', 3.1], ['pub-2', 2.95], ['popup-1', 4.05], ['site-3-0', 3.85],
])

/** « Chercher. » à l'écran ; « Trier. » prend sa place à la scène suivante. */
export function placeDeChercher({ largeur, hauteur, portrait }: Cadre): { taille: number; x: number; y: number } {
  return portrait
    ? { taille: largeur * 0.165, x: 0, y: hauteur * 0.035 }
    : { taille: Math.min(largeur * 0.088, hauteur * 0.15), x: 0, y: hauteur * 0.045 }
}

/** La loupe sous le mot, à la fin de la scène. */
export function loupeSousLeMot({ largeur, hauteur, portrait }: Cadre): PlaceEcran {
  return portrait
    ? { x: -largeur * 0.03, y: -hauteur * 0.095, echelle: (largeur * 0.24) / DIAMETRE_LOUPE }
    : { x: -hauteur * 0.02, y: -hauteur * 0.17, echelle: (hauteur * 0.17) / DIAMETRE_LOUPE }
}

/** Scène 3 : on entre, le web déborde de partout. */
export class SceneChercher implements SceneFilm {
  readonly nom = 'chercher'
  readonly duree = 6
  readonly textes: readonly string[] = [MOTS.chercher, ...SITES.map(({ titre }) => titre), ...PUBS.map(({ titre }) => titre), ...POP_UPS.map(({ titre }) => titre)]
  readonly #etat = { mot: 0, avance: 0, regardX: 0, regardY: 0, range: 0, sursaut: 0, penche: 0, non: 0, oui: 0, tac: 0 }
  readonly #jaillit: { part: number }[]
  readonly #mot = new TexteEcran()
  readonly #moteur: Moteur
  readonly #acteurs: Acteurs
  readonly #ouverture: () => number
  #places: readonly PlaceDansLaFoule[] = []

  /** ouverture : part de la porte ouverte, pour deviner le bazar dès la scène précédente. */
  constructor(moteur: Moteur, acteurs: Acteurs, ouverture: () => number) {
    this.#moteur = moteur
    this.#acteurs = acteurs
    this.#ouverture = ouverture
    this.#jaillit = acteurs.bazar.foule.map(() => ({ part: 0 }))
    // Toujours blanc plein, même quand une page lointaine passe derrière lui.
    this.#mot.objet.material.blending = AdditiveBlending
    moteur.ecran.add(this.#mot.objet)
  }

  animer(timeline: gsap.core.Timeline, debut: number): void {
    const e = this.#etat
    const { foule } = this.#acteurs.bazar
    foule.forEach(({ id }, rang) => {
      const fenetre = id.startsWith('popup')
      // Pas de grille ni d'ordre visible : 11 et 42 sont premiers entre eux, chaque page a son tour.
      const tour = ((rang * 11) % foule.length) / foule.length
      const vague = tour * (PREMIER_RANG.has(id) ? VAGUE.devant : VAGUE.fond)
      const depart = debut + (ERUPTIONS.get(id) ?? DEBUT_JAILLIT + vague)
      timeline.to(this.#jaillit[rang], { part: 1, duration: fenetre ? ECLOSION : DUREE_JAILLIT, ease: fenetre ? 'back.out(1.8)' : 'power3.out' }, depart)
    })
    timeline
      .to(e, { avance: 1, duration: this.duree - 0.4, ease: 'sine.inOut' }, debut + 0.4)
      .to(e, { sursaut: 1, duration: 0.7, ease: 'power2.out' }, debut + 0.2)
      .to(e, { range: 1, duration: 0.7, ease: 'power2.inOut' }, debut + 0.65)
      .to(e, { mot: 1, duration: 0.45, ease: 'power3.out' }, debut + 0.85)
      // Une première fenêtre s'ouvre juste au-dessus du mot : elle sursaute encore.
      .to(e, { sursaut: 2, duration: 0.5, ease: 'power1.out' }, debut + 1.75)
      // Ça surgit à gauche, à droite, en bas : elle se tourne à chaque fois, sans quitter sa place, puis revient vers nous.
      .to(e, { regardX: -0.7, regardY: 0.35, penche: 0.3, duration: 0.6, ease: 'power2.inOut' }, debut + 2.4)
      .to(e, { regardX: 0.75, regardY: 0.35, penche: -0.3, duration: 0.75, ease: 'power2.inOut' }, debut + 3.2)
      .to(e, { regardX: 0.45, regardY: -0.45, penche: 0.15, duration: 0.5, ease: 'power2.inOut' }, debut + 4.15)
      .to(e, { regardX: 0, regardY: 0, penche: 0, duration: 0.6, ease: 'power2.inOut' }, debut + 4.85)
  }

  cadrer(cadre: Cadre): void {
    this.#places = disposerFoule(this.#acteurs.bazar.foule, cadre)
    this.#mot.composer({ lignes: [MOTS.chercher], taille: placeDeChercher(cadre).taille })
  }

  /** Pendant la scène de la porte : le bazar attend au fond, dans la pénombre, derrière le battant. */
  annoncer(temps: number): void {
    const visible = this.#ouverture() > 0
    this.#acteurs.bazar.objet.visible = visible
    if (visible) this.#poserFoule(temps)
  }

  actualiser(temps: number): void {
    const { camera, cadre } = this.#moteur
    const { question, porte, sol } = this.#acteurs
    appliquerVue(camera, vueEntree(cadre, 1))
    this.#moteur.reglerFond(COULEURS.noir)
    question.placer(0, 0, 1, 0)
    sol.regler(0, 1)
    porte.reglerHauteur(0)
    porte.reglerCameraDedans(true)
    this.#poserFoule(temps)
    const { mot } = this.#etat
    const place = placeDeChercher(cadre)
    this.#mot.placer(place.x, place.y, 0.8 + 0.2 * mot, mot)
    this.#poserLoupe()
  }

  afficher(visible: boolean): void {
    this.#mot.objet.visible = visible
    this.#acteurs.bazar.objet.visible = visible
  }

  #poserFoule(temps: number): void {
    const { cadre } = this.#moteur
    const { bazar } = this.#acteurs
    for (const fenetre of bazar.cookies) fenetre.cacher()
    bazar.foule.slice(0, bazar.nombre).forEach((surface, rang) => {
      const { part } = this.#jaillit[rang]
      const fenetre = surface.id.startsWith('popup')
      const place = placeDansLaFoule(this.#places[rang], rang, { jaillit: fenetre ? 1 : part, avance: this.#etat.avance, recul: 0 }, cadre, temps)
      // Les fenêtres ne viennent pas du fond : elles éclosent sur place, comme les vraies.
      surface.placer(cadre, fenetre ? { ...place, echelle: place.echelle * part } : place)
    })
  }

  #poserLoupe(): void {
    const { camera, cadre } = this.#moteur
    const { loupe } = this.#acteurs
    const e = this.#etat
    const depart = disposer(cadre).loupeDedans
    const sousLeMot = loupeSousLeMot(cadre)
    const mixer = (a: number, b: number, part: number): number => a + (b - a) * part
    const place = bondir({
      x: mixer(depart.x, sousLeMot.x, e.range), y: mixer(depart.y, sousLeMot.y, e.range), echelle: mixer(depart.echelle, sousLeMot.echelle, e.range),
    }, e)
    loupe.poser(poseEcran(camera, cadre.hauteur, place, DISTANCE_LOUPE_DEDANS))
    loupe.objet.rotateY(e.regardX)
    loupe.objet.rotateX(-e.regardY)
    gesticuler(loupe, e)
    loupe.reglerDents(1)
    loupe.reglerNuit(1)
    loupe.reglerVie(1)
    loupe.reglerGrossissement(0, this.#moteur) // en dernier : les pages sont en place
  }
}
