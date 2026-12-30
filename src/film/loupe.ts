import {
  Color, Group, MathUtils, Matrix4, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, Vector2, Vector3, type BufferGeometry, type Material, type Object3D,
} from 'three'
import { COULEURS, ORDRE } from './constantes'
import { creerBleu } from './matiere-cle'
import { graverTranche } from './matiere-verre'
import { chargerModele, trouverPiece } from './modeles'
import { MODELES } from './telechargements'
import type { Pose } from './poses'
import { VerreDeLecture, type PriseDeLecture } from './verre-lecture'

const CHEMIN = MODELES.cle
const EPAISSEUR_VERRE = 0.03 // en mètres, comme le modèle
const ECLAT_VERRE = 0.4
const INDICE_VERRE = 1.5 // il déforme à peine
const OPACITE_VERRE_SIMPLE = 0.12
const ANGLE_DENTS = Math.PI / 4
/** Point du manche d'où sort chaque dent, en mètres (voir modeles/cle.sculta). */
const RACINES_DENTS = { dent_1: new Vector3(0.0561, -0.0581, 0), dent_2: new Vector3(0.0674, -0.0694, 0) } as const
const DECALAGE_DENTS = 0.3 // la deuxième dent part un peu après la première
const DENT_CACHEE = 0.001

/** Distances depuis le centre de l'anneau, le long du manche, en millimètres du modèle. */
export const CLE = { bout: 104, debutDents: 73 } as const

/** Déplace l'origine de la dent à sa racine : il suffit ensuite de l'étirer pour qu'elle pousse. */
function enraciner(dent: Mesh, racine: Vector3): void {
  dent.geometry = dent.geometry.clone().translate(-racine.x, -racine.y, -racine.z).rotateZ(-ANGLE_DENTS)
  dent.position.copy(racine)
  dent.rotation.z = ANGLE_DENTS
}

/** L'unique loupe-clé du film : le héros. */
export class Loupe {
  readonly objet = new Group()
  /** Petit mouvement de vie, séparé de la pose donnée par la timeline. */
  readonly #vivant = new Group()
  readonly #dents: readonly Mesh[]
  readonly #verre: Mesh<BufferGeometry, Material>
  readonly #vraiVerre: MeshPhysicalMaterial
  readonly #lecture: VerreDeLecture
  readonly #verreSimple = new MeshPhysicalMaterial({ transparent: true, opacity: OPACITE_VERRE_SIMPLE, roughness: 0.03 })
  /** Longueur des deux dents, lue par la matière bleue pour adoucir leurs jonctions. */
  readonly #longueurs = { value: new Vector2() }
  readonly #corps = creerBleu({ versCle: { value: new Matrix4() }, dents: this.#longueurs })
  readonly #bleus: MeshPhysicalMaterial[] = [this.#corps]
  // « transparent » (opacité 1) : dessiné après le verre, sinon il se voit en double à travers.
  readonly #reflet = new MeshBasicMaterial({ transparent: true })
  #pousse = 0
  #vie = 1

  private constructor(modele: Object3D) {
    this.#verre = trouverPiece(modele, 'verre')
    if (!(this.#verre.material instanceof MeshPhysicalMaterial)) throw new Error('Verre inattendu dans le modèle')
    this.#vraiVerre = this.#verre.material
    this.#vraiVerre.thickness = EPAISSEUR_VERRE
    this.#vraiVerre.ior = INDICE_VERRE
    this.#vraiVerre.roughness = 0 // parfaitement poli : les mots vus à travers restent nets
    this.#vraiVerre.specularIntensity = ECLAT_VERRE
    this.#vraiVerre.depthWrite = false // l'anneau se dessine ensuite par-dessus, net, sans être coupé par le verre
    graverTranche(this.#vraiVerre, 'entier')
    graverTranche(this.#verreSimple, 'simple')
    for (const nom of ['anneau', 'manche']) trouverPiece(modele, nom).material = this.#corps
    // Le reflet du dos ne doit pas se voir à travers le verre : chacun ne paraît que de son côté.
    this.#reflet.onBeforeCompile = (programme) => {
      programme.vertexShader = programme.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
if ((inverse(modelMatrix) * vec4(cameraPosition, 1.0)).z < 0.0) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);`)
    }
    for (const nom of ['reflet_verre', 'reflet_manche']) {
      const reflet = trouverPiece(modele, nom)
      reflet.material = this.#reflet
      // Les mêmes reflets au dos : la clé garde l'allure du logo quand on la voit de l'autre côté.
      const dos = reflet.clone()
      dos.scale.z = -1
      modele.add(dos)
    }
    const dents = [trouverPiece(modele, 'dent_1'), trouverPiece(modele, 'dent_2')]
    enraciner(dents[0], RACINES_DENTS.dent_1)
    enraciner(dents[1], RACINES_DENTS.dent_2)
    for (const dent of dents) {
      dent.matrixAutoUpdate = false
      const bleu = creerBleu({ versCle: { value: dent.matrix }, dents: this.#longueurs })
      dent.material = bleu
      this.#bleus.push(bleu)
    }
    this.#dents = dents
    modele.traverse((piece) => {
      piece.renderOrder = ORDRE.loupe
      piece.frustumCulled = false
    })
    this.#verre.updateMatrix()
    this.#lecture = new VerreDeLecture(this.#verre, this.#vraiVerre, EPAISSEUR_VERRE)
    this.#verre.parent?.add(this.#lecture.maille)
    this.#vivant.add(modele)
    this.objet.add(this.#vivant)
    this.reglerDents(0)
    this.reglerNuit(0)
  }

  static async charger(): Promise<Loupe> {
    return new Loupe(await chargerModele(CHEMIN))
  }

  /** 0 : simple loupe. 1 : clé, exactement le logo. */
  get dents(): number { return this.#pousse }

  poser(pose: Pose): void {
    this.objet.position.copy(pose.position)
    this.objet.quaternion.copy(pose.orientation)
    this.objet.scale.setScalar(pose.echelle)
  }

  reglerDents(pousse: number): void {
    this.#pousse = pousse
    this.#dents.forEach((dent, i) => {
      const longueur = MathUtils.clamp((pousse - i * DECALAGE_DENTS) / (1 - DECALAGE_DENTS), 0, 1)
      dent.visible = longueur > DENT_CACHEE
      dent.scale.x = Math.max(longueur, DENT_CACHEE)
      dent.updateMatrix()
      this.#longueurs.value.setComponent(i, longueur)
    })
  }

  /** 0 : couleurs du logo clair. 1 : couleurs du logo sombre. */
  reglerNuit(part: number): void {
    for (const { color } of this.#bleus) color.set(COULEURS.bleuClair).lerp(new Color(COULEURS.bleuSombre), part)
    this.#reflet.color.set(COULEURS.refletClair).lerp(new Color(COULEURS.refletSombre), part)
  }

  /** Force du mouvement de vie : 1 en vol, 0 quand la clé est dans la serrure. */
  reglerVie(force: number): void {
    this.#vie = force
  }

  reglerVerre(vrai: boolean): void {
    this.#verre.material = vrai ? this.#vraiVerre : this.#verreSimple
  }

  /** À appeler une fois, avant le film. */
  preparerLecture({ rendu }: PriseDeLecture): void {
    this.#lecture.preparer(rendu)
  }

  /**
   * 0 : le verre de tous les jours. 1 : il grossit nettement ce qu'elle examine. Remis à 0 avant chaque image.
   * « prise » : photographie elle-même le petit carré derrière elle, plus net et bien moins cher que l'image entière ;
   * à appeler une fois tout le reste en place. Sans elle, c'est Three qui relit toute l'image.
   */
  reglerGrossissement(part: number, prise?: PriseDeLecture): void {
    const examine = prise !== undefined && this.#verre.material === this.#vraiVerre
    this.#lecture.maille.visible = examine
    this.#verre.visible = !examine
    if (examine) this.#lecture.photographier(this.objet, prise, part)
  }

  /** Force des reflets de la pièce sur le verre. Remise à 1 avant chaque image. */
  reglerEclat(part: number): void {
    this.#vraiVerre.specularIntensity = ECLAT_VERRE * part
    this.#verreSimple.specularIntensity = part
  }

  /** Respire et se penche, d'après l'heure seulement : rien ne s'accumule. */
  animer(temps: number): void {
    const v = this.#vie
    this.#vivant.position.set(Math.sin(temps * 0.9) * 1.6 * v, Math.sin(temps * 1.7) * 3 * v, 0)
    this.#vivant.rotation.set(
      Math.sin(temps * 1.1 + 1) * 0.07 * v,
      Math.sin(temps * 0.8) * 0.13 * v,
      Math.sin(temps * 1.3 + 2) * 0.045 * v,
    )
  }
}
