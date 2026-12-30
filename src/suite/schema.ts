import { ACCENT } from '../film/surfaces/ecranTrivaHabillage'
import { REPONSE } from '../film/contenu'
import { creerTemoins } from './app/icones'
import { animationsReduites, creer, creerIcone, creerSvg, type Partie } from './dom'
import { melanger, pointDe, tendre, tracer, type Boite, type Fils } from './fils'
import { creerIconeTrait } from './icones'
import { APP, MOTEURS, VERROU, type Moteur } from './textes'
import { creerWeb } from './web'

const TEXTES = MOTEURS.schema
const DUREE = 650 // millisecondes : le fil passe d'un trajet à l'autre
const ETROIT = '(max-width: 819px)' // même seuil que dans moteurs.css
const RAYON_BOUT = '5'
/** Où chaque mot finit : une part du fil, puis un écart en pixels. */
const PLACES_MOTS = { question: { part: 0.62, dx: -6, dy: 10 }, recherche: { part: 1, dx: -14, dy: -36 } } as const
const NOMS = ['question', 'recherche'] as const

const freiner = (t: number): number => 1 - (1 - t) ** 3

interface FilBleu {
  readonly trait: SVGPathElement
  readonly bouts: readonly [SVGCircleElement, SVGCircleElement]
}

function creerFil(nom: string): FilBleu {
  const bout = (): SVGCircleElement => creerSvg('circle', { classe: 'm-bout', attributs: { r: RAYON_BOUT } })
  return { trait: creerSvg('path', { classe: `m-fil m-fil-${nom}`, attributs: { pathLength: '1' } }), bouts: [bout(), bout()] }
}

/** Une porte comme celle du film : derrière, une IA qui n'est pas sur l'appareil. */
function creerPorte(classe: string, texte: string): HTMLElement {
  return creer('div', { classe: `m-porte ${classe}` }, creer('b', { texte }),
    creerSvg('svg', { classe: 'm-serrure', attributs: { viewBox: '0 0 10 18' } },
      creerSvg('path', { attributs: { d: 'M5 0a4.500 4.500 0 0 1 2.300 8.400L9 18H1l1.700-9.600A4.500 4.500 0 0 1 5 0z' } })))
}

/** La grande scène : l'iPhone à gauche, le web à droite, et le trajet de la question entre les deux. */
export class Schema implements Partie {
  readonly element: HTMLElement
  readonly #badge = creer('div', { classe: 'x-moteur' })
  readonly #bulle = creer('p', { classe: 'x-bulle' }, creer('span', { texte: REPONSE.question }))
  readonly #ia = creer('p', { classe: 'x-carte m-ia', texte: TEXTES.ia })
  readonly #porte = creerPorte('m-choisie', TEXTES.ia)
  readonly #porteDuCloud = creerPorte('m-cloud', TEXTES.cloud)
  readonly #web = creerWeb()
  readonly #fils = { question: creerFil('question'), recherche: creerFil('recherche') } as const
  readonly #cloud = creerFil('cloud')
  readonly #mots = {
    question: creer('span', { classe: 'm-mot m-mot-question', texte: TEXTES.question }),
    recherche: creer('span', { classe: 'm-mot', texte: TEXTES.recherche }),
  } as const
  readonly #etroit = matchMedia(ETROIT)
  readonly #taille = new ResizeObserver(() => this.#mesurer())
  readonly #vue = new IntersectionObserver((entrees) => {
    if (!entrees.some(({ isIntersecting }) => isIntersecting)) return
    this.#vue.disconnect()
    this.element.classList.add('m-vue')
  }, { threshold: 0.35 })
  #moteur: Moteur = 'apple'
  #poses: Fils | null = null
  #boucle = 0

  constructor() {
    this.#cloud.trait.removeAttribute('pathLength') // en pointillé, comme un chemin au choix : ses points se comptent en pixels
    const traces = creerSvg('svg', { classe: 'm-traces' }, this.#cloud.trait, this.#cloud.bouts[1],
      ...NOMS.flatMap((nom) => [this.#fils[nom].trait, ...this.#fils[nom].bouts]))
    this.element = creer('div', { classe: 'm-scene', attributs: { role: 'img' } },
      creer('div', { classe: 'm-telephone' }, this.#creerTelephone()),
      this.#web.element, this.#porte, this.#porteDuCloud, traces, this.#mots.question, this.#mots.recherche)
    this.#taille.observe(this.element)
    this.#vue.observe(this.element)
  }

  detruire(): void {
    this.#web.detruire()
    this.#taille.disconnect()
    this.#vue.disconnect()
    cancelAnimationFrame(this.#boucle)
  }

  montrer(moteur: Moteur, trajet: string): void {
    this.#moteur = moteur
    this.element.dataset.moteur = moteur
    this.element.setAttribute('aria-label', trajet)
    const { texte, legende } = MOTEURS.badges[moteur]
    this.#badge.replaceChildren(
      creer('p', { classe: 'x-badge' }, moteur === 'cle' ? creerIconeTrait('cle') : creerIcone('cadenas', ACCENT), creer('span', { texte })),
      creer('p', { classe: 'x-legende', texte: legende }),
      creer('span', { classe: 'x-pilule x-moteur-bouton' }, creer('span', { texte: APP.changer })))
    this.#aller()
  }

  /** L'écran de l'app au moment où la question part, avec les mêmes formes que l'iPhone de la partie A. */
  #creerTelephone(): HTMLElement {
    const haut = creer('div', { classe: 'x-haut' }, creer('b', { classe: 'x-heure', texte: VERROU.heure }), creer('i', { classe: 'x-ilot' }),
      creerTemoins(false), creer('b', { classe: 'x-titre', texte: APP.onglets[0].nom }), creer('span', { classe: 'x-compose' }, creerIcone('compose', '#fff')))
    return creer('div', { classe: 'x-telephone' },
      creer('div', { classe: 'x-ecran' }, haut, creer('div', { classe: 'm-conversation' }, this.#badge, this.#bulle, this.#ia)))
  }

  #tendre(): Fils | null {
    const scene = this.element.getBoundingClientRect()
    if (scene.width === 0) return null
    const boite = (element: Element): Boite => {
      const r = element.getBoundingClientRect()
      return { gauche: r.left - scene.left, haut: r.top - scene.top, droite: r.right - scene.left, bas: r.bottom - scene.top }
    }
    return tendre(this.#moteur, { bulle: boite(this.#bulle), ia: boite(this.#ia), web: boite(this.#web.element), porte: boite(this.#moteur === 'cle' ? this.#porte : this.#porteDuCloud) })
  }

  #mesurer(): void {
    cancelAnimationFrame(this.#boucle)
    const fils = this.#tendre()
    if (!fils) return
    this.#poser(fils)
    this.#placerMots(fils)
  }

  /** Le fil quitte sa place pour la nouvelle, d'où qu'il soit : on peut changer d'avis en route. */
  #aller(): void {
    cancelAnimationFrame(this.#boucle)
    const depart = this.#poses
    const but = this.#tendre()
    if (!but) return
    this.#placerMots(but)
    if (!depart || animationsReduites()) {
      this.#poser(but)
      return
    }
    const debut = performance.now()
    const image = (heure: number): void => {
      const part = Math.min(1, Math.max(0, heure - debut) / DUREE)
      const t = freiner(part)
      this.#poser({ ...but, question: melanger(depart.question, but.question, t), recherche: melanger(depart.recherche, but.recherche, t) })
      if (part < 1) this.#boucle = requestAnimationFrame(image)
    }
    this.#boucle = requestAnimationFrame(image)
  }

  #poser(fils: Fils): void {
    this.#poses = fils
    for (const [{ trait, bouts }, fil] of [[this.#cloud, fils.cloud], ...NOMS.map((nom) => [this.#fils[nom], fils[nom]] as const)] as const) {
      trait.setAttribute('d', tracer(fil))
      bouts.forEach((bout, t) => {
        const { x, y } = pointDe(fil, t)
        bout.setAttribute('cx', String(x))
        bout.setAttribute('cy', String(y))
      })
    }
  }

  /** Grand écran : contre le fil, là où il est libre. Écran étroit : le CSS les range près de ce qu'ils nomment. */
  #placerMots(fils: Fils): void {
    for (const nom of NOMS) {
      const { style } = this.#mots[nom]
      if (this.#etroit.matches) {
        style.translate = ''
        continue
      }
      const { part, dx, dy } = PLACES_MOTS[nom]
      const { x, y } = pointDe(fils[nom], part)
      style.translate = `${x + dx}px ${y + dy}px`
    }
  }
}
