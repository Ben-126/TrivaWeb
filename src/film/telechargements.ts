/** Les modèles 3D, demandés dès l'ouverture de la page, pendant que le code du film arrive encore. */
export const MODELES = { cle: '/modeles/cle.glb', serrure: '/modeles/serrure.glb', iphone: '/modeles/iphone.glb' } as const
export type CheminModele = (typeof MODELES)[keyof typeof MODELES]

const enRoute = new Map<CheminModele, Promise<ArrayBuffer>>()

async function telecharger(chemin: CheminModele): Promise<ArrayBuffer> {
  const reponse = await fetch(chemin)
  if (!reponse.ok) throw new Error(`Modèle introuvable (${reponse.status}) : ${chemin}`)
  return reponse.arrayBuffer()
}

/** Pas un `<link rel="preload">` : Safari le télécharge, puis redemande le fichier. */
export function demanderModeles(): void {
  for (const chemin of Object.values(MODELES)) {
    const demande = telecharger(chemin)
    demande.catch(() => enRoute.delete(chemin)) // le film redemandera, et c'est lui qui signalera la panne
    enRoute.set(chemin, demande)
  }
}

export function recevoirModele(chemin: CheminModele): Promise<ArrayBuffer> {
  const demande = enRoute.get(chemin) ?? telecharger(chemin)
  enRoute.delete(chemin) // lu une fois : inutile de garder le fichier en mémoire
  return demande
}
