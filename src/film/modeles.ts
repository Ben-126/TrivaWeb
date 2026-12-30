import { Mesh, type BufferGeometry, type Material, type Object3D } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { recevoirModele, type CheminModele } from './telechargements'

const MILLIMETRES_PAR_METRE = 1000 // le glTF de Sculta est en mètres

/** Charge un modèle fabriqué avec Sculta (sources dans modeles/), remis en millimètres. */
export async function chargerModele(chemin: CheminModele): Promise<Object3D> {
  const { scene } = await new GLTFLoader().parseAsync(await recevoirModele(chemin), '')
  scene.scale.setScalar(MILLIMETRES_PAR_METRE)
  return scene
}

export function trouverPiece(racine: Object3D, nom: string): Mesh<BufferGeometry, Material> {
  const piece = racine.getObjectByName(nom)
  if (!(piece instanceof Mesh)) throw new Error(`Pièce absente du modèle : ${nom}`)
  return piece
}
