const VRAIE_REMONTEE = 24 // pixels : en dessous, c'est un doigt qui tremble sur le pavé tactile

type Action = (remonte: number) => void

/** Toutes les parties ensemble : quand l'une se raccourcit, la page se déplace, et les autres ne doivent pas y voir un geste. */
const actions = new Set<Action>()
let avant = 0
let montee = 0

function ecouter(): void {
  const pas = Math.max(0, avant - scrollY)
  montee = pas > 0 ? montee + pas : 0
  const remonte = montee >= VRAIE_REMONTEE ? pas : 0
  for (const action of [...actions]) action(remonte)
  avant = scrollY
}

/** Prévient à chaque défilement. remonte : de combien de pixels la page vient de remonter, ou 0. Renvoie de quoi arrêter. */
export function ecouterDefilement(action: Action): () => void {
  if (actions.size === 0) {
    avant = scrollY
    montee = 0
    addEventListener('scroll', ecouter, { passive: true })
  }
  actions.add(action)
  return () => {
    actions.delete(action)
    if (actions.size === 0) removeEventListener('scroll', ecouter)
  }
}

/**
 * Raccourcit une partie collée sans que l'image saute. collee : pixels déjà parcourus qui restent
 * au-dessus de l'écran, si la partie est encore collée ; remonte : le geste en cours, qui n'est pas perdu.
 * Au-delà, c'est son bas qui ne bouge pas.
 */
export function raccourcir(partie: HTMLElement, reduire: () => void, collee: number, remonte: number): void {
  const avant = partie.getBoundingClientRect()
  reduire()
  if (-avant.top <= collee) return // rien n'a été retiré au-dessus de l'écran
  const apres = partie.getBoundingClientRect()
  const encoreCollee = avant.bottom >= innerHeight
  scrollBy({ top: encoreCollee ? apres.top + collee - remonte : apres.bottom - avant.bottom, behavior: 'instant' })
}
