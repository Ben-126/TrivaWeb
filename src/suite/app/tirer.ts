const SEUIL_CLIC = 4 // pixels : en dessous, c'est un clic
const PART_FERMEE = 0.35 // tirée de plus du tiers de sa hauteur, la fiche se ferme
const VITESSE_FERMETURE = 0.5 // pixels par milliseconde : un geste vif la ferme aussi
const RESISTANCE = 0.15 // vers le haut, elle retient le doigt

/** Tire une fiche vers le bas, comme sur iOS : elle suit le doigt, puis se ferme ou revient. */
export function rendreTirable(fiche: HTMLElement, fermer: () => void): void {
  let geste: { readonly depart: number; readonly echelle: number; y: number; heure: number; vitesse: number } | null = null
  let tiree = false

  fiche.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return
    tiree = false
    // L'écran est réduit : le doigt bouge en pixels, la fiche en points.
    const echelle = fiche.getBoundingClientRect().height / fiche.offsetHeight || 1
    geste = { depart: e.clientY, echelle, y: e.clientY, heure: e.timeStamp, vitesse: 0 }
  })
  fiche.addEventListener('pointermove', (e) => {
    if (!geste) return
    const ecart = e.clientY - geste.depart
    if (!tiree && Math.abs(ecart) < SEUIL_CLIC) return
    if (!tiree) fiche.setPointerCapture(e.pointerId)
    tiree = true
    geste.vitesse = (e.clientY - geste.y) / Math.max(1, e.timeStamp - geste.heure)
    Object.assign(geste, { y: e.clientY, heure: e.timeStamp })
    fiche.style.transition = 'none'
    fiche.style.transform = `translateY(${(ecart > 0 ? ecart : ecart * RESISTANCE) / geste.echelle}px)`
  })
  const lacher = (annule: boolean): void => {
    if (!geste) return
    const { depart, y, vitesse } = geste
    geste = null
    if (!tiree) return
    const part = (y - depart) / fiche.getBoundingClientRect().height
    // Sans style en propre, elle repart d'où elle est, avec les transitions de la feuille de style.
    fiche.style.transition = ''
    fiche.style.transform = ''
    if (!annule && (part > PART_FERMEE || vitesse > VITESSE_FERMETURE)) fermer()
  }
  fiche.addEventListener('pointerup', () => lacher(false))
  fiche.addEventListener('pointercancel', () => lacher(true))
  // Tirer n'est pas cliquer : la poignée ne ferme pas une fiche qui revient.
  fiche.addEventListener('click', (e) => {
    if (tiree) e.stopPropagation()
    tiree = false
  }, true)
}
