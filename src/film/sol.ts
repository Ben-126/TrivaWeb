import { Color, Group, Mesh, MeshBasicMaterial, PlaneGeometry, Shape, ShapeGeometry } from 'three'
import { COULEURS, ORDRE, PORTE } from './constantes'

const ETENDUE = 10000
const LONGUEUR_OMBRE = 26
const EVASEMENT = 16

/** Sol gris très clair, avec l'ombre plate de la porte pour qu'elle ait l'air posée. */
export class Sol {
  readonly objet = new Group()
  readonly #matiere = new MeshBasicMaterial({ depthTest: false, depthWrite: false })
  readonly #matiereOmbre = new MeshBasicMaterial({ depthTest: false, depthWrite: false })
  readonly #ombre: Mesh

  constructor() {
    const plan = new Mesh(new PlaneGeometry(ETENDUE, ETENDUE), this.#matiere)
    plan.renderOrder = ORDRE.sol
    const demi = PORTE.largeur / 2
    const forme = new Shape()
    forme.moveTo(-demi, 0).lineTo(-demi - EVASEMENT, -LONGUEUR_OMBRE).lineTo(demi + EVASEMENT, -LONGUEUR_OMBRE).lineTo(demi, 0).closePath()
    this.#ombre = new Mesh(new ShapeGeometry(forme), this.#matiereOmbre)
    this.#ombre.renderOrder = ORDRE.ombre
    this.objet.add(plan, this.#ombre)
    this.objet.rotation.x = -Math.PI / 2
  }

  /** presence : 0 tout blanc, 1 sol gris. ombre : longueur de l'ombre, de 0 à 1. */
  regler(presence: number, ombre: number): void {
    this.objet.visible = presence > 0
    this.#ombre.visible = ombre > 0
    this.#ombre.scale.y = Math.max(ombre, 0.0001)
    this.#matiere.color.set(COULEURS.fond).lerp(new Color(COULEURS.sol), presence)
    this.#matiereOmbre.color.copy(this.#matiere.color).lerp(new Color(COULEURS.ombreSol), Math.min(ombre * 2, 1))
  }
}
