import type { GesteOuverture } from './geste'

/** Une ligne et une page de molette, en pixels (Firefox compte en lignes). */
const PIXELS_PAR_LIGNE = 33
const TOUCHES = new Set(['ArrowDown', ' ', 'PageDown'])
const COMMANDES = 'a, button, input, select, textarea'

function lireCran({ deltaY, deltaMode }: WheelEvent): number {
  if (deltaMode === WheelEvent.DOM_DELTA_LINE) return deltaY * PIXELS_PAR_LIGNE
  return deltaMode === WheelEvent.DOM_DELTA_PAGE ? deltaY * innerHeight : deltaY
}

function estUneCommande(cible: EventTarget | null): boolean {
  return cible instanceof Element && cible.closest(COMMANDES) !== null
}

/**
 * Traduit la molette, le doigt, la souris et le clavier pour le geste. N'écoute que lorsqu'on le lui demande.
 * Les heures sont celles des gestes, pas celles où la page les reçoit : une image lente ne coupe pas un geste en deux.
 */
export class Ecoute {
  readonly #geste: GesteOuverture
  readonly #toile: HTMLElement
  /** Le visiteur reprend la main : le film ne doit plus avancer tout seul. */
  readonly #surReprise: () => void
  #arret: AbortController | null = null
  #indomptable = false

  constructor(geste: GesteOuverture, toile: HTMLElement, surReprise: () => void) {
    this.#geste = geste
    this.#toile = toile
    this.#surReprise = surReprise
  }

  /** Vrai si le navigateur refuse de retenir le défilement en cours : il faut attendre qu'il se calme. */
  get indomptable(): boolean { return this.#indomptable }

  ecouter(actif: boolean): void {
    if (actif === (this.#arret !== null)) return
    this.#arret?.abort()
    this.#arret = null
    if (!actif) return
    this.#arret = new AbortController()
    const { signal } = this.#arret
    const actives = { signal, passive: false } as const
    addEventListener('wheel', this.#cran, actives)
    addEventListener('keydown', this.#touche, { signal })
    addEventListener('touchstart', this.#poser, { signal, passive: true })
    addEventListener('touchmove', this.#glisser, actives)
    addEventListener('touchend', this.#lever, { signal })
    addEventListener('touchcancel', () => this.#geste.abandonner(), { signal })
    this.#toile.addEventListener('pointerdown', this.#saisir, { signal })
    addEventListener('pointermove', this.#tirer, { signal })
    addEventListener('pointerup', this.#relacher, { signal })
    addEventListener('blur', () => this.#geste.abandonner(), { signal })
  }

  readonly #cran = (evenement: WheelEvent): void => {
    if (evenement.ctrlKey) return // zoom de la page
    const retenu = this.#geste.defiler(lireCran(evenement), evenement.timeStamp)
    this.#indomptable = retenu && !evenement.cancelable
    if (retenu && evenement.cancelable) evenement.preventDefault()
    if (!retenu) this.#surReprise()
  }

  readonly #touche = (evenement: KeyboardEvent): void => {
    if (evenement.shiftKey || evenement.ctrlKey || evenement.metaKey || evenement.altKey) return
    if (!TOUCHES.has(evenement.key) || estUneCommande(evenement.target)) {
      this.#surReprise()
      return
    }
    // Une touche gardée enfoncée est encore le geste d'avant.
    const retenu = evenement.repeat || this.#geste.appuyer(evenement.timeStamp)
    if (retenu) evenement.preventDefault()
    else this.#surReprise()
  }

  readonly #poser = (evenement: TouchEvent): void => {
    this.#surReprise()
    if (evenement.touches.length === 1) this.#geste.saisir(evenement.touches[0].clientY, evenement.timeStamp)
    else this.#geste.abandonner()
  }

  readonly #glisser = (evenement: TouchEvent): void => {
    const retenu = this.#geste.tirer(evenement.touches[0].clientY, evenement.timeStamp)
    if (retenu && evenement.cancelable) evenement.preventDefault()
  }

  readonly #lever = (evenement: TouchEvent): void => this.#geste.lacher(evenement.timeStamp)

  readonly #saisir = (evenement: PointerEvent): void => {
    if (evenement.pointerType === 'touch' || evenement.button !== 0) return
    this.#geste.saisir(evenement.clientY, evenement.timeStamp)
  }

  readonly #tirer = (evenement: PointerEvent): void => {
    if (evenement.pointerType !== 'touch') this.#geste.tirer(evenement.clientY, evenement.timeStamp)
  }

  readonly #relacher = (evenement: PointerEvent): void => {
    if (evenement.pointerType !== 'touch') this.#geste.lacher(evenement.timeStamp)
  }
}
