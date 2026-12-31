import './systeme.css'
import './telephone.css'
import './ile.css'
import './verrou.css'
import './clavier.css'
import './siri.css'
import './widget.css'
import './spotlight.css'
import './handoff.css'
import './menus.css'
import { animationsReduites, creer, type Partie } from '../dom'
import { ecouterDefilement, raccourcir } from '../remontee'
import { poseDe, type Appareil, type Endroit, type Places } from './camera'
import { creerTablette } from './handoff'
import { Ordinateur } from './ordinateur'
import { Lecteur, momentDefile, PISTE } from './lecteur'
import { debutDe, DUREES, etatPartout, IMAGE_FIXE, MOMENTS, parMoment, type EtatScene, type Moment } from './progression'
import { Revoir } from './revoir'
import { Telephone } from './telephone'
import { PARTOUT, type TexteMoment } from './textes'

const ETROIT = '(max-width: 819px)' // même seuil que dans systeme.css : un appareil à la fois
const HAUTEUR_MIN = 500 // pixels ; en dessous (téléphone couché), les images fixes : rien ne tiendrait à l'écran
const COLLEE = 1 // pixel : la scène touche le haut de l'écran, aux arrondis près
const PAS_MAXIMAL = 0.25 // secondes : après un onglet caché, le temps reprend là où il était
const PRESQUE = 0.01 // écrans
const PRESQUE_PARTIE = 0.5 // part de la scène encore à l'écran : en dessous, on ne la regarde plus
const HORS_CHAMP = 1 // largeurs d'écran : au-delà, un appareil n'est plus dessiné
const AIR = 8 // pixels, au moins, entre les appareils et les mots

interface Montage {
  detruire(): void
  defiler?(remonte: number): void
}

/** Ce qui reste vrai quand on tourne l'appareil et que la partie se remonte. */
interface Memoire {
  readonly lecteur: Lecteur
  /** Le plus loin qu'on ait défilé dans la piste, en écrans, et ce qui en a quitté la page. */
  atteint: number
  retire: number
  /** La partie est finie : il ne reste qu'un écran, et les mots. */
  repliee: boolean
}

function creerTextes(): Readonly<Record<Moment, HTMLElement>> {
  return parMoment((moment) => {
    const { phrase, precision, description }: TexteMoment = PARTOUT.moments[moment]
    const texte = creer('div', { classe: `y-moment y-pour-${moment}` }, creer('h3', { texte: phrase }))
    if (precision) texte.append(creer('p', { classe: 's-petit', texte: precision }))
    texte.append(creer('p', { classe: 'pour-lecteurs', texte: description }))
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

/** reduit : l'échelle de la scène, à défaire pour mesurer en points de mise en page. */
function endroit(element: Element, reduit: number): Endroit {
  const { left, top, width, height } = element.getBoundingClientRect()
  return { x: (left + width / 2) / reduit, y: (top + height / 2) / reduit, l: width / reduit }
}

/** Le bas d'un appareil au repos, dans la scène, sans ses transformations. */
function basDe(loge: HTMLElement, appareil: Element | null): number {
  return appareil instanceof HTMLElement ? loge.offsetTop + appareil.offsetTop + appareil.offsetHeight : 0
}

interface Appareils {
  readonly iphone: Telephone
  readonly ipad: ReturnType<typeof creerTablette>
  readonly mac: Ordinateur
}

/** La version animée : une scène collée à l'écran. Le défilement choisit le moment, le lecteur le joue. */
class Scene implements Montage {
  readonly #piste: HTMLElement
  readonly #titre: HTMLElement
  readonly #textes: Readonly<Record<Moment, HTMLElement>>
  readonly #phrases: HTMLElement
  readonly #collant: HTMLElement
  readonly #scene: HTMLElement
  readonly #memoire: Memoire
  #revoir: Revoir | undefined
  readonly #loges = { iphone: creerLoge('y-loge-iphone'), ipad: creerLoge('y-loge-ipad'), mac: creerLoge('y-loge-mac') }
  /** Les places côte à côte : vides, elles ne servent qu'à mesurer. */
  readonly #cases = { iphone: creer('i'), ipad: creer('i'), mac: creer('i') }
  readonly #etroit = matchMedia(ETROIT)
  readonly #taille = new ResizeObserver(() => this.#mesurer())
  readonly #vue = new IntersectionObserver((entrees) => this.#voir(entrees.at(-1)?.isIntersecting ?? false))
  readonly #oublier: () => void
  #appareils: Appareils | undefined
  #places: Places | undefined
  #visible = false
  #hauteur = 0
  #image = 0
  #heure = 0
  #preparation = 0

  constructor(piste: HTMLElement, titre: HTMLElement, textes: Readonly<Record<Moment, HTMLElement>>, memoire: Memoire) {
    this.#memoire = memoire
    this.#piste = piste
    this.#titre = titre
    this.#textes = textes
    this.#phrases = creer('div', { classe: 'y-phrases' }, ...MOMENTS.map((moment) => textes[moment]))
    this.#scene = creer('div', { classe: 'y-scene', attributs: { 'aria-hidden': 'true' } },
      creer('div', { classe: 'y-rang' }, ...Object.values(this.#cases)), ...Object.values(this.#loges))
    this.#collant = creer('div', { classe: 'y-collant' }, this.#phrases, this.#scene)
    this.#allonger()
    piste.append(this.#collant)
    this.#poser()
    if (memoire.repliee) this.#replier()
    this.#vue.observe(piste)
    this.#oublier = aLApproche(piste, () => this.#monter())
  }

  detruire(): void {
    this.#oublier()
    this.#taille.disconnect()
    this.#vue.disconnect()
    cancelAnimationFrame(this.#image)
    cancelAnimationFrame(this.#preparation)
    delete this.#piste.dataset.lecture
    this.#piste.classList.remove('y-revoir')
    this.#piste.style.removeProperty('--y-ecrans')
  }

  /** remonte : de combien de pixels la page vient de remonter, ou 0. */
  defiler(remonte: number): void {
    if (this.#piste.offsetHeight === 0) return
    this.#effacerPhrases()
    if (this.#memoire.repliee) return
    const { lecteur } = this.#memoire
    const { top, bottom } = this.#piste.getBoundingClientRect()
    const hauteur = this.#collant.clientHeight
    const tourne = this.#hauteur !== 0 && hauteur !== this.#hauteur // ce défilement-là n'est pas celui du visiteur
    this.#hauteur = hauteur
    if (top <= COLLEE) {
      const defile = Math.min(PISTE, this.#memoire.retire + Math.max(0, -top) / Math.max(1, hauteur))
      this.#memoire.atteint = Math.max(this.#memoire.atteint, defile)
      lecteur.suivre(momentDefile(defile))
    }
    if (bottom <= 0 && !lecteur.fini) {
      lecteur.finir()
      this.#poser()
    } else if (bottom < hauteur * PRESQUE_PARTIE) lecteur.achever() // au retour, rien ne bougera plus
    if (remonte > 0 && !tourne) this.#retirer(remonte)
    this.#relancer()
  }

  /** En remontant, rien ne recule : ce qui a déjà défilé quitte la page, sans que l'image saute. */
  #retirer(remonte: number): void {
    const { lecteur, atteint, retire } = this.#memoire
    if (lecteur.fini || atteint >= PISTE - PRESQUE) {
      lecteur.achever()
      raccourcir(this.#piste, () => this.#replier(), 0, remonte)
    } else if (atteint > retire) {
      this.#memoire.retire = atteint
      raccourcir(this.#piste, () => this.#allonger(), 0, remonte)
    }
  }

  #allonger(): void {
    this.#piste.style.setProperty('--y-ecrans', String(PISTE - this.#memoire.retire + 1))
  }

  /** La partie est finie : un seul écran, et les mots. */
  #replier(): void {
    const { lecteur } = this.#memoire
    this.#memoire.repliee = true
    this.#piste.style.setProperty('--y-ecrans', '1')
    this.#piste.classList.add('y-revoir')
    this.#revoir = new Revoir(lecteur.choisi ?? 'mac', (moment) => {
      lecteur.jouer(moment)
      this.#relancer()
    })
    this.#collant.append(this.#revoir.element, this.#revoir.annonce)
    if (this.#appareils) this.#reduire()
  }

  /** Un seul grand titre à la fois : les phrases se taisent tant que celui de la partie se lit en entier. */
  #effacerPhrases(): void {
    this.#phrases.classList.toggle('y-tues', this.#titre.getBoundingClientRect().top >= 0)
  }

  /** Les appareils au repos tiennent au-dessus des mots. */
  #reduire(): void {
    if (!this.#revoir) return
    const rang = this.#cases.iphone.parentElement as HTMLElement
    const bas = Math.max(
      ...Object.values(this.#loges).map((loge) => basDe(loge, loge.firstElementChild)),
      ...Object.values(this.#cases).map((place) => basDe(rang, place)),
    )
    const limite = this.#revoir.element.offsetTop - AIR - this.#scene.offsetTop
    this.#scene.style.setProperty('--y-reduit', String(Math.min(1, limite / Math.max(1, bas))))
  }

  #monter(): void {
    const reste = this.#construire()
    const suite = (): void => {
      if (reste.next().done) return
      this.#preparation = requestAnimationFrame(suite)
    }
    suite()
  }

  /** Une étape par image : aucune ne retient le défilement. */
  *#construire(): Generator<void> {
    const iphone = new Telephone()
    yield
    const ipad = creerTablette()
    yield
    const mac = new Ordinateur()
    yield
    this.#loges.iphone.append(iphone.element)
    this.#loges.ipad.append(ipad.element)
    this.#loges.mac.append(mac.element)
    this.#appareils = { iphone, ipad, mac }
    this.#taille.observe(this.#collant)
    this.#poser()
    this.defiler(0) // la page a pu s'ouvrir au milieu de la partie
    this.#relancer()
    yield
    for (const _ of iphone.preparer()) {
      this.#poser()
      yield
    }
  }

  #mesurer(): void {
    const { iphone, ipad, mac } = this.#loges
    const reduit = Number.parseFloat(getComputedStyle(this.#scene).scale) || 1
    const [rangIphone, rangIpad, rangMac] = [this.#cases.iphone, this.#cases.ipad, this.#cases.mac].map((e) => endroit(e, reduit))
    const rangee = { iphone: rangIphone, ipad: rangIpad, mac: rangMac }
    this.#places = {
      grandes: { iphone: endroit(iphone, reduit), ipad: endroit(ipad, reduit), mac: endroit(mac, reduit) },
      rangee,
      empilee: rangee.mac.y - rangee.ipad.y > rangee.ipad.l / 2,
      largeurEcran: this.#collant.clientWidth,
    }
    this.#appareils?.mac.mesurer()
    this.#reduire()
    this.#effacerPhrases()
    this.#poser()
  }

  /** Hors de l'écran, le temps s'arrête ; au retour, il reprend. */
  #voir(visible: boolean): void {
    this.#visible = visible
    if (visible) this.#relancer()
    else this.#arreter()
  }

  #arreter(): void {
    cancelAnimationFrame(this.#image)
    this.#image = 0
  }

  #relancer(): void {
    if (this.#image !== 0 || !this.#visible || !this.#appareils || !this.#memoire.lecteur.enCours) return
    this.#piste.dataset.lecture = 'oui'
    this.#heure = performance.now()
    this.#image = requestAnimationFrame(this.#avancer)
  }

  /** Une image du lecteur, puis la suivante ; au repos, rien ne tourne. */
  readonly #avancer = (heure: number): void => {
    const { lecteur, retire, repliee } = this.#memoire
    lecteur.avancer(Math.min(PAS_MAXIMAL, Math.max(0, heure - this.#heure) / 1000))
    this.#heure = heure
    this.#poser()
    this.#image = lecteur.enCours ? requestAnimationFrame(this.#avancer) : 0
    if (lecteur.enCours) return
    delete this.#piste.dataset.lecture
    // Le visiteur était déjà remonté : la scène n'est plus collée, les mots peuvent venir sans rien déplacer.
    if (lecteur.fini && !repliee && retire > 0 && this.#piste.getBoundingClientRect().top >= 0) this.#replier()
  }

  #poser(): void {
    const { ecrans, opacite } = this.#memoire.lecteur
    const etat = etatPartout(ecrans, this.#etroit.matches)
    this.#piste.dataset.moment = etat.moment
    this.#scene.style.opacity = String(opacite)
    for (const moment of MOMENTS) this.#textes[moment].style.opacity = String(etat.phrases[moment] * opacite)
    for (const moment of MOMENTS) {
      const precision = this.#textes[moment].querySelector<HTMLElement>('.s-petit')
      if (precision) precision.style.opacity = String(etat.precisions[moment] ?? 1)
    }
    if (!this.#appareils) return
    const { iphone, ipad, mac } = this.#appareils
    this.#placer(etat.scene, this.#appareils)
    iphone.poser(etat.iphone)
    ipad.poser(etat.ipad)
    mac.poser(etat.mac)
  }

  /** Ce sont les appareils qui bougent, pas leurs loges : on peut donc toujours les mesurer. */
  #placer(scene: EtatScene, appareils: Appareils): void {
    if (!this.#places) return
    for (const nom of Object.keys(appareils) as Appareil[]) {
      const { style } = appareils[nom].element
      const { x, y, echelle } = poseDe(nom, scene, this.#places)
      style.transform = `translate(${x}px, ${y}px) scale(${echelle})`
      style.visibility = Math.abs(scene[nom].glisse) < HORS_CHAMP ? '' : 'hidden'
    }
  }
}

/** innerHeight plutôt que matchMedia : pendant « resize », Safari n'a pas encore mis à jour ses requêtes média. */
const doitEtreCalme = (): boolean => animationsReduites() || innerHeight < HAUTEUR_MIN

/** « Partout chez elle. » : Triva dans l'iPhone, l'iPad et le Mac, en six moments. */
export function creerSysteme(): Partie {
  const piste = creer('div', { classe: 'y-piste' })
  const titre = creer('h2', { texte: PARTOUT.titre, attributs: { id: 'titre-systeme' } })
  const element = creer('section', { classe: 's-partie s-systeme', attributs: { 'aria-labelledby': 'titre-systeme' } },
    creer('div', { classe: 'y-ouverture' }, titre,
      creer('p', { classe: 's-petit', texte: PARTOUT.sousTitre })), piste)
  let montage: Montage | undefined
  let calme = false
  const memoire: Memoire = { lecteur: new Lecteur(), atteint: 0, retire: 0, repliee: false }
  const oublier = ecouterDefilement((remonte) => montage?.defiler?.(remonte))
  const monter = (): void => {
    montage?.detruire()
    piste.replaceChildren()
    calme = doitEtreCalme()
    element.classList.toggle('y-calme', calme)
    montage = calme ? monterCalme(piste, creerTextes()) : new Scene(piste, titre, creerTextes(), memoire)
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
      oublier()
      montage?.detruire()
    },
  }
}
