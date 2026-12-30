import { CanvasTexture, Group, Mesh, MeshBasicMaterial, PlaneGeometry, SRGBColorSpace } from 'three'
import type { PriseDeVue } from '../cadrages'
import type { Porte } from '../porte'
import { creerEcranTriva, TAILLE_ECRAN } from '../surfaces/ecranTriva'
import type { Cadre } from '../types'
import { MM_PAR_POINT, OUVERTURE, pixelDePres, RECUL_ECRAN, vueCarte } from '../vues-porte'
import { FilsReponse } from './fils'
import { MotsReponse, type EtatMots } from './mots'

const CORPS = 17 // points : hauteur des lettres de l'app
const DENSITE_MAX = 2 // comme le rendu
const MARGE_FINESSE = 1.1
const ANISOTROPIE = 8
/** Après l'ouverture (3), avant le battant (4) : en se fermant, il passe devant la réponse. */
const ORDRE_REPONSE = { fond: 3.2, fils: 3.4, mots: 3.6 } as const
const ECART = 0.05

export interface EtatReponse extends EtatMots {
  /** Lumière de l'écran autour des mots : question, carte et sources. */
  readonly ecran: number
  readonly fils: readonly number[]
}

function pixelsParPoint(cadre: Cadre, vue: PriseDeVue): number {
  const hauteurVue = 2 * (vue.position.z + RECUL_ECRAN) * Math.tan((vue.champ * Math.PI) / 360)
  return ((cadre.hauteur / hauteurVue) * MM_PAR_POINT) * Math.min(devicePixelRatio, DENSITE_MAX) * MARGE_FINESSE
}

/** L'écran de Triva sur toute la hauteur de la porte. Les mots et les fils sont à part : eux bougent. */
export class Reponse {
  readonly objet = new Group()
  readonly mots = new MotsReponse()
  readonly fils = new FilsReponse(creerEcranTriva({ mode: 'porte' }, 1).zones)
  readonly #fond = new Mesh(
    new PlaneGeometry(TAILLE_ECRAN.largeur * MM_PAR_POINT, OUVERTURE.hauteur),
    new MeshBasicMaterial({ depthWrite: false }),
  )

  constructor(porte: Porte) {
    this.objet.position.z = -RECUL_ECRAN
    this.#fond.position.y = OUVERTURE.centre
    this.#fond.renderOrder = ORDRE_REPONSE.fond
    this.fils.objet.position.z = ECART
    this.fils.objet.traverse((fil) => { fil.renderOrder = ORDRE_REPONSE.fils })
    this.mots.objet.position.z = 2 * ECART
    this.mots.objet.renderOrder = ORDRE_REPONSE.mots
    for (const matiere of [this.#fond.material, this.fils.matiere, this.mots.objet.material]) porte.garderDedans(matiere)
    this.objet.add(this.#fond, this.fils.objet, this.mots.objet)
    this.objet.visible = false
  }

  /** Redessine les textures à la finesse exacte où elles seront vues de plus près. */
  cadrer(cadre: Cadre): void {
    const finesse = pixelsParPoint(cadre, vueCarte(cadre))
    const densite = Math.min(devicePixelRatio, DENSITE_MAX)
    this.mots.cadrer(cadre, {
      depart: (this.mots.tailleEnGrand(cadre) / pixelDePres(cadre)) * densite * MARGE_FINESSE,
      arrivee: CORPS * finesse,
    })
    const { canvas } = creerEcranTriva({ mode: 'porte', progression: 0, sources: true, citations: false }, finesse)
    const texture = new CanvasTexture(canvas)
    texture.colorSpace = SRGBColorSpace
    texture.anisotropy = ANISOTROPIE
    this.#fond.material.map?.dispose()
    this.#fond.material.map = texture
    this.#fond.material.needsUpdate = true
  }

  poser(etat: EtatReponse): void {
    this.#fond.material.color.setRGB(etat.ecran, etat.ecran, etat.ecran, SRGBColorSpace)
    this.mots.poser(etat)
    this.fils.poser(etat.fils)
  }
}
