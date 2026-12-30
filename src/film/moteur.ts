import { Color, Group, PerspectiveCamera, Scene, WebGLRenderer, type Object3D } from 'three'
import { COULEURS } from './constantes'
import { axeEnPixels, tailleDuPixel } from './poses'
import type { Qualite } from './qualite'
import { eclairerStudio } from './studio'
import type { Cadre } from './types'

const LUMIERE_AMBIANTE = 0.88 // règle le bleu satiné au plus près de #007AFF
const PRES = 0.5
const LOIN = 6000
const DISTANCE_ECRAN = 10

/** Rendu, caméra et taille de l'image. Ne connaît rien de l'histoire. */
export class Moteur {
  readonly rendu: WebGLRenderer
  readonly scene = new Scene()
  readonly camera = new PerspectiveCamera(50, 1, PRES, LOIN)
  /** Calque collé à l'image : 1 unité = 1 pixel CSS, origine au centre, y vers le haut. */
  readonly ecran = new Group()
  readonly #toile: HTMLCanvasElement
  readonly #fond = new Color(COULEURS.fond)
  #cadre: Cadre = { largeur: 1, hauteur: 1, aspect: 1, portrait: false }
  #densiteMax = 1
  #couleurFond = ''
  #prepare = false

  constructor(toile: HTMLCanvasElement) {
    this.#toile = toile
    this.rendu = new WebGLRenderer({ canvas: toile, antialias: true, stencil: true, powerPreference: 'high-performance' })
    // Écouté après Three.js, qui doit d'abord se remettre en marche : sinon la lumière est perdue et la loupe devient noire.
    toile.addEventListener('webglcontextrestored', this.#rallumer)
    this.rendu.localClippingEnabled = true // la porte sort du sol
    this.scene.background = this.#fond
    this.scene.environmentIntensity = LUMIERE_AMBIANTE
    this.scene.environment = eclairerStudio(this.rendu)
    this.camera.add(this.ecran)
    this.scene.add(this.camera)
  }

  get cadre(): Cadre { return this.#cadre }

  /** Vrai si la taille a changé. */
  redimensionner(): boolean {
    const { clientWidth: largeur, clientHeight: hauteur } = this.#toile
    if (largeur === 0 || hauteur === 0) return false
    if (largeur === this.#cadre.largeur && hauteur === this.#cadre.hauteur) return false
    this.#cadre = { largeur, hauteur, aspect: largeur / hauteur, portrait: largeur < hauteur }
    this.camera.aspect = largeur / hauteur
    this.#ajusterDensite()
    return true
  }

  regler(qualite: Qualite): void {
    this.#densiteMax = qualite.densiteMax
    if (qualite.verre > 0) this.rendu.transmissionResolutionScale = qualite.verre
    this.#ajusterDensite()
  }

  /** Dehors, le fond est blanc ; une fois la porte passée, il est noir. */
  reglerFond(couleur: string): void {
    if (couleur === this.#couleurFond) return
    this.#couleurFond = couleur
    this.#fond.set(couleur)
    document.body.style.backgroundColor = couleur // les barres de Safari sur iPhone prennent cette couleur
  }

  rendre(): void {
    this.camera.updateProjectionMatrix()
    const pixel = tailleDuPixel(this.camera, this.#cadre.hauteur, DISTANCE_ECRAN)
    this.ecran.position.set(-axeEnPixels(this.camera, this.#cadre.hauteur) * pixel, 0, -DISTANCE_ECRAN)
    this.ecran.scale.setScalar(pixel)
    if (!this.#prepare) this.#preparer()
    this.rendu.render(this.scene, this.camera)
  }

  /** La carte graphique revient après une coupure : Three.js renvoie tout sauf la lumière, qui y avait été calculée. */
  readonly #rallumer = (): void => {
    this.scene.environment = eclairerStudio(this.rendu)
    this.#prepare = false
  }

  detruire(): void {
    this.#toile.removeEventListener('webglcontextrestored', this.#rallumer)
    this.scene.environment?.dispose()
    this.rendu.dispose()
  }

  /** Dessine une fois tous les objets, même cachés : leurs matières se préparent avant le film, pas au milieu. L'image suivante la recouvre aussitôt. */
  #preparer(): void {
    this.#prepare = true
    const avant: { objet: Object3D; visible: boolean; frustumCulled: boolean }[] = []
    this.scene.traverse((objet) => {
      avant.push({ objet, visible: objet.visible, frustumCulled: objet.frustumCulled })
      objet.visible = true
      objet.frustumCulled = false
    })
    try {
      this.rendu.render(this.scene, this.camera)
    } finally {
      for (const { objet, visible, frustumCulled } of avant) Object.assign(objet, { visible, frustumCulled })
    }
  }

  #ajusterDensite(): void {
    this.rendu.setPixelRatio(Math.min(devicePixelRatio, this.#densiteMax))
    this.rendu.setSize(this.#cadre.largeur, this.#cadre.hauteur, false)
  }
}
