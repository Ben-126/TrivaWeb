import {
  AlwaysStencilFunc, BackSide, Color, EqualStencilFunc, ExtrudeGeometry, Group, KeepStencilOp, Matrix4, Mesh, MeshBasicMaterial, Path,
  Plane, ReplaceStencilOp, Shape, ShapeGeometry, Vector3, type BufferGeometry, type Material, type Object3D,
} from 'three'
import { COULEURS, ORDRE, PORTE } from './constantes'
import { creerMetal, creerSatin, faiblirDedans, MatiereTrait, SATIN } from './matiere-porte'
import { chargerModele, trouverPiece } from './modeles'
import { MODELES } from './telechargements'
import { creerTrait, tracerCadre } from './porte-formes'

const CHEMIN_SERRURE = MODELES.serrure
/** Trou du battant où se loge la plaque de la serrure, un peu plus petit qu'elle (voir modeles/serrure.sculta). */
const LOGEMENT = { largeur: 4.8, bas: -4.25, haut: 2.55 } as const

const BORD = 1.5 // cadre noir autour du trait
const TRAIT = 0.24
const RETRAIT_BATTANT = BORD + TRAIT
const EPAISSEUR_BATTANT = 3.4 // toute la serrure tient dedans
const CHANFREIN = 0.22 // l'arête du bloc accroche un fil de lumière
const JEU = 0.03 // l'embrasure passe juste devant l'intérieur du cadre
const SEGMENTS_COINS = 24
const MARQUE_OUVERTURE = 1
const ANGLE_OUVERT = (100 * Math.PI) / 180
const DEMI_BATTANT = PORTE.largeur / 2 - RETRAIT_BATTANT
const FACE_OUVERTE = '#1c1c1e' // le battant prend à peine la lumière du dehors en tournant
const LISERE_OUVERT = '#7c7c80' // son bord accroche la lumière : on voit le battant tourner
const RAYON_ECART_MINIMAL = 0.02
const METAL = '#a1a1a6' // tranche de l'iPhone, quand la porte en devient un

/** Centre de la serrure, porte fermée : à droite, à mi-hauteur. */
export const SERRURE = new Vector3(DEMI_BATTANT - 6, PORTE.hauteur / 2, 0)

/**
 * La porte : un bloc noir aux proportions de l'iPhone, posé sur y = 0, face à +z.
 * Le cadre, le trait et le battant sont calculés ici, car leurs coins s'arrondiront en direct ; la serrure vient de Sculta.
 * Le battant et tout ce qui est « dedans » ne se dessinent que dans l'ouverture : rien ne dépasse jamais.
 */
export class Porte {
  readonly objet = new Group()
  readonly #sol = [new Plane(new Vector3(0, 1, 0), 0)] // cache ce qui est encore sous le sol
  // Noir satiné pour la porte ; en métal pour l'iPhone.
  readonly #tranche = creerSatin(this.#sol)
  readonly #facade = creerSatin(this.#sol)
  readonly #cadre = new Mesh(undefined, [this.#facade, this.#tranche])
  readonly #ouverture = new Mesh(undefined, this.#noir(COULEURS.noir))
  readonly #trait = new Mesh(undefined, new MatiereTrait(TRAIT, this.#sol))
  /** L'épaisseur du mur, visible quand la porte s'ouvre. */
  readonly #embrasure = creerSatin(this.#sol)
  readonly #montants = new Mesh(undefined, [new MeshBasicMaterial({ visible: false }), this.#embrasure])
  readonly #charniere = new Group()
  readonly #face = creerSatin(this.#sol)
  readonly #battant = new Mesh(undefined, this.#face)
  readonly #lisere = new Mesh(undefined, this.#noir(COULEURS.noir))
  readonly #metal = creerMetal(this.#sol)
  readonly #trou = this.#noir(COULEURS.noir)
  readonly #dedans = new Set<Material>()
  #rayon = -1

  private constructor(serrure: Object3D) {
    this.#ouverture.material.depthWrite = false
    this.#ouverture.material.stencilWrite = true
    this.#ouverture.material.stencilRef = MARQUE_OUVERTURE
    this.#ouverture.material.stencilZPass = ReplaceStencilOp
    this.#cadre.renderOrder = ORDRE.cadre
    this.#ouverture.renderOrder = ORDRE.ouverture
    this.#battant.renderOrder = ORDRE.dedans
    this.#lisere.renderOrder = ORDRE.dedans
    this.#lisere.position.x = DEMI_BATTANT
    this.#embrasure.side = BackSide // on la voit de l'intérieur
    this.#embrasure.color.set(COULEURS.tranche)
    this.#montants.renderOrder = ORDRE.dedans
    this.#trait.renderOrder = ORDRE.trait
    this.#trait.frustumCulled = false
    this.#trait.onBeforeRender = (rendu) => { this.#trait.material.mesurer(rendu) }
    this.#trait.position.z = 0.02
    // De loin, 0,02 mm ne suffit plus à départager le trait et le cadre.
    this.#trait.material.polygonOffset = true
    this.#trait.material.polygonOffsetFactor = -4
    this.#trait.material.polygonOffsetUnits = -4
    this.#charniere.position.x = -DEMI_BATTANT
    this.#battant.position.set(DEMI_BATTANT, 0, -EPAISSEUR_BATTANT - 0.02)
    trouverPiece(serrure, 'plaque').material = this.#face
    trouverPiece(serrure, 'entree').material = this.#metal
    trouverPiece(serrure, 'fond').material = this.#trou
    // Seulement les pièces : l'ordre d'un groupe passerait avant celui de tous les autres objets.
    serrure.traverse((piece) => { if (piece instanceof Mesh) piece.renderOrder = ORDRE.dedans })
    serrure.position.set(SERRURE.x + DEMI_BATTANT, SERRURE.y, 0)
    this.#charniere.add(this.#battant, this.#lisere, serrure)
    this.objet.add(this.#cadre, this.#ouverture, this.#montants, this.#trait, this.#charniere)
    for (const matiere of [this.#face, this.#lisere.material, this.#embrasure]) faiblirDedans(matiere)
    for (const matiere of [this.#face, this.#lisere.material, this.#embrasure, this.#metal, this.#trou]) this.garderDedans(matiere)
    this.reglerRayon(0)
    this.reglerTranche(0)
  }

  static async charger(): Promise<Porte> {
    return new Porte(await chargerModele(CHEMIN_SERRURE))
  }

  /** 0 : entièrement sous le sol. 1 : dressée. */
  reglerHauteur(part: number): void {
    this.objet.visible = part > 0
    this.objet.position.y = (part - 1) * PORTE.hauteur
  }

  /** 0 : fermée. 1 : grande ouverte, vers l'intérieur. */
  reglerOuverture(part: number): void {
    this.#charniere.rotation.y = part * ANGLE_OUVERT
    this.#lisere.visible = part > 0
    this.#montants.visible = part > 0
    const lumiere = Math.min(part * 4, 1)
    this.#face.color.set(COULEURS.noir).lerp(new Color(FACE_OUVERTE), lumiere)
    this.#lisere.material.color.set(COULEURS.noir).lerp(new Color(LISERE_OUVERT), lumiere)
  }

  /** Coins carrés à 0 ; ils s'arrondiront quand la porte deviendra un iPhone. */
  reglerRayon(rayon: number): void {
    if (Math.abs(rayon - this.#rayon) < RAYON_ECART_MINIMAL) return
    this.#rayon = rayon
    const { largeur, hauteur, epaisseur } = PORTE
    const tracer = (retrait: number): Shape => tracerCadre(new Shape(), largeur, hauteur, retrait, rayon)
    const trouer = (forme: Shape, retrait: number): Shape => {
      forme.holes.push(tracerCadre(new Path(), largeur, hauteur, retrait, rayon))
      return forme
    }
    const cadre = new ExtrudeGeometry(trouer(tracer(0), RETRAIT_BATTANT), {
      depth: epaisseur - 2 * CHANFREIN, bevelSize: CHANFREIN, bevelOffset: -CHANFREIN, bevelThickness: CHANFREIN, bevelSegments: 1, curveSegments: SEGMENTS_COINS,
    })
    cadre.translate(0, 0, CHANFREIN - epaisseur)
    this.#remplacer(this.#cadre, cadre)
    this.#remplacer(this.#ouverture, new ShapeGeometry(tracer(RETRAIT_BATTANT), SEGMENTS_COINS))
    this.#remplacer(this.#trait, creerTrait(largeur, hauteur, { retrait: BORD, epaisseur: TRAIT }, rayon, SEGMENTS_COINS))
    const montants = new ExtrudeGeometry(tracer(RETRAIT_BATTANT + JEU), { depth: EPAISSEUR_BATTANT, bevelEnabled: false, curveSegments: SEGMENTS_COINS })
    this.#remplacer(this.#montants, montants.translate(0, 0, -EPAISSEUR_BATTANT))
    this.#remplacer(this.#lisere, new ShapeGeometry(trouer(tracer(RETRAIT_BATTANT), RETRAIT_BATTANT + TRAIT), SEGMENTS_COINS))
    this.#remplacer(this.#battant, new ExtrudeGeometry(this.#percer(tracer(RETRAIT_BATTANT)), { depth: EPAISSEUR_BATTANT, bevelEnabled: false, curveSegments: SEGMENTS_COINS }))
  }

  /** 0 : tranche noire et mate de la porte. 1 : métal de l'iPhone. */
  reglerTranche(metal: number): void {
    this.#tranche.color.set(COULEURS.tranche).lerp(new Color(METAL), metal)
    this.#tranche.metalness = 0.9 * metal
    // Le verre de l'iPhone est noir pur, comme son écran : le satiné s'efface pendant que la tranche devient métal.
    for (const matiere of [this.#facade, this.#face]) matiere.specularIntensity = SATIN.reflet * (1 - metal)
  }

  /** Cette matière ne se verra qu'à travers l'ouverture, tant que la caméra est dehors. */
  garderDedans(matiere: Material): void {
    matiere.stencilWrite = true
    matiere.stencilRef = MARQUE_OUVERTURE
    matiere.stencilFunc = EqualStencilFunc
    matiere.stencilZPass = KeepStencilOp
    this.#dedans.add(matiere)
  }

  /** Une fois la caméra passée, le cadre disparaît et tout ce qui est dedans se voit en entier. */
  reglerCameraDedans(dedans: boolean): void {
    for (const piece of [this.#cadre, this.#ouverture, this.#trait]) piece.visible = !dedans
    if (dedans) this.#montants.visible = false
    for (const matiere of this.#dedans) matiere.stencilFunc = dedans ? AlwaysStencilFunc : EqualStencilFunc
  }

  /** Mouvement du battant depuis la position fermée, dans le monde : la clé plantée dans la serrure le suit. */
  mouvementBattant(): Matrix4 {
    const versCharniere = new Matrix4().makeTranslation(DEMI_BATTANT, 0, 0)
    return new Matrix4()
      .makeTranslation(-DEMI_BATTANT, this.objet.position.y, 0)
      .multiply(new Matrix4().makeRotationY(this.#charniere.rotation.y))
      .multiply(versCharniere)
  }

  /** Ouvre le logement de la serrure dans le battant. */
  #percer(battant: Shape): Shape {
    const { largeur, bas, haut } = LOGEMENT
    const gauche = SERRURE.x - largeur / 2
    const droite = SERRURE.x + largeur / 2
    battant.holes.push(new Path().moveTo(gauche, SERRURE.y + bas).lineTo(droite, SERRURE.y + bas)
      .lineTo(droite, SERRURE.y + haut).lineTo(gauche, SERRURE.y + haut).closePath())
    return battant
  }

  #noir(couleur: string): MeshBasicMaterial {
    return new MeshBasicMaterial({ color: couleur, clippingPlanes: this.#sol })
  }

  #remplacer(piece: Mesh, geometrie: BufferGeometry): void {
    piece.geometry.dispose()
    piece.geometry = geometrie
  }
}
