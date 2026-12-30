import { AdditiveBlending, MathUtils } from 'three'
import type { Acteurs } from '../acteurs'
import { disposerFoule, melangerPlaces, placeDansLaFoule, varier, type PlaceDansLaFoule } from '../bazar/foule'
import { bondir, gesticuler } from '../bazar/gestes'
import { BONNES, creerEtat, DUREE_TRI, ecrirePartition, rangDePassage, suitUneImage, type EtatPage, type EtatTri } from '../bazar/partition'
import { PhraseEnMots } from '../bazar/phrase'
import { ID_VIDEO, poseDansLeNoir, type PlaceSurface, type Surface } from '../bazar/surfaces'
import { appliquerVue, vueEntree } from '../cadrages'
import { COULEURS } from '../constantes'
import { BONNES_PAGES, MOTS, POP_UP_COOKIES } from '../contenu'
import type { Moteur } from '../moteur'
import { poseEcran, type PlaceEcran } from '../poses'
import { DISTANCE_LOUPE_DEDANS, DISTANCE_RACCORD, finDuTri, type FinDuTri, type ImageEnPlace } from '../raccords'
import { TexteEcran } from '../texte'
import type { Cadre, SceneFilm } from '../types'
import { loupeSousLeMot, placeDeChercher } from './chercher'

const DIAMETRE_LOUPE = 108
const DISTANCE = { examen: 44, devantImage: 43.9, chute: 40.5, cookies: 38 } // la loupe est à 30, les phrases en place à 48
const ECART_DE_RANG = 0.1
const CHANGE_DE_COTE = 0.8 // part de l'arrivée
const AVANCE_EN_TOMBANT = 3 // une page qui tombe passe devant les autres
const PAGE_ENTIERE = { largeur: 360, hauteur: 480 }
const GROSSISSEMENT_MAX = 1.15 // les petites surfaces ne remplissent pas toute la place
const FACE = { rx: 0, ry: 0, rz: 0, lumiere: 1, opacite: 1 }
/** Place des trois premiers retours des cookies, en points depuis le centre de la page, et leur inclinaison. */
const RETOURS = [
  { x: 22, y: 62, rz: -0.05, sens: 0.3 }, { x: 34, y: 26, rz: 0.04, sens: 1.5 }, { x: -12, y: 10, rz: -0.08, sens: -0.4 },
] as const
const VIE_EN_EXAMEN = 0.45
/** Sur une image large, les phrases en place pâlissent pendant qu'une autre les survole : les mots ne se mélangent pas. */
const RETRAIT = 0.88

/** Où se tient la page examinée, et sa taille en pixels CSS par point. */
function placeDExamen({ largeur, hauteur, portrait }: Cadre): { x: number; y: number; echelle: number } {
  return portrait
    ? { x: 0, y: -hauteur * 0.05, echelle: Math.min((largeur * 0.8) / PAGE_ENTIERE.largeur, (hauteur * 0.52) / PAGE_ENTIERE.hauteur) }
    : { x: largeur * 0.06, y: -hauteur * 0.03, echelle: (hauteur * 0.68) / PAGE_ENTIERE.hauteur }
}

/** Scène 4 : la loupe trie, doucement, puis de plus en plus vite ; il reste trois phrases bleues dans le noir. */
export class SceneTrier implements SceneFilm {
  readonly nom = 'trier'
  readonly duree = DUREE_TRI
  readonly textes: readonly string[] = [MOTS.trier, POP_UP_COOKIES, ...BONNES_PAGES.map(({ phrase }) => phrase)]
  readonly #etat: EtatTri
  readonly #chercher = new TexteEcran()
  readonly #trier = new TexteEcran()
  readonly #phrases = BONNES.map((_, index) => new PhraseEnMots(index))
  readonly #moteur: Moteur
  readonly #acteurs: Acteurs
  #places: readonly PlaceDansLaFoule[] = []
  #fin: FinDuTri | null = null

  constructor(moteur: Moteur, acteurs: Acteurs) {
    this.#moteur = moteur
    this.#acteurs = acteurs
    this.#etat = creerEtat(acteurs.bazar.foule, acteurs.bazar.cookies)
    // Toujours blanc : sur les pages assombries, l'inversion habituelle donnerait des teintes bleutées.
    this.#trier.objet.material.blending = AdditiveBlending
    moteur.ecran.add(this.#chercher.objet, this.#trier.objet)
    moteur.scene.add(...this.#phrases.map(({ objet }) => objet))
  }

  animer(timeline: gsap.core.Timeline, debut: number): void {
    ecrirePartition(timeline, debut, this.#etat)
  }

  cadrer(cadre: Cadre): void {
    const fin = finDuTri(cadre)
    this.#fin = fin
    this.#places = disposerFoule(this.#acteurs.bazar.foule, cadre)
    this.#chercher.composer({ lignes: [MOTS.chercher], taille: placeDeChercher(cadre).taille })
    this.#trier.composer({ lignes: [fin.mot.texte], taille: Math.max(fin.mot.taille, placeDeChercher(cadre).taille) })
    this.#phrases.forEach((phrase, i) => { phrase.cadrer(fin.phrases[i]) })
  }

  actualiser(temps: number): void {
    if (!this.#fin) return
    const { camera, cadre } = this.#moteur
    const { question, porte, sol } = this.#acteurs
    appliquerVue(camera, vueEntree(cadre, 1))
    this.#moteur.reglerFond(COULEURS.noir)
    question.placer(0, 0, 1, 0)
    sol.regler(0, 1)
    porte.reglerHauteur(0)
    porte.reglerCameraDedans(true)
    this.#poserMots(cadre, this.#fin)
    this.#poserPages(cadre, this.#fin, temps)
    this.#poserCookies(cadre, temps)
    this.#poserLoupe(cadre, this.#fin)
  }

  afficher(visible: boolean): void {
    this.#acteurs.bazar.objet.visible = visible
    for (const { objet } of [this.#chercher, this.#trier, ...this.#phrases]) objet.visible = visible
  }

  #poserMots(cadre: Cadre, { mot }: FinDuTri): void {
    const e = this.#etat.scene
    const depart = placeDeChercher(cadre)
    const compose = Math.max(mot.taille, depart.taille)
    this.#chercher.placer(depart.x, depart.y, 0.88 + 0.12 * e.chercher, e.chercher)
    const taille = depart.taille * (mot.taille / depart.taille) ** e.mot
    this.#trier.placer(
      MathUtils.lerp(depart.x, mot.x, e.mot), MathUtils.lerp(depart.y, mot.y, e.mot), (taille / compose) * (0.8 + 0.2 * e.trier), e.trier,
    )
  }

  #poserPages(cadre: Cadre, fin: FinDuTri, temps: number): void {
    const { bazar } = this.#acteurs
    bazar.foule.slice(0, bazar.nombre).forEach((surface, rang) => {
      const page = this.#etat.pages.get(surface.id)
      if (!page) return
      const place = this.#placeDePage(surface, rang, page, cadre, fin, temps)
      if (page.chute >= 1) surface.cacher()
      else surface.placer(cadre, place)
      const index = BONNES.findIndex((id) => id === surface.id)
      if (index >= 0) this.#poserPhrase(index, place, cadre, fin)
    })
  }

  #placeDePage(surface: Surface, rang: number, page: EtatPage, cadre: Cadre, fin: FinDuTri, temps: number): PlaceSurface {
    const foule = placeDansLaFoule(this.#places[rang], rang, { jaillit: 1, avance: 1, recul: this.#etat.scene.recul }, cadre, temps)
    const examen = placeDExamen(cadre)
    const { largeur, hauteur } = surface.taille
    const devant: PlaceSurface = {
      ...FACE, x: examen.x, y: examen.y, distance: DISTANCE.examen + rangDePassage(surface.id) * ECART_DE_RANG, rz: varier(rang, 5) * 0.05,
      echelle: examen.echelle * Math.min(PAGE_ENTIERE.largeur / largeur, PAGE_ENTIERE.hauteur / hauteur, GROSSISSEMENT_MAX),
    }
    const arrive = melangerPlaces(foule, devant, page.venir)
    const venue = cadre.portrait && suitUneImage(surface.id) ? passerDevant(arrive, page.venir) : arrive
    if (page.range > 0) return melangerPlaces(venue, placeRangee(surface, fin), page.range)
    if (page.efface > 0) return { ...venue, opacite: 1 - page.efface }
    return page.chute > 0 ? tomber(venue, page.chute, surface, cadre, varier(rang, 6)) : venue
  }

  #poserPhrase(index: number, page: PlaceSurface, cadre: Cadre, fin: FinDuTri): void {
    const place = fin.phrases[index]
    const arrivee = { ...FACE, x: place.gauche, y: place.haut, distance: DISTANCE_RACCORD, echelle: PhraseEnMots.echelle(place) }
    const presence = cadre.portrait ? 1 : 1 - RETRAIT * this.#passage(index)
    this.#phrases[index].poser(poseDansLeNoir(cadre, page), poseDansLeNoir(cadre, arrivee), this.#etat.phrases[index], presence)
  }

  /** 1 quand une phrase suivante, en vol, passe devant celle-ci ; 0 sinon. */
  #passage(index: number): number {
    return Math.max(0, ...this.#etat.phrases.slice(index + 1).map(({ nuit, vol }) => nuit * (1 - vol ** 3)))
  }

  #poserCookies(cadre: Cadre, temps: number): void {
    const { cookies } = this.#acteurs.bazar
    const examen = placeDExamen(cadre)
    RETOURS.forEach(({ x, y, rz, sens }, i) => {
      const { surgit, ecarte } = this.#etat.cookies[i]
      if (surgit <= 0 || ecarte >= 1) { cookies[i].cacher(); return }
      const echelle = Math.min(examen.echelle, (cadre.largeur * 0.96) / cookies[i].taille.largeur)
      const place: PlaceSurface = {
        ...FACE, x: examen.x + x * examen.echelle, y: examen.y + y * examen.echelle, distance: DISTANCE.cookies + 0.5, echelle: echelle * surgit, rz,
      }
      const tombee = tomber(place, ecarte ** 1.6, cookies[i], cadre, sens)
      cookies[i].placer(cadre, { ...tombee, x: tombee.x + sens * ecarte * cadre.largeur * 0.25, distance: place.distance })
    })
    this.#poserDerniereFenetre(cadre, temps)
  }

  /** La quatrième : énorme, seule au milieu du noir, jusqu'au coup de clé. */
  #poserDerniereFenetre(cadre: Cadre, temps: number): void {
    const fenetre = this.#acteurs.bazar.cookies[3]
    const { surgit } = this.#etat.cookies[3]
    const { envol } = this.#etat.scene
    if (surgit <= 0 || envol >= 1) { fenetre.cacher(); return }
    const { x, y, echelle } = placeDerniereFenetre(cadre, fenetre)
    const respire = 1 + Math.sin(temps * 5) * 0.012
    fenetre.placer(cadre, {
      ...FACE, distance: DISTANCE.cookies,
      x: x + envol * (cadre.largeur * 0.5 + fenetre.taille.largeur * echelle),
      y: y + envol * (cadre.hauteur * 0.5 + fenetre.taille.largeur * echelle),
      echelle: echelle * surgit * respire * (1 - 0.35 * envol),
      rz: -envol * 5.5, rx: envol * 1.2,
    })
  }

  #poserLoupe(cadre: Cadre, fin: FinDuTri): void {
    const { camera } = this.#moteur
    const { loupe, bazar } = this.#acteurs
    const l = this.#etat.loupe
    const examen = placeDExamen(cadre)
    const surLaPage = { x: examen.x + l.x * examen.echelle, y: examen.y + l.y * examen.echelle, echelle: (l.taille * examen.echelle) / DIAMETRE_LOUPE }
    let place = melangerEcran(loupeSousLeMot(cadre), surLaPage, l.venir)
    place = melangerEcran(place, placeDeFrappe(cadre, bazar.cookies[3]), l.frappe)
    place = bondir(melangerEcran(place, fin.loupe, l.repos), l)
    const pose = poseEcran(camera, cadre.hauteur, place, DISTANCE_LOUPE_DEDANS)
    loupe.poser(pose)
    // Quand elle examine, elle nous fait face : le verre grossit alors droit derrière lui.
    const { x, y } = camera.worldToLocal(pose.position.clone())
    loupe.objet.rotateY(Math.atan2(-x, DISTANCE_LOUPE_DEDANS) * l.grossit)
    loupe.objet.rotateX(Math.atan2(y, DISTANCE_LOUPE_DEDANS) * l.grossit)
    gesticuler(loupe, l)
    loupe.reglerGrossissement(l.grossit)
    loupe.reglerDents(1)
    loupe.reglerNuit(1)
    loupe.reglerVie(1 - (1 - VIE_EN_EXAMEN) * l.grossit)
  }
}

/**
 * Au téléphone, l'image qu'on range est encore au milieu quand la page suivante arrive de derrière.
 * La page s'efface, change de côté pendant qu'elle est invisible, et revient devant l'image.
 */
function passerDevant(place: PlaceSurface, venir: number): PlaceSurface {
  if (venir < CHANGE_DE_COTE) return { ...place, opacite: 1 - venir / CHANGE_DE_COTE }
  return { ...place, distance: DISTANCE.devantImage, opacite: (venir - CHANGE_DE_COTE) / (1 - CHANGE_DE_COTE) }
}

function placeRangee({ id }: Surface, { schema, video }: FinDuTri): PlaceSurface {
  const { x, y, largeur }: ImageEnPlace = id === ID_VIDEO ? video : schema
  return { ...FACE, x, y, distance: DISTANCE_RACCORD, echelle: largeur / LARGEUR_IMAGE }
}
const LARGEUR_IMAGE = 320 // points, voir bazar/surfaces.ts

/** Tombe jusqu'à sortir entièrement par le bas, en tournant un peu. */
function tomber(place: PlaceSurface, part: number, { taille }: Surface, cadre: Cadre, sens: number): PlaceSurface {
  if (part <= 0) return place
  const diagonale = Math.hypot(taille.largeur, taille.hauteur) * place.echelle
  const bas = -(cadre.hauteur / 2 + diagonale * 0.6)
  return {
    ...place, y: MathUtils.lerp(place.y, bas, part), rz: place.rz + sens * part * 1.1, rx: place.rx + part * 0.5,
    distance: Math.min(place.distance, Math.max(place.distance - AVANCE_EN_TOMBANT, DISTANCE.chute)),
  }
}

function melangerEcran(depart: PlaceEcran, arrivee: PlaceEcran, part: number): PlaceEcran {
  return {
    x: MathUtils.lerp(depart.x, arrivee.x, part), y: MathUtils.lerp(depart.y, arrivee.y, part),
    echelle: depart.echelle * (arrivee.echelle / depart.echelle) ** part,
  }
}

function placeDerniereFenetre({ largeur, hauteur, portrait }: Cadre, { taille }: Surface): { x: number; y: number; echelle: number } {
  return { x: 0, y: hauteur * 0.02, echelle: (largeur * (portrait ? 0.92 : 0.5)) / taille.largeur }
}

/** En bas à gauche de la fenêtre : la clé part d'en bas et l'envoie vers le haut, à droite. */
function placeDeFrappe(cadre: Cadre, fenetre: Surface): PlaceEcran {
  const { x, y, echelle } = placeDerniereFenetre(cadre, fenetre)
  const diametre = Math.min(cadre.largeur * 0.3, cadre.hauteur * 0.24)
  return {
    x: x - (fenetre.taille.largeur / 2) * echelle * (cadre.portrait ? 0.45 : 0.72),
    y: y - (fenetre.taille.hauteur / 2) * echelle - diametre * 0.42,
    echelle: diametre / DIAMETRE_LOUPE,
  }
}
