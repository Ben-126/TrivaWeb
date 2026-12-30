import { MathUtils } from 'three'
import type { Acteurs } from '../acteurs'
import { gesticuler } from '../bazar/gestes'
import { ID_SCHEMA, ID_VIDEO } from '../bazar/surfaces'
import { appliquerVue, melangerVues } from '../cadrages'
import { COULEURS } from '../constantes'
import { MOTS, REPONSE } from '../contenu'
import type { Moteur } from '../moteur'
import { poseEcran, type PlaceEcran } from '../poses'
import { DISTANCE_LOUPE_DEDANS, DISTANCE_RACCORD, finDuTri, type FinDuTri, type ImageEnPlace } from '../raccords'
import { placerPetitMot } from '../reponse/composition'
import { TexteEcran } from '../texte'
import type { Cadre, SceneFilm } from '../types'
import { ECLAT_DEHORS, placerLoupe, porteRemplitImage, vueCarte, vuePorteEntiere, vuePres } from '../vues-porte'

/** Au-delà de l'angle droit : le battant ouvert reste toujours hors de vue, derrière le mur blanc. */
export const GRANDE_OUVERTE = 1.5
// Un fil quitte sa source avant que le suivant n'arrive à la sienne : ils ne se croisent pas.
const FILS = { debut: 5.8, ecart: 0.8, tend: 0.55, pause: 0.15, revient: 0.45 } as const
const GLISSE_IMAGE = 0.1 // part de la largeur de l'image
const DEMI = 0.5
/** Part du recul où le bord de la porte passe sous « Répondre. » : le mot s'efface, puis revient sur le blanc. */
const BORD_SOUS_LE_MOT = { parti: 0.02, revient: 0.93, fin: 1 } as const

export function melangerPlaces(a: PlaceEcran, b: PlaceEcran, part: number): PlaceEcran {
  return { x: MathUtils.lerp(a.x, b.x, part), y: MathUtils.lerp(a.y, b.y, part), echelle: a.echelle * (b.echelle / a.echelle) ** part }
}

/** Scène 5 : les trois phrases deviennent la réponse, en plein écran ; on recule jusqu'à la porte entière. */
export class SceneRepondre implements SceneFilm {
  readonly nom = 'repondre'
  readonly duree = 11.4
  readonly textes: readonly string[] = [
    MOTS.repondre, ...REPONSE.phrases, ...REPONSE.sources.map(({ numero, nom, titre, domaine }) => `[${numero}] ${nom} : ${titre}, ${domaine}`),
  ]
  readonly #etat = {
    images: 0, mot: 0, grandit: 0, ecrit: 0, range: 0, ecran: 0, carte: 0, porte: 0, adieu: 0,
    loupeEcrit: 0, loupeFils: 0, loupeDescend: 0, loupePorte: 0, non: 0, oui: 0, sursaut: 0, tac: 0, penche: 0,
  }
  readonly #fils = REPONSE.phrases.map(() => ({ longueur: 0, citation: 0 }))
  readonly #trier = new TexteEcran()
  readonly #repondre = new TexteEcran()
  readonly #moteur: Moteur
  readonly #acteurs: Acteurs
  #depart: FinDuTri | null = null

  constructor(moteur: Moteur, acteurs: Acteurs) {
    this.#moteur = moteur
    this.#acteurs = acteurs
    moteur.ecran.add(this.#trier.objet, this.#repondre.objet)
  }

  animer(timeline: gsap.core.Timeline, debut: number): void {
    const e = this.#etat
    timeline
      .to(e, { images: 1, duration: 0.5, ease: 'power2.in' }, debut + 0.05)
      .to(e, { mot: 1, duration: 0.8, ease: 'power2.inOut' }, debut + 0.1)
      .to(e, { grandit: 1, duration: 1.1, ease: 'none' }, debut + 0.1)
      .to(e, { loupeEcrit: 1, duration: 1, ease: 'power2.inOut' }, debut + 0.15)
      .to(e, { ecrit: 1, duration: 2.9, ease: 'none' }, debut + 1.05)
      .to(e, { oui: 1, duration: 0.8, ease: 'sine.inOut' }, debut + 3.7)
      .to(e, { loupeDescend: 1, duration: 1.2, ease: 'sine.inOut' }, debut + 3.2)
      .to(e, { carte: 1, duration: 1.4, ease: 'power2.inOut' }, debut + 4.5)
      .to(e, { range: 1, duration: 1.2, ease: 'none' }, debut + 4.5)
      .to(e, { ecran: 1, duration: 0.8, ease: 'none' }, debut + 4.8)
      .to(e, { loupeFils: 1, duration: 1.4, ease: 'sine.inOut' }, debut + 4.5)
      .to(e, { adieu: 1, duration: 0.4, ease: 'none' }, debut + 9.4)
      .to(e, { porte: 1, duration: 1.5, ease: 'power2.inOut' }, debut + 9.5)
      .to(e, { loupePorte: 1, duration: 1.5, ease: 'sine.inOut' }, debut + 9.5)
    this.#fils.forEach((fil, i) => {
      const depart = debut + FILS.debut + i * FILS.ecart
      const retour = depart + FILS.tend + FILS.pause
      timeline
        .to(fil, { longueur: 1, duration: FILS.tend, ease: 'power2.inOut' }, depart)
        .to(fil, { longueur: 0, duration: FILS.revient, ease: 'power2.in' }, retour)
        .to(fil, { citation: 1, duration: 0.2, ease: 'power2.out' }, retour + FILS.revient - 0.05)
    })
    // Elle penche la tête d'un côté puis de l'autre, sans quitter sa place : elle vérifie les sources.
    timeline.to(e, { tac: 3, duration: FILS.ecart * 3, ease: 'sine.inOut' }, debut + FILS.debut + FILS.tend)
  }

  cadrer(cadre: Cadre): void {
    this.#depart = finDuTri(cadre)
    this.#acteurs.reponse.cadrer(cadre)
    this.#trier.composer({ lignes: [MOTS.trier], taille: this.#depart.mot.taille })
    this.#repondre.composer({ lignes: [MOTS.repondre], taille: this.#depart.mot.taille })
  }

  actualiser(): void {
    if (!this.#depart) return
    const { camera, cadre } = this.#moteur
    const { question, porte, sol, reponse } = this.#acteurs
    const e = this.#etat
    const versCarte = melangerVues(vuePres(cadre), vueCarte(cadre), e.carte)
    appliquerVue(camera, melangerVues(versCarte, vuePorteEntiere(cadre), e.porte))
    // Le fond (et les barres de Safari) reste noir tant que la porte remplit l'image ; il devient blanc quand son bord arrive.
    const dehors = !porteRemplitImage(camera)
    this.#moteur.reglerFond(dehors ? COULEURS.fond : COULEURS.noir)
    sol.regler(dehors ? 1 : 0, 1)
    question.placer(0, 0, 1, 0)
    porte.reglerHauteur(1)
    porte.reglerOuverture(GRANDE_OUVERTE)
    porte.reglerCameraDedans(false)
    reponse.poser({
      grandit: e.grandit, ecrit: e.ecrit, range: e.range, ecran: e.ecran,
      citations: this.#fils.map(({ citation }) => citation), fils: this.#fils.map(({ longueur }) => longueur),
    })
    this.#poserMot(this.#depart)
    this.#poserImages(this.#depart)
    this.#poserLoupe(this.#depart)
  }

  afficher(visible: boolean): void {
    const { bazar, reponse } = this.#acteurs
    this.#trier.objet.visible = visible
    this.#repondre.objet.visible = visible
    if (!visible) return
    reponse.objet.visible = true
    bazar.objet.visible = true
    for (const surface of [...bazar.foule, ...bazar.cookies]) surface.cacher()
  }

  /** « Trier. » rétrécit vers le coin et devient « Répondre. » en chemin. */
  #poserMot({ mot }: FinDuTri): void {
    const e = this.#etat
    const { cadre } = this.#moteur
    const petit = placerPetitMot(cadre)
    const { parti, revient, fin } = BORD_SOUS_LE_MOT
    const surLeBord = cadre.portrait ? 1 : 1 - MathUtils.smoothstep(e.carte, 0, parti) + MathUtils.smoothstep(e.carte, revient, fin)
    const echelle = (petit.taille / mot.taille) ** e.mot
    const gauche = MathUtils.lerp(mot.x - this.#trier.largeur / 2, petit.gauche, e.mot)
    const y = MathUtils.lerp(mot.y, petit.y, e.mot)
    const placer = (texte: TexteEcran, force: number): void => { texte.placer(gauche + (texte.largeur * echelle) / 2, y, echelle, force) }
    placer(this.#trier, Math.max(1 - e.mot / DEMI, 0))
    placer(this.#repondre, Math.max((e.mot - DEMI) / DEMI, 0) * (1 - e.adieu) * surLeBord)
  }

  /** Les deux images mises de côté s'en vont sans bruit ; on les retrouvera après le film. */
  #poserImages({ schema, video }: FinDuTri): void {
    const { camera, cadre } = this.#moteur
    const { bazar } = this.#acteurs
    const { images } = this.#etat
    const placer = (id: string, place: ImageEnPlace, cote: number): void => {
      const { objet, taille } = bazar.trouver(id)
      objet.visible = images < 1
      const x = place.x + cote * images * cadre.largeur * GLISSE_IMAGE
      const pose = poseEcran(camera, cadre.hauteur, { x, y: place.y, echelle: place.largeur / taille.largeur }, DISTANCE_RACCORD)
      objet.position.copy(pose.position)
      objet.quaternion.copy(pose.orientation)
      objet.scale.setScalar(pose.echelle)
      objet.material.color.set(COULEURS.trait)
      objet.material.opacity = 1 - images
    }
    placer(ID_SCHEMA, schema, cadre.portrait ? -1 : 1)
    placer(ID_VIDEO, video, 1)
  }

  #poserLoupe(depart: FinDuTri): void {
    const { camera, cadre } = this.#moteur
    const { loupe } = this.#acteurs
    const e = this.#etat
    const places = placerLoupe(cadre)
    let place = melangerPlaces(depart.loupe, places.pendantLEcriture, e.loupeEcrit)
    place = melangerPlaces(place, places.pendantLesFils, cadre.portrait ? e.loupeDescend : e.loupeFils)
    place = melangerPlaces(place, places.devantLaPorte, e.loupePorte)
    loupe.poser(poseEcran(camera, cadre.hauteur, place, DISTANCE_LOUPE_DEDANS))
    gesticuler(loupe, e)
    loupe.reglerDents(1)
    loupe.reglerNuit(1 - e.carte)
    loupe.reglerVie(1)
    loupe.reglerEclat(MathUtils.lerp(1, ECLAT_DEHORS, e.loupeEcrit))
  }
}
