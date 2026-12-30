import {
  CustomBlending, Group, MathUtils, Mesh, MeshBasicMaterial,
  OneFactor, OneMinusSrcAlphaFactor, PlaneGeometry, SrcAlphaFactor, SRGBColorSpace, Vector3, ZeroFactor, type CanvasTexture, type Material, type Object3D,
} from 'three'
import type { PriseDeVue } from './cadrages'
import { ORDRE, PORTE } from './constantes'
import { Chassis } from './iphone-chassis'
import { chargerModele, trouverPiece } from './modeles'
import { MODELES } from './telechargements'
import { creerTexture } from './plaque'
import type { Porte } from './porte'
import type { Rectangle } from './texte'
import { TAILLE_ECRAN } from './surfaces/ecranTriva'
import type { Cadre } from './types'
import { MM_PAR_POINT, OUVERTURE } from './vues-porte'

const CHEMIN = MODELES.iphone
const BOUTONS = ['action', 'volume_haut', 'volume_bas', 'marche'] as const
const CACHE_BOUTON = 0.5 // millimètres : rentré dans la tranche
const ORDRE_ECRAN = ORDRE.dedans + 0.8 // devant le battant et la serrure, sous le trait

/**
 * Rayon des coins du corps : celui de l'écran (62 points) plus le bord noir et le trait de la porte.
 * Source : DeviceCornerRadius = 62 et main-screen 1206 x 2622, dans « iPhone 18 Pro.simdevicetype »
 * (capabilities.plist) du simulateur d'Apple.
 */
export const RAYON_IPHONE = 62 * MM_PAR_POINT + (PORTE.hauteur - OUVERTURE.hauteur) / 2

const CHAMP = 28 // longue focale : un objet qu'on tient, plus un immeuble
const PART_HAUTEUR = 0.82
const PART_PORTRAIT = { hauteur: 0.64, largeur: 0.68 } as const

export interface PlaceIphone {
  readonly vue: PriseDeVue
  /** Corps et écran à l'image, en pixels CSS depuis le coin haut gauche. */
  readonly corps: Rectangle
  readonly ecran: Rectangle
}

/** L'iPhone de face, au centre : dernière image de la scène 8, première de la scène 9. */
export function placeIphone({ largeur, hauteur, portrait }: Cadre): PlaceIphone {
  const hauteurCorps = portrait
    ? Math.min(hauteur * PART_PORTRAIT.hauteur, (largeur * PART_PORTRAIT.largeur * PORTE.hauteur) / PORTE.largeur)
    : hauteur * PART_HAUTEUR
  const pixels = hauteurCorps / PORTE.hauteur
  const distance = hauteur / pixels / (2 * Math.tan(MathUtils.degToRad(CHAMP) / 2))
  const centrer = (l: number, h: number): Rectangle => ({ x: (largeur - l * pixels) / 2, y: (hauteur - h * pixels) / 2, largeur: l * pixels, hauteur: h * pixels })
  const milieu = PORTE.hauteur / 2
  return {
    vue: { position: new Vector3(0, milieu, distance), cible: new Vector3(0, milieu, 0), champ: CHAMP },
    corps: centrer(PORTE.largeur, PORTE.hauteur),
    ecran: centrer(TAILLE_ECRAN.largeur * MM_PAR_POINT, OUVERTURE.hauteur),
  }
}

export interface EtatIphone {
  /** 0 : coins carrés de la porte. 1 : coins de l'iPhone. */
  readonly arrondi: number
  /** 0 : bloc noir. 1 : tranche en métal. */
  readonly metal: number
  /** Le trait de la porte glisse vers le bord et devient l'arête de métal. */
  readonly bord: number
  /** Reflet sur la vitre, quand l'iPhone tourne. */
  readonly vitre: number
  /** Les boutons sortent de la tranche. */
  readonly boutons: number
  /** L'écran éteint recouvre le battant et sa serrure. */
  readonly ecran: number
  /** 0 : écran éteint. 1 : allumé. */
  readonly allume: number
}

export const PORTE_SIMPLE: EtatIphone = { arrondi: 0, metal: 0, bord: 0, vitre: 0, boutons: 0, ecran: 0, allume: 0 }
export const IPHONE_COMPLET: EtatIphone = { arrondi: 1, metal: 1, bord: 1, vitre: 0, boutons: 1, ecran: 1, allume: 1 }

/** Ce que la porte gagne pour devenir un iPhone. Une scène qui s'en sert appelle « poser » à chaque image et « ranger » en partant. */
export class Iphone {
  readonly objet = new Group()
  /** L'écran, 402 x 874 points, calé dans l'ouverture ; « montrer » change son contenu. */
  readonly ecran: Mesh<PlaneGeometry, MeshBasicMaterial>
  readonly #porte: Porte
  readonly #chassis = new Chassis()
  readonly #boutons: readonly Mesh[]
  readonly #textures = new WeakMap<HTMLCanvasElement, CanvasTexture>()

  private constructor(porte: Porte, modele: Object3D) {
    this.#porte = porte
    this.#boutons = BOUTONS.map((nom) => {
      const bouton = trouverPiece(modele, nom)
      bouton.material = this.#chassis.metalDesBoutons
      bouton.renderOrder = ORDRE.cadre
      return bouton
    })
    // Dans la liste des objets opaques : l'écran se verra dans le verre quand la clé reviendra devant lui.
    this.ecran = new Mesh(new PlaneGeometry(TAILLE_ECRAN.largeur * MM_PAR_POINT, OUVERTURE.hauteur), new MeshBasicMaterial({
      depthTest: false, depthWrite: false, blending: CustomBlending, blendSrc: SrcAlphaFactor, blendDst: OneMinusSrcAlphaFactor,
      blendSrcAlpha: ZeroFactor, blendDstAlpha: OneFactor,
    }))
    this.ecran.position.set(0, OUVERTURE.centre, 0)
    this.ecran.renderOrder = ORDRE_ECRAN
    porte.garderDedans(this.ecran.material)
    this.objet.add(modele, this.ecran, this.#chassis.objet)
    this.ranger()
  }

  static async charger(porte: Porte): Promise<Iphone> {
    return new Iphone(porte, await chargerModele(CHEMIN))
  }

  /** Pose une pièce sur l'écran : comme lui, elle ne se voit qu'à travers l'ouverture. */
  ajouter(piece: Mesh<PlaneGeometry, Material>): void {
    this.#porte.garderDedans(piece.material)
    this.objet.add(piece)
  }

  /** La texture de cette toile ; toujours la même, pour passer d'un écran à l'autre sans rien renvoyer à la carte graphique. */
  texture(contenu: HTMLCanvasElement): CanvasTexture {
    const connue = this.#textures.get(contenu)
    if (connue) return connue
    const texture = creerTexture(contenu)
    this.#textures.set(contenu, texture)
    return texture
  }

  /** Change l'image de l'écran. */
  montrer(contenu: HTMLCanvasElement): void {
    const { material } = this.ecran
    const texture = this.texture(contenu)
    if (material.map === texture) return
    material.needsUpdate = material.map === null
    material.map = texture
  }

  poser(etat: EtatIphone): void {
    this.objet.visible = true
    this.#porte.reglerRayon(etat.arrondi * RAYON_IPHONE)
    this.#porte.reglerTranche(etat.metal)
    this.#chassis.poser({ rayon: etat.arrondi * RAYON_IPHONE, metal: etat.metal, bord: etat.bord, vitre: etat.vitre })
    this.#boutons.forEach((bouton) => {
      bouton.visible = etat.boutons > 0
      const vers = bouton.name === 'marche' ? -1 : 1 // en mètres, comme le modèle
      bouton.position.x = (vers * CACHE_BOUTON * (1 - etat.boutons)) / 1000
    })
    this.ecran.visible = etat.ecran > 0
    this.ecran.material.opacity = etat.ecran
    this.ecran.material.color.setRGB(etat.allume, etat.allume, etat.allume, SRGBColorSpace)
  }

  /** Redevient une simple porte. */
  ranger(): void {
    this.poser(PORTE_SIMPLE)
    this.objet.visible = false
  }
}
