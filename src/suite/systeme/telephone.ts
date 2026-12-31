import { VERROU } from '../textes'
import { creerTemoins } from '../app/icones'
import { TAILLE_ECRAN } from '../../film/surfaces/ecranTriva'
import { creer } from '../dom'
import { borner, creerDoigt, entreDeux, montrer, Paresseuse, type Couche } from './couche'
import { creerFondAccueil, creerFondApp, creerFondConversation, creerFondFlou } from './fonds'
import { creerIle, creerRecherche } from './ile'
import type { EtatIphone } from './progression'
import { creerRaccourcis, creerSiri } from './siri'
import { creerSpotlight } from './spotlight'
import { creerVerrou } from './verrou'
import { creerBoutons, creerEcoute, creerWidget, grossissement } from './widget'

const RECUL_HEURE = -31 // points : l'heure laisse la place à l'île élargie

/** Une app s'ouvre en grandissant, opaque, depuis un point de l'écran d'accueil. */
const ICONE = 0.159 // une icône de 64 points sur 402
const ORIGINES = { triva: '154.8px 220.3px', milieu: '50% 50%' } as const

/** La ligne de Spotlight, d'où sort la conversation : place de .y-trouve > div (spotlight.css), en points. */
const LIGNE = { x: 16, haut: 106, bas: 874 - 106 - 76, rayon: 24 } as const
const CONTENU = { debut: 0.3, duree: 0.35 } as const // la conversation s'écrit quand la ligne est déjà grande

/** L'écran d'accueil du film, éteint dès qu'un écran le couvre entièrement. Sous ses icônes, le fond d'écran seul. */
function creerAccueil(): Couche<EtatIphone> {
  const icones = creerFondAccueil()
  const element = creer('div', { classe: 'y-plein' }, creerFondFlou(TAILLE_ECRAN), icones)
  return {
    element,
    poser({ recherche, verrou, raccourcis, ecoute, spotlight, conversation, icones: visibles }) {
      montrer(element, Math.max(recherche, verrou, raccourcis, ecoute, spotlight, conversation) === 1 ? 0 : 1)
      montrer(icones, visibles)
    },
  }
}

/** La ligne touchée grandit et devient la conversation, comme un résultat de Spotlight qui ouvre son app. */
function creerConversation(): Couche<EtatIphone> {
  const image = creerFondConversation()
  const doigt = creerDoigt('y-sur-la-ligne')
  const app = creer('div', { classe: 'y-plein y-conversation' }, image)
  const element = creer('div', { classe: 'y-plein' }, app, doigt.element)
  return {
    element,
    poser({ conversation, doigt: appuie }) {
      const reste = 1 - conversation
      montrer(app, conversation > 0 ? 1 : 0)
      app.style.clipPath = conversation === 1 ? '' : `inset(${LIGNE.haut * reste}px ${LIGNE.x * reste}px ${LIGNE.bas * reste}px round ${entreDeux(LIGNE.rayon, 62, conversation)}px)`
      montrer(image, borner((conversation - CONTENU.debut) / CONTENU.duree))
      doigt.poser(appuie)
    },
  }
}

/** L'heure et les témoins : à côté d'une île élargie, il ne reste que l'heure, décalée, et la batterie. */
function creerBarreDEtat(): Couche<EtatIphone> {
  const heure = creer('b', { texte: VERROU.heure })
  const reseau = creer('div', { classe: 'y-reseau' }, creerTemoins(false))
  const element = creer('div', { classe: 'y-etat' }, heure, reseau, creer('div', { classe: 'y-batterie' }, creerTemoins(false)))
  return {
    element,
    poser({ ileCompacte, ileDeployee, verrou }) {
      montrer(heure, 1 - verrou, `translateX(${ileCompacte * RECUL_HEURE}px)`) // verrouillé, l'heure est déjà en grand
      montrer(reseau, 1 - ileCompacte)
      montrer(element, 1 - ileDeployee)
    },
  }
}

/** Le seul iPhone des moments 1 à 5 : son écran change en défilant. */
export class Telephone implements Couche<EtatIphone> {
  readonly element: HTMLElement
  readonly #corps: HTMLElement
  readonly #couches: readonly Paresseuse<EtatIphone>[]
  readonly #dessus: readonly Couche<EtatIphone>[] = [creerBarreDEtat(), creerIle(), creerBoutons()]

  constructor() {
    const vues = creer('div', { classe: 'y-plein' })
    const [etat, ile, boutons] = this.#dessus
    const points = creer('div', { classe: 'y-points' }, vues, etat.element, ile.element)
    const ecran = creer('div', { classe: 'a-ecran' }, points)
    // Agrandir .x-telephone lui-même ferait passer ses boutons devant la tranche.
    this.#corps = creer('div', { classe: 'y-de-pres' }, creer('div', { classe: 'x-telephone' }, ecran, boutons.element))
    this.element = creer('div', { classe: 'appareil a-iphone y-iphone' }, this.#corps)
    // Dans l'ordre où elles se superposent. Chaque place est réservée, même quand la couche n'existe pas encore.
    const reserver = (): HTMLElement => {
      const place = creer('div', { classe: 'y-couche' })
      vues.append(place)
      return place
    }
    const couche = (creerLa: () => Couche<EtatIphone>, utile: (etat: EtatIphone) => boolean): Paresseuse<EtatIphone> =>
      new Paresseuse(reserver(), creerLa, utile)
    const app = (creerLa: () => Couche<EtatIphone>, cle: 'raccourcis' | 'ecoute', origine: string): Paresseuse<EtatIphone> => {
      const place = reserver()
      place.classList.add('y-app-ouverte')
      place.style.transformOrigin = origine
      return new Paresseuse(place, () => {
        const { element, poser } = creerLa()
        return {
          element,
          poser(etat) {
            const part = etat[cle]
            poser({ ...etat, [cle]: part > 0 ? 1 : 0 })
            place.style.transform = `scale(${entreDeux(ICONE, 1, part)})`
          },
        }
      }, (etat) => etat[cle] > 0)
    }
    this.#couches = [
      couche(creerAccueil, (e) => e.recherche < 1 && e.conversation < 1),
      couche(creerVerrou, (e) => e.verrou > 0),
      couche(creerWidget, (e) => e.widget > 0),
      couche(creerSiri, (e) => e.siri > 0),
      app(creerRaccourcis, 'raccourcis', ORIGINES.milieu),
      couche(creerSpotlight, (e) => e.spotlight > 0),
      couche(() => creerRecherche(creerFondApp()), (e) => e.recherche > 0),
      app(() => creerEcoute(creerFondApp()), 'ecoute', ORIGINES.triva),
      couche(creerConversation, (e) => e.conversation > 0 || e.doigt > 0),
    ]
  }

  /** Crée tous les écrans d'avance, un par image, pour ne jamais accrocher le défilement. */
  *preparer(): Generator<void> {
    for (const couche of this.#couches) {
      couche.preparer()
      yield
    }
  }

  poser(etat: EtatIphone): void {
    this.#corps.style.transform = etat.approche > 0 ? `scale(${grossissement(etat)})` : ''
    for (const couche of [...this.#couches, ...this.#dessus]) couche.poser(etat)
  }
}
