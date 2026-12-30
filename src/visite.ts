import type { Film } from './film/film'
import { brancherPasser, montrerFilm, montrerPanne, montrerSuiteSeule, type Page } from './page'
import { Place } from './place'
import { Raccord } from './raccord'
import type { Suite } from './suite/suite'

const CALME = '(prefers-reduced-motion: reduce)'
const ATTENTE_IMAGE = 4000 // millisecondes laissées au navigateur pour rendre la carte graphique

/** Refait les parties de la suite ; celle qu'on lisait reste sous les yeux, même si une autre a changé de hauteur. */
function garderPlace(conteneur: HTMLElement, refaire: () => void): void {
  const boites = (): DOMRect[] => [...conteneur.children].map((partie) => partie.getBoundingClientRect())
  const avant = boites()
  const rang = avant.findIndex(({ bottom }) => bottom > innerHeight / 2)
  refaire()
  const apres = boites()[rang]
  if (!apres) return
  const haut = Math.max(avant[rang]?.top ?? 0, Math.min(0, innerHeight - apres.height))
  scrollBy({ top: apres.top - haut, behavior: 'instant' })
}

/** La visite : le film puis la suite, ou la suite seule quand le visiteur réduit les animations ou que la 3D manque. */
export class Visite {
  readonly #page: Page
  readonly #calme = matchMedia(CALME)
  #creerSuite: ((conteneur: HTMLElement) => Suite) | null = null
  #suite: Suite | null = null
  #film: Film | null = null
  #raccord: Raccord | null = null
  #oublierPasser: () => void = () => {}
  /** Le film ne jouera pas, ou plus. */
  #sansFilm = false
  #perte: ReturnType<typeof setTimeout> | undefined

  constructor(page: Page) {
    this.#page = page
    this.#sansFilm = this.#calme.matches
    new Place(page.toile, page.suite, () => (this.#raccord?.couvert ? null : this.#film))
    this.#calme.addEventListener('change', this.#changerCalme)
    page.toile.addEventListener('webglcontextlost', this.#perdreImage)
    page.toile.addEventListener('webglcontextrestored', this.#retrouverImage)
  }

  async commencer(): Promise<void> {
    const suite = this.#preparerSuite()
    if (!this.#sansFilm) await this.#jouer(suite)
    await suite
    if (this.#sansFilm && this.#page.suite.hidden) montrerSuiteSeule(this.#page)
    document.documentElement.dataset.film = 'pret'
  }

  /** Le film ne peut pas jouer : un message prend sa place. */
  abandonner(): void {
    this.#quitterFilm()
    montrerPanne(this.#page)
  }

  async #preparerSuite(): Promise<void> {
    const { creerSuite } = await import('./suite/suite')
    this.#creerSuite = creerSuite
    this.#suite = creerSuite(this.#page.suite)
  }

  async #jouer(suite: Promise<void>): Promise<void> {
    const { toile, piste } = this.#page
    // Chargé à part : la question s'affiche tout de suite, et une panne de chargement se rattrape.
    const { Film } = await import('./film/film')
    if (this.#sansFilm) return
    const film = await Film.creer({ toile, piste, surImage: () => this.#raccord?.actualiser() })
    this.#film = film
    await suite
    if (this.#sansFilm) {
      this.#quitterFilm()
      return
    }
    const raccord = new Raccord(this.#page, film)
    this.#raccord = raccord
    this.#oublierPasser = brancherPasser(this.#page, film, raccord.actualiser)
    montrerFilm(this.#page)
  }

  #quitterFilm(): void {
    this.#sansFilm = true
    clearTimeout(this.#perte)
    this.#oublierPasser()
    this.#raccord?.detruire()
    this.#raccord = null
    this.#film?.detruire()
    this.#film = null
  }

  /** Le réglage change pendant la visite. Rien ne se met à bouger tout seul : sans le film, on reste sans le film. */
  readonly #changerCalme = (): void => {
    const lisaitLaSuite = this.#sansFilm || this.#raccord?.couvert === true
    if (this.#calme.matches) this.#quitterFilm()
    if (!this.#creerSuite) return // encore en chargement : la suite sera créée avec le bon réglage
    const refaire = (): void => {
      if (this.#sansFilm) montrerSuiteSeule(this.#page)
      this.#suite?.detruire()
      this.#suite = this.#creerSuite?.(this.#page.suite) ?? null
    }
    if (lisaitLaSuite) garderPlace(this.#page.suite, refaire)
    else {
      refaire()
      scrollTo({ top: 0, behavior: 'instant' })
    }
  }

  /** Le système a repris la carte graphique : elle revient presque toujours. Sinon, la visite continue sans le film. */
  readonly #perdreImage = (evenement: Event): void => {
    if (this.#sansFilm) return
    evenement.preventDefault() // sans quoi le navigateur ne la rend jamais
    this.#page.toile.classList.add('efface')
    clearTimeout(this.#perte)
    this.#perte = setTimeout(() => {
      if (this.#raccord?.couvert) {
        this.#quitterFilm()
        garderPlace(this.#page.suite, () => montrerSuiteSeule(this.#page))
      } else {
        this.abandonner()
        scrollTo({ top: 0, behavior: 'instant' })
      }
    }, ATTENTE_IMAGE)
  }

  readonly #retrouverImage = (): void => {
    if (this.#sansFilm) return
    clearTimeout(this.#perte)
    this.#page.toile.classList.remove('efface')
  }
}
