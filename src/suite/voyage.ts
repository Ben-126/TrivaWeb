import { BOUT, creerCle } from './cle'
import { animationsReduites, creer, creerIcone, creerSvg, type Partie } from './dom'
import { creerIpad, creerIphone, creerMac, type Appareil } from './ecrans'
import { avancementEmpile, borner, courbe, etatVoyage, type Point } from './trajet'
import { VOYAGE } from './textes'

const EMPILE = '(max-width: 819px)' // même seuil que dans suite.css
const REGARD = 0.55 // hauteur de l'écran où la clé se trouve quand les appareils sont empilés
const APRES_MAC = 90 // pixels de défilement pour finir le tour de clé
const DETOUR = 150 // pixels : écart de la courbe quand les appareils sont empilés
const HAUT_COURBE = -90 // pixels au-dessus de la rangée (les tangentes, pas le sommet)
const QUART_DE_TOUR = 90
const LISSAGE = 0.14 // secondes
const PRESQUE = 0.0005
const MAC_OUVERT = 0.95 // à partir de là, le voyage est fini : la clé termine son tour toute seule

interface Etape {
  readonly trace: SVGPathElement
  readonly cache: SVGPathElement
}

function creerEtape(rang: number): Etape & { readonly noeuds: readonly SVGElement[] } {
  const cache = creerSvg('path', { attributs: { pathLength: '1', fill: 'none', stroke: '#fff', 'stroke-width': '12', 'stroke-dasharray': '1 1' } })
  const masque = creerSvg('mask', { attributs: { id: `voyage-${rang}`, maskUnits: 'userSpaceOnUse', x: '-500', y: '-500', width: '4000', height: '4000' } }, cache)
  const trace = creerSvg('path', { classe: 'v-pointille', attributs: { mask: `url(#voyage-${rang})` } })
  return { trace, cache, noeuds: [masque, trace] }
}

/** Un écran en veille : noir, avec un petit cadenas, qui s'efface quand la clé tourne. */
function endormir({ ecran }: Appareil): HTMLElement {
  const veille = creer('div', { classe: 'a-veille' }, creerIcone('cadenas', '#8e8e93'))
  ecran.append(veille)
  return veille
}

class Voyage implements Partie {
  readonly element: HTMLElement
  readonly #iphone = creerIphone()
  readonly #ipad = creerIpad()
  readonly #mac = creerMac()
  readonly #veilles = [endormir(this.#ipad), endormir(this.#mac)] as const
  readonly #cle = creerCle('v-cle')
  readonly #etapes = [creerEtape(1), creerEtape(2)] as const
  readonly #scene: HTMLElement
  readonly #empile = matchMedia(EMPILE)
  readonly #taille = new ResizeObserver(() => this.#mesurer())
  readonly #vue = new IntersectionObserver(([entree]) => this.#suivre(entree?.isIntersecting ?? false))
  #centres: readonly [Point, Point, Point] = [{ x: 0, y: 0 }, { x: 0, y: 0 }, { x: 0, y: 0 }]
  #avancement = 0
  #boucle = 0
  #heure = 0
  /** Avancement le plus loin demandé par le défilement. */
  #atteint = 0
  /** Part du voyage dont le défilement a été retiré de la page. */
  #retire = 0
  #hauteurPage = 0

  constructor() {
    const pointilles = creerSvg('svg', { classe: 'v-traces' }, ...this.#etapes.flatMap(({ noeuds }) => noeuds))
    this.#scene = creer('div', { classe: 'v-scene', attributs: { role: 'img', 'aria-label': VOYAGE.description } },
      pointilles, this.#iphone.element, this.#ipad.element, this.#mac.element, this.#cle)
    const collant = creer('div', { classe: 'v-collant' }, this.#scene,
      creer('h2', { texte: VOYAGE.titre, attributs: { id: 'titre-voyage' } }),
      creer('p', { classe: 's-petit', texte: VOYAGE.precision }))
    this.element = creer('section', { classe: 's-partie s-voyage', attributs: { 'aria-labelledby': 'titre-voyage' } }, collant)
    if (animationsReduites()) {
      this.element.classList.add('v-calme') // tout est allumé, rien ne bouge
      this.#poser(1)
      return
    }
    this.#taille.observe(this.#scene)
    this.#vue.observe(this.element)
    this.#hauteurPage = scrollY
    addEventListener('scroll', this.#ecouterSens, { passive: true })
  }

  detruire(): void {
    this.#taille.disconnect()
    this.#vue.disconnect()
    cancelAnimationFrame(this.#boucle)
    removeEventListener('scroll', this.#ecouterSens)
  }

  readonly #ecouterSens = (): void => {
    const remonte = scrollY < this.#hauteurPage
    this.#hauteurPage = scrollY
    if (this.#empile.matches) return
    this.#cible() // retient le point atteint, même entre deux images
    if (remonte && this.#atteint > this.#retire) this.#liberer()
  }

  /** En remontant, rien ne résiste : le défilement déjà utilisé quitte la page, sans que l'image bouge. */
  #liberer(): void {
    const avant = this.element.getBoundingClientRect()
    if (this.#atteint >= MAC_OUVERT) this.#atteint = 1
    this.#retire = this.#atteint
    this.element.style.setProperty('--v-retire', String(this.#retire))
    this.element.classList.toggle('v-fini', this.#retire === 1)
    if (avant.top >= 0) return // la partie est plus bas : rien à compenser
    const apres = this.element.getBoundingClientRect()
    const collee = avant.bottom >= innerHeight
    scrollBy({ top: collee ? apres.top : apres.bottom - avant.bottom, behavior: 'instant' })
    this.#hauteurPage = scrollY
  }

  #mesurer(): void {
    const scene = this.#scene.getBoundingClientRect()
    if (scene.width === 0) return
    const centre = ({ ecran }: Appareil): Point => {
      const r = ecran.getBoundingClientRect()
      return { x: r.left - scene.left + r.width / 2, y: r.top - scene.top + r.height / 2 }
    }
    this.#centres = [centre(this.#iphone), centre(this.#ipad), centre(this.#mac)]
    const [a, b, c] = this.#centres
    const empile = this.#empile.matches
    const traces = [[a, b], [b, c]] as const
    this.#etapes.forEach(({ trace, cache }, i) => {
      const d = courbe(traces[i][0], traces[i][1], empile ? DETOUR : HAUT_COURBE, empile)
      trace.setAttribute('d', d)
      cache.setAttribute('d', d)
    })
    this.#poser(this.#avancement)
  }

  /** Le voyage ne revient jamais en arrière : un écran ouvert reste ouvert quand on remonte. */
  #cible(): number {
    this.#atteint = Math.max(this.#atteint, this.#defilement())
    return this.#atteint
  }

  /** Où en est le défilement, de 0 à 1. */
  #defilement(): number {
    if (this.#empile.matches) {
      const [a, b, c] = this.#centres
      return avancementEmpile(innerHeight * REGARD - this.#scene.getBoundingClientRect().top, [a.y, b.y, c.y], APRES_MAC)
    }
    const { top, height } = this.element.getBoundingClientRect()
    return this.#retire + (1 - this.#retire) * borner(-top / Math.max(1, height - innerHeight))
  }

  #suivre(visible: boolean): void {
    cancelAnimationFrame(this.#boucle)
    // Un grand saut a pu passer par-dessus la partie : on la retrouve toujours dans l'état du défilement.
    this.#poser(this.#cible())
    if (!visible) return
    this.#heure = performance.now()
    this.#boucle = requestAnimationFrame(this.#image)
  }

  readonly #image = (heure: number): void => {
    const ecart = this.#cible() - this.#avancement
    const secondes = Math.max(0, heure - this.#heure) / 1000
    this.#heure = heure
    if (ecart !== 0) {
      const pas = Math.abs(ecart) < PRESQUE ? ecart : ecart * (1 - Math.exp(-secondes / LISSAGE))
      this.#poser(this.#avancement + pas)
    }
    this.#boucle = requestAnimationFrame(this.#image)
  }

  #poser(avancement: number): void {
    this.#avancement = avancement
    const etat = etatVoyage(avancement)
    this.#veilles[0].style.opacity = String(1 - etat.ipad)
    this.#veilles[1].style.opacity = String(1 - etat.mac)
    const faits = [borner(etat.etape), borner(etat.etape - 1)] as const
    this.#etapes.forEach(({ cache }, i) => cache.setAttribute('stroke-dashoffset', String(1 - faits[i])))
    const rang = etat.etape < 1 ? 0 : 1
    const { trace } = this.#etapes[rang]
    if (!trace.getAttribute('d')) return
    const { x, y } = trace.getPointAtLength(trace.getTotalLength() * faits[rang])
    const place = `translate(${x}px, ${y}px) translate(${-BOUT.x * 100}%, ${-BOUT.y * 100}%)`
    this.#cle.style.transform = `${place} rotate(${etat.tour * QUART_DE_TOUR}deg) scale(${etat.taille})`
    this.#cle.style.visibility = etat.taille > 0 ? 'visible' : 'hidden'
  }
}

/** C. La clé voyage : elle sort de l'iPhone, ouvre l'iPad, puis le Mac. */
export const creerVoyage = (): Partie => new Voyage()
