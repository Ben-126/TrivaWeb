import {
  AddEquation, CanvasTexture, CustomBlending, LinearFilter, LinearMipmapLinearFilter, Mesh, MeshBasicMaterial, OneFactor,
  OneMinusDstColorFactor, OneMinusSrcColorFactor, PlaneGeometry, SRGBColorSpace, Vector3, ZeroFactor, type Camera,
} from 'three'
import { ORDRE, POLICE } from './constantes'
import type { Cadre } from './types'

const INTERLIGNE = 1.08
const APPROCHE = -0.035 // en cadratins : lettres serrées, comme les grands titres d'Apple
const MARGE = 0.25
const DENSITE_TEXTE_MAX = 3
const GRAISSE = 700
const LOIN_HORS_TOILE = 10000

export interface MiseEnPage {
  readonly lignes: readonly string[]
  /** Hauteur des lettres, en pixels CSS. */
  readonly taille: number
  readonly flou?: number
  readonly graisse?: number
  /** Espace entre les lettres, en cadratins ; serré par défaut. */
  readonly approche?: number
  readonly interligne?: number
}

export interface Rectangle { readonly x: number; readonly y: number; readonly largeur: number; readonly hauteur: number }

function creerDessin(toile: HTMLCanvasElement): CanvasRenderingContext2D {
  const dessin = toile.getContext('2d')
  if (!dessin) throw new Error('Canvas 2D indisponible')
  return dessin
}

function reglerPolice(dessin: CanvasRenderingContext2D, page: MiseEnPage, densite: number): void {
  dessin.font = `${page.graisse ?? GRAISSE} ${page.taille * densite}px ${POLICE}`
  if ('letterSpacing' in dessin) dessin.letterSpacing = `${page.taille * densite * (page.approche ?? APPROCHE)}px`
  dessin.textAlign = 'center'
  dessin.textBaseline = 'middle'
}

/**
 * Une phrase nette, à placer dans le calque « ecran » du moteur. Elle inverse ce qu'elle recouvre :
 * noire sur le blanc, blanche sur la porte. Elle reste un objet opaque pour Three.js, donc visible dans le verre.
 */
export class TexteEcran {
  readonly objet: Mesh<PlaneGeometry, MeshBasicMaterial>
  #largeurTexte = 0
  #hauteurTexte = 0

  constructor(ordre: number = ORDRE.question) {
    const matiere = new MeshBasicMaterial({
      depthTest: false, depthWrite: false, toneMapped: false,
      blending: CustomBlending, blendEquation: AddEquation,
      blendSrc: OneMinusDstColorFactor, blendDst: OneMinusSrcColorFactor,
      blendSrcAlpha: ZeroFactor, blendDstAlpha: OneFactor,
    })
    this.objet = new Mesh(new PlaneGeometry(1, 1), matiere)
    this.objet.renderOrder = ordre
    this.objet.frustumCulled = false
  }

  /** Largeur du texte seul, sans marge, en pixels CSS. */
  get largeur(): number { return this.#largeurTexte }

  composer(page: MiseEnPage): void {
    const densite = Math.min(devicePixelRatio, DENSITE_TEXTE_MAX)
    const toile = document.createElement('canvas')
    const dessin = creerDessin(toile)
    reglerPolice(dessin, page, densite)
    const flou = page.flou ?? 0
    const marge = page.taille * MARGE + flou * 2
    this.#largeurTexte = Math.max(...page.lignes.map((ligne) => dessin.measureText(ligne).width)) / densite
    this.#hauteurTexte = page.taille * (page.interligne ?? INTERLIGNE) * page.lignes.length
    toile.width = Math.ceil((this.#largeurTexte + marge * 2) * densite)
    toile.height = Math.ceil((this.#hauteurTexte + marge * 2) * densite)
    this.#ecrire(dessin, toile, page, densite)

    const texture = new CanvasTexture(toile)
    texture.colorSpace = SRGBColorSpace
    texture.minFilter = LinearMipmapLinearFilter
    texture.magFilter = LinearFilter
    this.objet.material.map?.dispose()
    this.objet.material.map = texture
    this.objet.material.needsUpdate = true
    this.objet.geometry.dispose()
    this.objet.geometry = new PlaneGeometry(toile.width / densite, toile.height / densite)
  }

  /** x, y : pixels CSS depuis le centre de l'image. force : 0 invisible, 1 plein contraste. */
  placer(x: number, y: number, echelle: number, force: number): void {
    this.objet.position.set(x, y, 0)
    this.objet.scale.setScalar(Math.max(echelle, 0.0001))
    this.objet.visible = force > 0.002
    this.objet.material.color.setRGB(force, force, force, SRGBColorSpace)
  }

  /** Place réelle à l'écran, calculée depuis la caméra (pour les tests). */
  rectangle(camera: Camera, cadre: Cadre): Rectangle {
    this.objet.updateWorldMatrix(true, false)
    const coin = (signe: number): Vector3 =>
      new Vector3((signe * this.#largeurTexte) / 2, (signe * this.#hauteurTexte) / 2, 0).applyMatrix4(this.objet.matrixWorld).project(camera)
    const bas = coin(-1)
    const haut = coin(1)
    return {
      x: ((bas.x + 1) / 2) * cadre.largeur,
      y: ((1 - haut.y) / 2) * cadre.hauteur,
      largeur: ((haut.x - bas.x) / 2) * cadre.largeur,
      hauteur: ((haut.y - bas.y) / 2) * cadre.hauteur,
    }
  }

  #ecrire(dessin: CanvasRenderingContext2D, toile: HTMLCanvasElement, page: MiseEnPage, densite: number): void {
    dessin.fillStyle = '#000'
    dessin.fillRect(0, 0, toile.width, toile.height)
    reglerPolice(dessin, page, densite) // changer la taille de la toile efface les réglages
    dessin.fillStyle = '#fff'
    const flou = (page.flou ?? 0) * densite
    if (flou > 0) {
      // Seule l'ombre du texte est visible : Safari ne connaît pas « filter: blur » dans un canvas.
      dessin.shadowColor = '#fff'
      dessin.shadowBlur = flou * 2
      dessin.shadowOffsetX = LOIN_HORS_TOILE
    }
    const pas = page.taille * (page.interligne ?? INTERLIGNE) * densite
    // L'approche s'ajoute aussi après la dernière lettre : on recentre.
    const x = toile.width / 2 + (page.taille * densite * (page.approche ?? APPROCHE)) / 2 - (flou > 0 ? LOIN_HORS_TOILE : 0)
    page.lignes.forEach((ligne, i) => {
      dessin.fillText(ligne, x, toile.height / 2 + (i - (page.lignes.length - 1) / 2) * pas)
    })
  }
}
