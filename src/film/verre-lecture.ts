import {
  Color, HalfFloatType, LinearFilter, Mesh, PerspectiveCamera, Vector2, Vector3, Vector4, WebGLRenderTarget,
  type BufferGeometry, type MeshPhysicalMaterial, type Object3D, type Scene, type WebGLRenderer,
} from 'three'
import { ORDRE } from './constantes'
import { graverTranche } from './matiere-verre'

const FINESSE = 1024 // pixels de côté pour le seul carré vu dans le verre : plus fin que l'écran, même grossi
const LISSAGE_DES_BORDS = 4
const DEMI_COTE = 56 // millimètres du modèle : l'anneau entier (54), et un peu autour
const JUSTE_AVANT_LA_LOUPE = 0.5

export interface PriseDeLecture { readonly rendu: WebGLRenderer; readonly scene: Scene; readonly camera: PerspectiveCamera }

/**
 * Le verre pendant l'examen de près. Il ne relit pas l'image entière, trop grosse une fois agrandie :
 * il photographie le petit carré derrière la loupe, très finement, et l'agrandit droit. Les lettres restent nettes
 * jusqu'au bord, pour moins cher que l'image entière.
 */
export class VerreDeLecture {
  readonly maille: Mesh<BufferGeometry, MeshPhysicalMaterial>
  readonly #image = new WebGLRenderTarget(FINESSE, FINESSE, {
    type: HalfFloatType, samples: LISSAGE_DES_BORDS, minFilter: LinearFilter, magFilter: LinearFilter,
  })
  readonly #camera = new PerspectiveCamera()
  readonly #reglages = {
    transmission: { value: 1 },
    thickness: { value: 0 },
    attenuationDistance: { value: Infinity }, // un verre parfaitement clair
    attenuationColor: { value: new Color(1, 1, 1) },
    transmissionSamplerMap: { value: this.#image.texture },
    transmissionSamplerSize: { value: new Vector2(FINESSE, FINESSE) },
    /** Coin et taille du carré photographié, en part de l'image. */
    carre: { value: new Vector4(0, 0, 1, 1) },
    /** Centre de la loupe, en part de l'image. */
    centre: { value: new Vector2() },
    toile: { value: new Vector2(1, 1) },
    grossit: { value: 0 },
  }

  constructor(verre: Mesh<BufferGeometry>, matiere: MeshPhysicalMaterial, epaisseur: number) {
    const lecture = matiere.clone()
    // Three ne doit pas refaire son image entière pour lui : la transmission est à nous.
    lecture.transmission = 0
    lecture.defines = { ...lecture.defines, USE_TRANSMISSION: '' }
    this.#reglages.thickness.value = epaisseur
    graverTranche(lecture, 'lecture', this.#reglages)
    this.maille = new Mesh(verre.geometry, lecture)
    this.maille.applyMatrix4(verre.matrix)
    this.maille.renderOrder = ORDRE.loupe - JUSTE_AVANT_LA_LOUPE
    this.maille.frustumCulled = false
    this.maille.visible = false
  }

  /** À appeler avant le film : la mémoire de l'image se réserve ici, pas pendant l'examen. */
  preparer(rendu: WebGLRenderer): void {
    rendu.initRenderTarget(this.#image)
  }

  /** Photographie ce qu'il y a derrière la loupe. part : 0 verre de tous les jours, 1 lecture. */
  photographier(loupe: Object3D, { rendu, scene, camera }: PriseDeLecture, part: number): void {
    const { carre, centre, toile, grossit } = this.#reglages
    camera.updateMatrixWorld()
    camera.updateProjectionMatrix()
    const vu = camera.worldToLocal(loupe.position.clone())
    const demiHauteur = (DEMI_COTE * loupe.scale.x * camera.projectionMatrix.elements[5]) / -vu.z / 2
    const demiLargeur = demiHauteur / camera.aspect
    const place = new Vector3().copy(loupe.position).project(camera)
    centre.value.set((place.x + 1) / 2, (place.y + 1) / 2)
    carre.value.set(centre.value.x - demiLargeur, centre.value.y - demiHauteur, demiLargeur * 2, demiHauteur * 2)
    rendu.getDrawingBufferSize(toile.value)
    grossit.value = part

    this.#camera.copy(camera, false)
    const { aspect } = camera
    this.#camera.setViewOffset(aspect, 1, carre.value.x * aspect, 1 - carre.value.y - carre.value.w, carre.value.z * aspect, carre.value.w)
    const avant = rendu.getRenderTarget()
    const visible = loupe.visible
    loupe.visible = false
    try {
      rendu.setRenderTarget(this.#image)
      rendu.render(scene, this.#camera)
    } finally {
      rendu.setRenderTarget(avant)
      loupe.visible = visible
    }
  }
}
