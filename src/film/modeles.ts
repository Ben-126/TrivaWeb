import { Mesh, type BufferGeometry, type Material, type Object3D } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'

const MILLIMETRES_PAR_METRE = 1000 // le glTF de Sculta est en mètres

/** Charge un modèle fabriqué avec Sculta (sources dans modeles/), remis en millimètres. */
export async function chargerModele(chemin: string): Promise<Object3D> {
  const { scene } = await new GLTFLoader().loadAsync(chemin)
  scene.scale.setScalar(MILLIMETRES_PAR_METRE)
  return scene
}

export function trouverPiece(racine: Object3D, nom: string): Mesh<BufferGeometry, Material> {
  const piece = racine.getObjectByName(nom)
  if (!(piece instanceof Mesh)) throw new Error(`Pièce absente du modèle : ${nom}`)
  return piece
}
