/** Prévient à chaque défilement, en disant si la page remonte. Renvoie de quoi arrêter. */
export function ecouterDefilement(action: (remonte: boolean) => void): () => void {
  let avant = scrollY
  const ecouter = (): void => {
    const remonte = scrollY < avant
    avant = scrollY
    action(remonte)
  }
  addEventListener('scroll', ecouter, { passive: true })
  return () => removeEventListener('scroll', ecouter)
}

/**
 * Raccourcit une partie collée sans que l'image bouge. collee : pixels déjà parcourus qui restent
 * au-dessus de l'écran, si la partie est encore collée ; au-delà, c'est son bas qui ne bouge pas.
 */
export function raccourcir(partie: HTMLElement, reduire: () => void, collee: number): void {
  const avant = partie.getBoundingClientRect()
  reduire()
  if (-avant.top <= collee) return // rien n'a été retiré au-dessus de l'écran
  const apres = partie.getBoundingClientRect()
  const encoreCollee = avant.bottom >= innerHeight
  scrollBy({ top: encoreCollee ? apres.top + collee : apres.bottom - avant.bottom, behavior: 'instant' })
}
