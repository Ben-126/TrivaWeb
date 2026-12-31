import { VERROU } from '../textes'
import { creerTemoins } from '../app/icones'
import { creer } from '../dom'
import { montrer, ouvrir, Paresseuse, type Couche } from './couche'
import { creerFondAccueil, creerFondApp, creerFondConversation } from './fonds'
import { creerIle, creerRecherche } from './ile'
import type { EtatIphone } from './progression'
import { creerRaccourcis, creerSiri } from './siri'
import { creerSpotlight } from './spotlight'
import { creerBoutons, creerEcoute, creerWidget } from './widget'

const RECUL_HEURE = -31 // points : l'heure laisse la place à l'île élargie

/** L'écran d'accueil du film, éteint dès qu'un écran le couvre entièrement. */
function creerAccueil(): Couche<EtatIphone> {
  const element = creer('div', { classe: 'y-plein' }, creerFondAccueil())
  return {
    element,
    poser({ recherche, raccourcis, ecoute, spotlight, conversation }) {
      montrer(element, Math.max(recherche, raccourcis, ecoute, spotlight, conversation) === 1 ? 0 : 1)
    },
  }
}

function creerConversation(): Couche<EtatIphone> {
  const element = creer('div', { classe: 'y-plein' }, creerFondConversation())
  return { element, poser: ({ conversation }) => ouvrir(element, conversation, `scale(${0.8 + 0.2 * conversation})`) }
}

/** L'heure et les témoins : à côté d'une île élargie, il ne reste que l'heure, décalée, et la batterie. */
function creerBarreDEtat(): Couche<EtatIphone> {
  const heure = creer('b', { texte: VERROU.heure })
  const reseau = creer('div', { classe: 'y-reseau' }, creerTemoins(false))
  const element = creer('div', { classe: 'y-etat' }, heure, reseau, creer('div', { classe: 'y-batterie' }, creerTemoins(false)))
  return {
    element,
    poser({ ileCompacte, ileDeployee }) {
      heure.style.transform = `translateX(${ileCompacte * RECUL_HEURE}px)`
      montrer(reseau, 1 - ileCompacte)
      montrer(element, 1 - ileDeployee)
    },
  }
}

/** Le seul iPhone des moments 1 à 5 : son écran change en défilant. */
export class Telephone implements Couche<EtatIphone> {
  readonly element: HTMLElement
  readonly #couches: readonly Paresseuse<EtatIphone>[]
  readonly #dessus: readonly Couche<EtatIphone>[] = [creerBarreDEtat(), creerIle(), creerBoutons()]

  constructor() {
    const vues = creer('div', { classe: 'y-plein' })
    const [etat, ile, boutons] = this.#dessus
    const points = creer('div', { classe: 'y-points' }, vues, etat.element, ile.element)
    const ecran = creer('div', { classe: 'a-ecran' }, points)
    this.element = creer('div', { classe: 'appareil a-iphone y-iphone' }, creer('div', { classe: 'x-telephone' }, ecran, boutons.element))
    // Dans l'ordre où elles se superposent. Chaque place est réservée, même quand la couche n'existe pas encore.
    const couche = (creerLa: () => Couche<EtatIphone>, utile: (etat: EtatIphone) => boolean): Paresseuse<EtatIphone> => {
      const place = creer('div', { classe: 'y-couche' })
      vues.append(place)
      return new Paresseuse(place, creerLa, utile)
    }
    this.#couches = [
      couche(creerAccueil, (e) => e.recherche < 1 && e.conversation < 1),
      couche(creerWidget, (e) => e.widget > 0),
      couche(creerSiri, (e) => e.siri > 0),
      couche(creerRaccourcis, (e) => e.raccourcis > 0),
      couche(creerSpotlight, (e) => e.spotlight > 0),
      couche(() => creerRecherche(creerFondApp()), (e) => e.recherche > 0),
      couche(() => creerEcoute(creerFondApp()), (e) => e.ecoute > 0),
      couche(creerConversation, (e) => e.conversation > 0),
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
    for (const couche of [...this.#couches, ...this.#dessus]) couche.poser(etat)
  }
}
