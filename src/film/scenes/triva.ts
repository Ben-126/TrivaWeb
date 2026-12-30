import {
  CustomBlending, MathUtils, Mesh, MeshBasicMaterial, OneFactor, OneMinusSrcAlphaFactor, PlaneGeometry, SrcAlphaFactor, ZeroFactor,
} from 'three'
import type { Acteurs } from '../acteurs'
import { appliquerVue, type PriseDeVue } from '../cadrages'
import { COULEURS, ORDRE } from '../constantes'
import { PHRASES_DU_FILM } from '../contenu'
import { blanc, LOGO, RAYON_ICONE, COTE_ICONE, type EcransDeFin } from '../ecrans-fin'
import { IPHONE_COMPLET, placeIphone } from '../iphone'
import type { Moteur } from '../moteur'
import { Plaque } from '../plaque'
import { poseEcran, type PlaceEcran } from '../poses'
import { DISTANCE_LOUPE_DEDANS } from '../raccords'
import { TAILLE_ECRAN } from '../surfaces/ecranTriva'
import { TexteEcran } from '../texte'
import type { Cadre, SceneFilm } from '../types'
import type { EtatVerrou } from '../verrou/verrou'
import { APPROCHE_NOM, GRAISSE_NOM, placerRevelation, type PlaceRevelation } from '../vues-fin'
import { ECLAT_DEHORS } from '../vues-porte'
import { SORTIE } from './cle'

const DEBUT = 0.45 // unités : le film s'arrête un peu après le début de la scène
const ORDRE_VOILE = ORDRE.question - 2 // devant l'iPhone, derrière les mots et la clé
const ORDRE_TUILE = ORDRE.question - 1 // devant le voile, derrière la clé
const RECUL = 0.12 // l'iPhone s'éloigne un peu en s'effaçant
const PENOMBRE = 0.35 // l'accueil, derrière l'écran verrouillé
const TAILLE_ETALON = 100
/** Force des textes : un gris presque noir pour le nom (#1c1c1e, comme le logo), plus doux pour la phrase. */
const FORCES = { nom: 0.89, phrase: 0.76 } as const
const GRAISSE_PHRASE = 500
const APPROCHE_PHRASE = -0.01
const DEMI_TOUR = 1.15 // radians : elle revient de profil et se tourne vers nous
const PENCHE = 0.55
const COURBE = 2.4 // elle monte surtout au début, puis glisse à sa place
/** Vers l'icône : elle s'élève d'abord, puis redescend en taille au dernier moment. Une seule courbe. */
const ENVOL = { avance: 0.75, monte: 0.7, rapetisse: 1.6 } as const
/** Le fond de l'icône se forme autour de la clé quand elle passe au-dessus de l'iPhone (parts du trajet). */
const TUILE = { debut: 0.42, fin: 0.86 } as const
/** L'indication respire : un petit mouvement vers le haut, puis une pause. */
const INDICATION = { points: 9, periode: 2.2, mouvement: 1.3, depart: 0.8 } as const

/** Une ligne par virgule sur un écran en hauteur ; deux lignes ailleurs. */
function couperPhrase(phrase: string, portrait: boolean): readonly string[] {
  const [debut, ...suite] = phrase.split(/(?<=,) /)
  if (suite.length === 0) throw new Error(`Phrase de la révélation inattendue : ${phrase}`)
  return portrait ? [debut, ...suite] : [debut, suite.join(' ')]
}

/** Scène 9 : l'iPhone s'ouvre, la clé revient, redevient le logo : c'était Triva. Puis elle se pose en icône. */
export class SceneTriva implements SceneFilm {
  readonly nom = 'triva'
  readonly duree = 8.5
  /** Moment, dans la scène, où tout est écrit et rien ne bouge. */
  readonly repos = 3
  readonly textes: readonly string[] = [PHRASES_DU_FILM.deverrouiller, PHRASES_DU_FILM.nom, PHRASES_DU_FILM.revelation]
  readonly #etat = { arrive: 0, voile: 0, nom: 0, phrase: 0, adieu: 0, pose: 0, icone: 0 }
  readonly #nom = new TexteEcran()
  readonly #phrase = new TexteEcran()
  // Rangé avec les objets opaques, comme les textes : tout passe dans l'ordre, et se voit dans le verre.
  readonly #voile = new Mesh(new PlaneGeometry(1, 1), new MeshBasicMaterial({
    color: COULEURS.fond, depthTest: false, depthWrite: false, blending: CustomBlending,
    blendSrc: SrcAlphaFactor, blendDst: OneMinusSrcAlphaFactor, blendSrcAlpha: ZeroFactor, blendDstAlpha: OneFactor,
  }))
  /** Le fond blanc de l'icône : la clé l'emporte avec elle depuis la page blanche. */
  readonly #tuile = new Plaque(blanc(), ORDRE_TUILE)
  readonly #moteur: Moteur
  readonly #acteurs: Acteurs
  readonly #ecrans: EcransDeFin
  readonly #verrou: () => EtatVerrou
  #places: PlaceRevelation | null = null

  constructor(moteur: Moteur, acteurs: Acteurs, ecrans: EcransDeFin, verrou: () => EtatVerrou) {
    this.#moteur = moteur
    this.#acteurs = acteurs
    this.#ecrans = ecrans
    this.#verrou = verrou
    this.#voile.renderOrder = ORDRE_VOILE
    this.#voile.frustumCulled = false
    moteur.ecran.add(this.#voile, this.#tuile.objet, this.#nom.objet, this.#phrase.objet)
  }

  animer(timeline: gsap.core.Timeline, debut: number): void {
    const e = this.#etat
    timeline
      .to(e, { arrive: 1, duration: 1.75, ease: 'sine.out' }, debut + DEBUT)
      .to(e, { voile: 1, duration: 1, ease: 'sine.inOut' }, debut + DEBUT + 0.1)
      .to(e, { nom: 1, duration: 0.6, ease: 'power2.out' }, debut + 1.9)
      .to(e, { phrase: 1, duration: 0.6, ease: 'power2.out' }, debut + 2.3)
      // Une longue pause : on lit.
      .to(e, { adieu: 1, duration: 0.45, ease: 'none' }, debut + 5.6)
      .to(e, { voile: 0, duration: 1.1, ease: 'sine.inOut' }, debut + 6)
      .to(e, { pose: 1, duration: 1.75, ease: 'sine.inOut' }, debut + 6.05)
      .to(e, { icone: 1, duration: 0.25, ease: 'none' }, debut + 7.85)
  }

  cadrer(cadre: Cadre): void {
    const nom = { lignes: [PHRASES_DU_FILM.nom], graisse: GRAISSE_NOM, approche: APPROCHE_NOM }
    this.#nom.composer({ ...nom, taille: TAILLE_ETALON })
    this.#places = placerRevelation(cadre, this.#nom.largeur / TAILLE_ETALON)
    this.#nom.composer({ ...nom, taille: this.#places.nom.taille })
    this.#phrase.composer({
      lignes: couperPhrase(PHRASES_DU_FILM.revelation, cadre.portrait), taille: this.#places.phrase.taille,
      graisse: GRAISSE_PHRASE, approche: APPROCHE_PHRASE, interligne: 1.3,
    })
    this.#voile.scale.set(cadre.largeur * 1.1, cadre.hauteur * 1.1, 1)
  }

  actualiser(): void {
    const { camera, cadre } = this.#moteur
    const { question, porte, sol, iphone } = this.#acteurs
    const e = this.#etat
    const verrou = this.#verrou()
    appliquerVue(camera, this.#eloigner(placeIphone(cadre).vue))
    this.#moteur.reglerFond(COULEURS.fond)
    sol.regler(0, 0)
    question.placer(0, 0, 1, 0)
    porte.reglerHauteur(1)
    porte.reglerOuverture(0)
    porte.reglerCameraDedans(false)
    iphone.poser({ ...IPHONE_COMPLET, allume: MathUtils.lerp(PENOMBRE, 1, verrou.part) })
    this.#ecrans.poserVerrou(verrou.part, this.#respirer(verrou.attente))
    this.#ecrans.poserIcone(e.icone)
    this.#voile.visible = e.voile > 0
    this.#voile.material.opacity = e.voile
    this.#ecrire()
    this.#poserLoupe(cadre)
  }

  afficher(visible: boolean): void {
    for (const objet of [this.#voile, this.#nom.objet, this.#phrase.objet]) objet.visible = visible
    if (visible) return
    this.#tuile.cacher()
    this.#ecrans.ranger(this.#verrou().ouvert)
    this.#acteurs.loupe.objet.visible = true
  }

  #eloigner(vue: PriseDeVue): PriseDeVue {
    return { ...vue, position: vue.position.clone().sub(vue.cible).multiplyScalar(1 + RECUL * this.#etat.voile).add(vue.cible) }
  }

  #respirer(attente: number): number {
    const { points, periode, mouvement, depart } = INDICATION
    const t = attente - depart
    if (t <= 0) return 0
    return points * Math.sin(Math.PI * Math.min((t % periode) / mouvement, 1)) ** 2
  }

  #ecrire(): void {
    if (!this.#places) return
    const { nom, phrase } = this.#places
    const e = this.#etat
    const reste = 1 - e.adieu
    this.#nom.placer(nom.x + (1 - e.nom) * nom.taille * 0.12, nom.y, 1, e.nom * reste * FORCES.nom)
    this.#phrase.placer(phrase.x, phrase.y - (1 - e.phrase) * phrase.taille * 0.5, 1, e.phrase * reste * FORCES.phrase)
  }

  /** La place du logo dans l'icône, à l'image. */
  #placeIcone(cadre: Cadre): PlaceEcran {
    const { ecran } = placeIphone(cadre)
    const { x, y, echelle } = this.#ecrans.logo
    const pixels = ecran.hauteur / TAILLE_ECRAN.hauteur
    return { x: ecran.x + x * pixels - cadre.largeur / 2, y: cadre.hauteur / 2 - ecran.y - y * pixels, echelle: echelle * pixels }
  }

  /** L'icône entière autour du logo, à son échelle : elle arrive en même temps que lui, juste à sa place. */
  #poserTuile({ x, y, echelle }: PlaceEcran, force: number): void {
    const unite = echelle / LOGO.echelle
    const cote = LOGO.boite * unite
    const decalage = (LOGO.boite / 2 - LOGO.centre) * unite
    this.#tuile.poserALImage({
      place: { x: x + decalage, y: y - decalage, l: cote, h: cote }, rayon: (cote * RAYON_ICONE) / COTE_ICONE, force,
    })
  }

  #poserLoupe(cadre: Cadre): void {
    if (!this.#places) return
    const { camera } = this.#moteur
    const { loupe } = this.#acteurs
    const { arrive, pose, icone } = this.#etat
    const logo = this.#places.loupe
    const dansLIcone = this.#placeIcone(cadre)
    const loin = 1 - arrive
    // Elle revient de là où elle est sortie : devant nous, sous le bord de l'image.
    const distance = DISTANCE_LOUPE_DEDANS * (SORTIE.distance / DISTANCE_LOUPE_DEDANS) ** loin
    const proche = DISTANCE_LOUPE_DEDANS / distance
    const entree = {
      x: logo.x * arrive,
      y: MathUtils.lerp(logo.y, -SORTIE.sousLImage * cadre.hauteur, loin ** COURBE),
      echelle: logo.echelle * proche,
    }
    const place = {
      x: MathUtils.lerp(entree.x, dansLIcone.x, pose ** ENVOL.avance),
      y: MathUtils.lerp(entree.y, dansLIcone.y, pose ** ENVOL.monte),
      echelle: entree.echelle * (dansLIcone.echelle / entree.echelle) ** (pose ** ENVOL.rapetisse),
    }
    loupe.poser(poseEcran(camera, cadre.hauteur, place, distance))
    this.#poserTuile(place, icone < 1 ? MathUtils.smoothstep(pose, TUILE.debut, TUILE.fin) : 0)
    loupe.objet.rotateZ(PENCHE * loin)
    loupe.objet.rotateY(-DEMI_TOUR * loin)
    loupe.reglerDents(1)
    loupe.reglerNuit(0)
    loupe.reglerEclat(ECLAT_DEHORS)
    loupe.reglerVie(0)
    loupe.objet.visible = arrive > 0 && icone < 1
  }
}
