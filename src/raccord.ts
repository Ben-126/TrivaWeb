import './raccord.css'
import type { Film } from './film/film'
import { suivreFin, type Page } from './page'

const ECRAN_BAS = '(max-height: 559px)'
/* En hauteurs d'image, depuis le haut de la suite. */
const SEUIL = 0.1 // en dessous, on revient au film : l'image reste fixe le temps du fondu
const LOIN = 1.72 // au-delà, on n'attend plus que le film ait rattrapé le défilement
const VITESSE_FONDU = 2.5 // le film a disparu quand la suite est montée des deux cinquièmes
const EN_PLACE = 0.72 // la partie A a pris la place du film : --x-avance dans raccord.css
const REPOS = 400 // millisecondes : le fondu est fini, le film peut s'arrêter et disparaître

/** Passe du film à la suite, et retour, sans que l'iPhone bouge. */
export class Raccord {
  readonly #page: Page
  readonly #film: Film
  readonly #bas = matchMedia(ECRAN_BAS)
  #ouverte = false
  #couvert = false
  #attente: ReturnType<typeof setTimeout> | undefined

  constructor(page: Page, film: Film) {
    this.#page = page
    this.#film = film
    page.suite.classList.add('apres-film')
    // Le film arrêté n'appelle plus rien : c'est le défilement qui le réveille.
    addEventListener('scroll', this.actualiser, { passive: true })
    addEventListener('resize', this.actualiser)
    page.suite.addEventListener('focusin', this.#suivreFocus)
  }

  /** Le visiteur regarde déjà la suite : le film est caché derrière. */
  get couvert(): boolean { return this.#couvert }

  detruire(): void {
    clearTimeout(this.#attente)
    removeEventListener('scroll', this.actualiser)
    removeEventListener('resize', this.actualiser)
    this.#page.suite.removeEventListener('focusin', this.#suivreFocus)
    this.#page.toile.style.opacity = ''
    this.#page.toile.style.visibility = ''
  }

  /** Au clavier, le navigateur peut s'arrêter juste avant l'app, là où le film la cache encore : on finit le chemin. */
  readonly #suivreFocus = ({ target }: FocusEvent): void => {
    const { suite, toile } = this.#page
    if (target === suite || this.#bas.matches) return
    requestAnimationFrame(() => {
      const manque = suite.getBoundingClientRect().top + EN_PLACE * toile.clientHeight
      if (manque > 0) scrollBy({ top: Math.ceil(manque), behavior: 'instant' })
    })
  }

  /** À chaque image du film, à chaque défilement. */
  readonly actualiser = (): void => {
    suivreFin(this.#page, this.#film)
    const { suite, toile } = this.#page
    if (!this.#ouverte) {
      // Le film s'arrête à l'iPhone verrouillé parce que la page s'y arrête : la suite n'y a pas encore de place.
      if (!this.#film.enEntier) return
      this.#ouverte = true
      suite.hidden = false
    }
    const haut = suite.getBoundingClientRect().top
    const devant = this.#estDevant(-haut / Math.max(1, toile.clientHeight))
    suite.classList.toggle('net', haut > 0)
    suite.classList.toggle('devant', devant)
    this.#couvrir(devant && haut <= 0)
    this.#estomper(haut / Math.max(1, toile.clientHeight))
  }

  #estDevant(avance: number): boolean {
    if (this.#bas.matches) return true
    return avance >= SEUIL && (this.#film.credit === 1 || avance > LOIN)
  }

  /** Écran bas : la suite monte par-dessus le film, dont l'iPhone s'efface au lieu d'être coupé. */
  #estomper(reste: number): void {
    const montee = this.#bas.matches && reste < 1
    this.#page.toile.style.opacity = montee ? String(Math.max(0, 1 - (1 - reste) * VITESSE_FONDU)) : ''
  }

  #couvrir(couvert: boolean): void {
    if (couvert === this.#couvert) return
    this.#couvert = couvert
    clearTimeout(this.#attente)
    if (couvert) this.#attente = setTimeout(() => this.#cacher(true), REPOS)
    else this.#cacher(false)
  }

  /** Caché pour de bon : au bas de la page, le rebond d'un iPhone découvre ce qui est derrière la suite. */
  #cacher(cache: boolean): void {
    this.#film.suspendre(cache)
    this.#page.toile.style.visibility = cache ? 'hidden' : ''
  }
}
