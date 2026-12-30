import { animationsReduites, creer, creerIcone } from '../dom'
import { APP } from '../textes'
import { Feuille } from './feuille'
import { creerTemoins, creerTrace } from './icones'
import { BOUTONS, DECOUVRIR, MODES, NOM_ECRAN, type Ecran, type Mode } from './textes'
import { creerTouche } from './touche'
import { vueConversation, vueDecouvrir, vueHors, vueModes, type Gestes, type Vue, type VueConversation, type VueModes } from './vues'

const HEURE = '09:41'
const FONDU = 350 // millisecondes, comme dans telephone.css
const ECHANGE = { duration: 220, easing: 'cubic-bezier(0.2, 0, 0, 1)' } as const
const RELECTURE = 160 // millisecondes : on voit la coche passer avant que le choix se referme
const MARGE_FIL = 24 // points au-dessus des images, comme en haut de la conversation
/** Milieu de chaque onglet, en points, relevé sur l'app. */
const MILIEUX = [69.6, 136.3, 208.3, 276.8, 336.4] as const

/** L'iPhone de la partie A : le même que dans le film, mais en HTML, pour être touché et lu. */
export class Telephone {
  readonly element: HTMLElement
  readonly #ecran: HTMLElement
  readonly #conversation: VueConversation
  readonly #hors = vueHors()
  readonly #modes: VueModes
  readonly #vues: Readonly<Record<Ecran, HTMLElement>>
  readonly #feuille: Feuille
  readonly #titre = creer('b', { classe: 'x-titre', texte: APP.onglets[0].nom })
  readonly #saisie: HTMLElement
  readonly #boutonMode: HTMLButtonElement
  readonly #onglets: readonly HTMLButtonElement[]
  #fermeture: ReturnType<typeof setTimeout> | undefined

  /** choisir : le visiteur a touché de quoi changer d'écran. */
  constructor(choisir: (ecran: Ecran) => void) {
    const gestes: Gestes = {
      montrerImages: () => choisir('images'),
      ouvrirSource: (numero) => this.#feuille.montrerSource(numero),
      agrandirSchema: () => this.#feuille.montrerSchema(),
      lireVideo: () => this.#feuille.montrerVideo(),
      choisirMode: (mode) => {
        this.#regler(mode)
        this.#fermeture = setTimeout(() => this.#presenterChoix(false), RELECTURE)
      },
    }
    this.#conversation = vueConversation(gestes)
    this.#modes = vueModes(gestes)
    const { element: conversation } = this.#conversation
    this.#vues = { sources: conversation, images: conversation, modes: this.#modes.element, hors: this.#hors.element, decouvrir: vueDecouvrir() }
    this.#boutonMode = creerTouche('x-rond-saisie', () => this.#toucherMode(choisir))
    this.#saisie = creer('div', { classe: 'x-saisie' },
      creer('span', { classe: 'x-rond-saisie x-decor' }, creer('span', {}, creerIcone('trombone', '#fff'))), this.#boutonMode,
      creer('span', { classe: 'x-champ', texte: APP.invite }),
      creer('span', { classe: 'x-rond-saisie x-micro x-decor' }, creer('span', {}, creerIcone('micro', '#fff'))))
    this.#onglets = this.#creerOnglets(choisir)
    const onglets = creer('div', { classe: 'x-onglets' }, creer('i', { classe: 'x-pastille' }), ...this.#onglets)
    const haut = creer('div', { classe: 'x-haut' }, creer('b', { classe: 'x-heure', texte: HEURE }), creer('i', { classe: 'x-ilot' }),
      creerTemoins(false), creerTemoins(true), this.#titre, creer('span', { classe: 'x-compose' }, creerIcone('compose', '#fff')))
    haut.setAttribute('aria-hidden', 'true')
    const vues = creer('div', { classe: 'x-vues' }, ...new Set(Object.values(this.#vues)))
    this.#feuille = new Feuille([vues, this.#saisie, onglets])
    this.#ecran = creer('div', { classe: 'x-ecran', attributs: { role: 'group', 'aria-label': NOM_ECRAN } },
      vues, haut, this.#saisie, onglets, this.#feuille.element)
    this.element = creer('div', { classe: 'x-telephone' }, this.#ecran)
    this.#regler('approfondie')
    this.#presenterChoix(false)
    this.#ecran.addEventListener('click', ({ target }) => {
      // À côté du choix : il se referme, comme dans l'app.
      if (target instanceof Element && !target.closest('.x-choix, .x-rond-saisie')) this.#presenterChoix(false)
    })
    this.#ecran.addEventListener('keydown', ({ key }) => { if (key === 'Escape') this.#presenterChoix(false) })
  }

  /** L'iPhone n'est plus à l'écran. */
  suspendre(): void {
    this.#feuille.suspendre()
  }

  montrer(ecran: Ecran): void {
    this.#feuille.fermer()
    this.#ecran.dataset.ecran = ecran
    this.#presenterChoix(ecran === 'modes')
    // Sur les autres écrans, la conversation s'efface telle qu'elle était.
    if (this.#vues[ecran] === this.#conversation.element) this.#conversation.element.dataset.suite = ecran === 'images' ? 'medias' : 'boutons'
    for (const vue of new Set(Object.values(this.#vues))) {
      const visible = vue === this.#vues[ecran]
      vue.classList.toggle('x-visible', visible)
      vue.inert = !visible
    }
    const decouvrir = ecran === 'decouvrir'
    this.#saisie.inert = decouvrir
    this.#titrer(decouvrir ? DECOUVRIR.titre : APP.onglets[0].nom)
    this.#onglets.forEach((onglet, i) => {
      if (i === (decouvrir ? 1 : 0)) onglet.setAttribute('aria-current', 'page')
      else onglet.removeAttribute('aria-current')
    })
  }

  /** Charge les images avant qu'on y arrive : elles n'apparaissent pas après coup. */
  preparer(): void {
    for (const image of this.#conversation.medias.querySelectorAll('img')) image.loading = 'eager'
  }

  #titrer(titre: string): void {
    if (this.#titre.textContent === titre) return
    this.#titre.textContent = titre
    if (!animationsReduites()) this.#titre.animate({ opacity: [0, 1] }, FONDU)
  }

  /** Où la conversation doit être arrivée. lecture : de 0 (la question) à 1 (le bas des sources). */
  placeConversation(ecran: Ecran, lecture: number): number {
    const { fil, boutons, medias } = this.#conversation
    const max = fil.scrollHeight - fil.clientHeight
    if (ecran !== 'sources') return Math.min(max, medias.offsetTop - this.#points(MARGE_FIL))
    return Math.min(max, Math.max(0, boutons.offsetTop + boutons.offsetHeight + this.#points(MARGE_FIL) - fil.clientHeight)) * lecture
  }

  defiler(y: number): void {
    this.#poser(this.#conversation, y)
  }

  /** Sur un petit iPhone, la réponse hors connexion dépasse : elle monte comme l'autre. */
  defilerHors(lecture: number): void {
    const { fil } = this.#hors
    this.#poser(this.#hors, (fil.scrollHeight - fil.clientHeight) * lecture)
  }

  /** Une citation pulse une seule fois : l'écran se touche. */
  pulser(): void {
    this.#conversation.citation.classList.add('x-pulse')
  }

  #poser({ fil }: Vue, y: number): void {
    if (Math.abs(fil.scrollTop - y) < 0.5) return
    fil.scrollTop = y
    fil.classList.toggle('x-defile', y > 1)
  }

  #points(nombre: number): number {
    return (nombre * this.#ecran.clientWidth) / 402
  }

  /** Au clavier, on entre dans le choix ; en le quittant, on revient sur son bouton. */
  #toucherMode(choisir: (ecran: Ecran) => void): void {
    if (this.#ecran.dataset.ecran === 'modes') this.#presenterChoix(!this.#ecran.hasAttribute('data-choix'))
    else choisir('modes')
    if (this.#ecran.hasAttribute('data-choix') && this.#boutonMode.matches(':focus-visible')) {
      this.#modes.choix.querySelector<HTMLElement>('[aria-pressed=true]')?.focus({ preventScroll: true })
    }
  }

  #presenterChoix(ouvert: boolean): void {
    clearTimeout(this.#fermeture)
    const { choix } = this.#modes
    if (!ouvert && choix.contains(document.activeElement)) this.#boutonMode.focus({ preventScroll: true })
    this.#ecran.toggleAttribute('data-choix', ouvert)
    choix.inert = !ouvert
    this.#boutonMode.setAttribute('aria-expanded', String(ouvert))
  }

  #regler(mode: Mode): void {
    this.#modes.cocher(mode)
    // Le mode du film a l'icône du film, au trait près.
    const icone = mode === 'approfondie' ? creerIcone('loupeTexte', '#fff') : creerTrace(mode)
    this.#boutonMode.replaceChildren(creer('span', {}, icone))
    if (this.element?.isConnected && !animationsReduites()) icone.animate({ opacity: [0, 1], scale: [0.7, 1] }, ECHANGE)
    const nom = MODES.find(({ id }) => id === mode)?.nom ?? ''
    this.#boutonMode.setAttribute('aria-label', `${BOUTONS.mode}\u00a0: ${nom}`)
  }

  #creerOnglets(choisir: (ecran: Ecran) => void): HTMLButtonElement[] {
    return APP.onglets.map(({ nom, icone }, i) => {
      const plein = icone === 'etoile' || icone === 'engrenage'
      const onglet = creerTouche('x-onglet', () => choisir(i === 0 ? 'sources' : 'decouvrir'),
        creerIcone(icone, '#f9f9f9', 'x-eteint', plein), creerIcone(icone, '#0a84ff', 'x-allume'), nom)
      onglet.style.setProperty('--milieu', String(MILIEUX[i]))
      // Seuls Recherche et Découvrir ont un écran préparé.
      onglet.disabled = i > 1
      return onglet
    })
  }
}
