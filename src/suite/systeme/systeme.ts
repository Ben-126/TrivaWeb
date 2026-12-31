import './systeme.css'
import './telephone.css'
import './ile.css'
import './siri.css'
import './widget.css'
import './spotlight.css'
import './handoff.css'
import './menus.css'
import { animationsReduites, creer, type Partie } from '../dom'
import { creerTablette } from './handoff'
import { Ordinateur } from './ordinateur'
import { debutDe, DUREES, etatPartout, IMAGE_FIXE, MOMENTS, parMoment, TOTAL, type EtatScene, type Moment } from './progression'
import { Telephone } from './telephone'
import { PARTOUT, type TexteMoment } from './textes'

const ETROIT = '(max-width: 819px)' // même seuil que dans systeme.css : un appareil à la fois
const HAUTEUR_MIN = 500 // pixels ; en dessous (téléphone couché), les images fixes : rien ne tiendrait à l'écran
const LISSAGE = 0.12 // secondes
const PRESQUE = 0.0004 // écrans
const ARRIVEE = 36 // pixels : l'iPad et le Mac montent à leur place

interface Montage {
  detruire(): void
}

function creerTextes(): Readonly<Record<Moment, HTMLElement>> {
  return parMoment((moment) => {
    const { phrase, precision }: TexteMoment = PARTOUT.moments[moment]
    const texte = creer('div', { classe: `y-moment y-pour-${moment}` }, creer('h3', { texte: phrase }))
    if (precision) texte.append(creer('p', { classe: 's-petit', texte: precision }))
    return texte
  })
}

/** Prévient une fois, quand la partie approche : rien n'est créé avant. */
function aLApproche(element: HTMLElement, action: () => void): () => void {
  const approche = new IntersectionObserver((entrees) => {
    if (!entrees.some(({ isIntersecting }) => isIntersecting)) return
    approche.disconnect()
    action()
  }, { rootMargin: '120% 0px' })
  approche.observe(element)
  return () => approche.disconnect()
}

const creerLoge = (classe: string): HTMLElement => creer('div', { classe: `y-loge ${classe}` })

/** Version calme : six images fixes, chacune avec sa phrase. */
function monterCalme(piste: HTMLElement, textes: Readonly<Record<Moment, HTMLElement>>): Montage {
  const arrets = MOMENTS.map((moment) => {
    const etat = etatPartout(debutDe(moment) + DUREES[moment] * IMAGE_FIXE[moment], false)
    const image = creer('div', { classe: 'y-image', attributs: { 'aria-hidden': 'true' } })
    const loges = moment === 'handoff' ? ['y-loge-iphone', 'y-loge-ipad', 'y-loge-mac'] : [moment === 'mac' ? 'y-loge-mac' : 'y-loge-iphone']
    image.append(...loges.map(creerLoge))
    piste.append(creer('div', { classe: `y-figure y-figure-${moment}` }, textes[moment], image))
    return aLApproche(image, () => {
      for (const loge of image.children) {
        if (loge.matches('.y-loge-ipad')) {
          const tablette = creerTablette()
          loge.append(tablette.element)
          tablette.poser(etat.ipad)
        } else if (loge.matches('.y-loge-mac')) {
          const mac = new Ordinateur()
          loge.append(mac.element)
          mac.poser({ ...etat.mac, pointeurVisible: 0 })
        } else {
          const telephone = new Telephone()
          loge.append(telephone.element)
          telephone.poser(etat.iphone)
        }
      }
    })
  })
  return { detruire: () => { for (const arreter of arrets) arreter() } }
}

interface Trajet {
  readonly x: number
  readonly y: number
  readonly echelle: number
}
const SUR_PLACE: Trajet = { x: 0, y: 0, echelle: 1 }

/** De la grande place d'un appareil à sa place dans la rangée. */
function trajet(grande: HTMLElement, petite: HTMLElement): Trajet {
  const [g, p] = [grande.getBoundingClientRect(), petite.getBoundingClientRect()]
  if (g.width === 0) return SUR_PLACE
  return { x: p.left + p.width / 2 - g.left - g.width / 2, y: p.top + p.height / 2 - g.top - g.height / 2, echelle: p.width / g.width }
}

function deplacer({ style }: HTMLElement, { x, y, echelle }: Trajet, rang: number, present: number): void {
  const monte = (1 - present) * ARRIVEE
  style.transform = `translate(${x * rang}px, ${y * rang + monte}px) scale(${1 + (echelle - 1) * rang})`
  style.opacity = String(present)
  style.visibility = present > 0 ? '' : 'hidden'
}

interface Appareils {
  readonly iphone: Telephone
  readonly ipad: ReturnType<typeof creerTablette>
  readonly mac: Ordinateur
}

/** La version animée : une scène collée à l'écran, réglée par le défilement. */
class Scene implements Montage {
  readonly #piste: HTMLElement
  readonly #textes: Readonly<Record<Moment, HTMLElement>>
  readonly #collant: HTMLElement
  readonly #loges = { iphone: creerLoge('y-loge-iphone'), mac: creerLoge('y-loge-mac') }
  readonly #cases = [creer('i'), creerLoge('y-loge-ipad'), creer('i')] as const
  readonly #etroit = matchMedia(ETROIT)
  readonly #taille = new ResizeObserver(() => this.#mesurer())
  readonly #oublier: () => void
  #appareils: Appareils | undefined
  #trajets = { iphone: SUR_PLACE, mac: SUR_PLACE }
  #ecrans = 0
  #image = 0
  #heure = 0
  #preparation = 0

  constructor(piste: HTMLElement, textes: Readonly<Record<Moment, HTMLElement>>) {
    this.#piste = piste
    this.#textes = textes
    const scene = creer('div', { classe: 'y-scene', attributs: { 'aria-hidden': 'true' } },
      this.#loges.iphone, creer('div', { classe: 'y-rang' }, ...this.#cases), this.#loges.mac)
    this.#collant = creer('div', { classe: 'y-collant' }, ...MOMENTS.map((moment) => textes[moment]), scene)
    piste.style.setProperty('--y-ecrans', String(TOTAL + 1))
    piste.append(this.#collant)
    this.#poser(0)
    this.#oublier = aLApproche(piste, () => this.#monter())
  }

  detruire(): void {
    this.#oublier()
    this.#taille.disconnect()
    removeEventListener('scroll', this.#suivre)
    cancelAnimationFrame(this.#image)
    cancelAnimationFrame(this.#preparation)
    this.#piste.style.removeProperty('--y-ecrans')
  }

  #monter(): void {
    const appareils = { iphone: new Telephone(), ipad: creerTablette(), mac: new Ordinateur() }
    this.#appareils = appareils
    this.#loges.iphone.append(appareils.iphone.element)
    this.#cases[1].append(appareils.ipad.element)
    this.#loges.mac.append(appareils.mac.element)
    this.#taille.observe(this.#collant)
    addEventListener('scroll', this.#suivre, { passive: true })
    this.#poser(this.#defilement())
    const reste = appareils.iphone.preparer()
    const suite = (): void => {
      if (reste.next().done) return
      this.#poser(this.#ecrans)
      this.#preparation = requestAnimationFrame(suite)
    }
    this.#preparation = requestAnimationFrame(suite)
  }

  #mesurer(): void {
    this.#trajets = { iphone: trajet(this.#loges.iphone, this.#cases[0]), mac: trajet(this.#loges.mac, this.#cases[2]) }
    this.#appareils?.mac.mesurer()
    this.#poser(this.#defilement())
  }

  #defilement(): number {
    const { top } = this.#piste.getBoundingClientRect()
    return Math.min(TOTAL, Math.max(0, -top / Math.max(1, this.#collant.clientHeight)))
  }

  readonly #suivre = (): void => {
    if (this.#image !== 0 || this.#defilement() === this.#ecrans) return
    this.#heure = performance.now()
    this.#image = requestAnimationFrame(this.#avancer)
  }

  /** Rejoint le défilement en douceur, puis s'arrête : au repos, rien ne tourne. */
  readonly #avancer = (heure: number): void => {
    const ecart = this.#defilement() - this.#ecrans
    const secondes = Math.max(0, heure - this.#heure) / 1000
    this.#heure = heure
    const fini = Math.abs(ecart) < PRESQUE
    this.#poser(this.#ecrans + (fini ? ecart : ecart * (1 - Math.exp(-secondes / LISSAGE))))
    this.#image = fini ? 0 : requestAnimationFrame(this.#avancer)
  }

  #poser(ecrans: number): void {
    this.#ecrans = ecrans
    const etat = etatPartout(ecrans, this.#etroit.matches)
    this.#piste.dataset.moment = etat.moment
    for (const moment of MOMENTS) this.#textes[moment].style.opacity = String(etat.phrases[moment])
    if (!this.#appareils) return
    const { iphone, ipad, mac } = this.#appareils
    this.#placer(etat.scene, this.#appareils)
    iphone.poser(etat.iphone)
    ipad.poser(etat.ipad)
    mac.poser(etat.mac)
  }

  /** Ce sont les appareils qui bougent, pas leurs loges : on peut donc toujours les mesurer. */
  #placer({ iphone, ipad, mac }: EtatScene, appareils: Appareils): void {
    deplacer(appareils.iphone.element, this.#trajets.iphone, iphone.rang, iphone.present)
    deplacer(appareils.ipad.element, SUR_PLACE, 0, ipad.present)
    deplacer(appareils.mac.element, this.#trajets.mac, mac.rang, mac.present)
  }
}

/** innerHeight plutôt que matchMedia : pendant « resize », Safari n'a pas encore mis à jour ses requêtes média. */
const doitEtreCalme = (): boolean => animationsReduites() || innerHeight < HAUTEUR_MIN

/** « Partout chez elle. » : Triva dans l'iPhone, l'iPad et le Mac, en six moments. */
export function creerSysteme(): Partie {
  const piste = creer('div', { classe: 'y-piste' })
  const element = creer('section', { classe: 's-partie s-systeme', attributs: { 'aria-labelledby': 'titre-systeme' } },
    creer('div', { classe: 'y-ouverture' }, creer('h2', { texte: PARTOUT.titre, attributs: { id: 'titre-systeme' } }),
      creer('p', { classe: 's-petit', texte: PARTOUT.sousTitre })), piste)
  let montage: Montage | undefined
  let calme = false
  const monter = (): void => {
    montage?.detruire()
    piste.replaceChildren()
    calme = doitEtreCalme()
    element.classList.toggle('y-calme', calme)
    montage = calme ? monterCalme(piste, creerTextes()) : new Scene(piste, creerTextes())
  }
  monter()
  const tourner = (): void => {
    if (doitEtreCalme() !== calme) monter()
  }
  // Avant place.ts, qui retrouve l'endroit lu sur le même événement : la page doit déjà avoir sa nouvelle longueur.
  addEventListener('resize', tourner, { capture: true })
  return {
    element,
    detruire(): void {
      removeEventListener('resize', tourner, { capture: true })
      montage?.detruire()
    },
  }
}
