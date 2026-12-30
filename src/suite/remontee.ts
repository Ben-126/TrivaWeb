const VRAIE_REMONTEE = 24 // pixels : en dessous, c'est un doigt qui tremble sur le pavé tactile

/** Prévient à chaque défilement. remonte : de combien de pixels la page vient de remonter, ou 0. Renvoie de quoi arrêter. */
export function ecouterDefilement(action: (remonte: number) => void): () => void {
  let avant = scrollY
  let montee = 0
  const ecouter = (): void => {
    const pas = Math.max(0, avant - scrollY)
    montee = pas > 0 ? montee + pas : 0
    avant = scrollY
    action(montee >= VRAIE_REMONTEE ? pas : 0)
  }
  addEventListener('scroll', ecouter, { passive: true })
  return () => removeEventListener('scroll', ecouter)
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
