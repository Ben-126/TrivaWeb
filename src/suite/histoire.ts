import { animationsReduites, creer, type Partie } from './dom'
import { creerFenetre } from './ecrans'
import { creerMac } from './appareils'
import { APP, HISTOIRE } from './textes'

const ATTENTE = 500 // millisecondes avant la première lettre
const PAR_LETTRE = 55
const ENVOI = 450 // la question est tapée, elle part
const PAR_PARAGRAPHE = 420
/** La zone observée monte sans fin : un saut qui passe par-dessus la saisie prévient aussi. */
const TOUT_AU_DESSUS = '10000000px'
/** Écrans où le Mac dépasse la hauteur visible, téléphone couché compris. */
const ETROIT = '(max-width: 819px), (max-height: 699px)'

/** Où la question se tape : dans la barre de saisie, ou dans la bulle quand la barre est trop bas pour être vue. */
interface Saisie {
  readonly element: HTMLElement
  /** Marge de l'écran avant de commencer. */
  readonly marge: string
  ecrire(texte: string): void
  finir(): void
}

function saisieDansLeChamp(element: HTMLElement): Saisie {
  return {
    element,
    marge: `${TOUT_AU_DESSUS} 0px -8% 0px`,
    ecrire: (texte) => { element.textContent = texte },
    finir: () => { element.textContent = APP.invite },
  }
}

function saisieDansLaBulle(element: HTMLElement): Saisie {
  return {
    element,
    marge: `${TOUT_AU_DESSUS} 0px -40% 0px`,
    ecrire: (texte) => { element.dataset.tape = texte },
    finir: () => { delete element.dataset.tape },
  }
}

/** Le texte est toujours dans la page : l'animation ne change que ce qu'on en voit. */
class Frappe {
  readonly #fenetre: HTMLElement
  readonly #saisie: Saisie
  readonly #lignes: readonly HTMLElement[]
  readonly #vue: IntersectionObserver
  /** La question passe au-dessus de l'écran : on défile vite, la réponse n'attend plus. */
  readonly #depasse = new IntersectionObserver((entrees) => {
    if ((entrees.at(-1)?.boundingClientRect.bottom ?? 1) <= 0) this.#montrerTout()
  })
  #minuteur: ReturnType<typeof setTimeout> | undefined

  constructor(fenetre: HTMLElement, bulle: HTMLElement, saisie: Saisie, lignes: readonly HTMLElement[]) {
    this.#fenetre = fenetre
    this.#saisie = saisie
    this.#lignes = lignes
    fenetre.classList.add('h-attend')
    this.#vue = new IntersectionObserver((entrees) => {
      const entree = entrees.at(-1)
      if (!entree?.isIntersecting) return
      this.#vue.disconnect()
      this.#minuteur = setTimeout(() => this.#taper(1), ATTENTE)
      this.#depasse.observe(bulle)
    }, { rootMargin: saisie.marge })
    this.#vue.observe(saisie.element)
  }

  arreter(): void {
    this.#vue.disconnect()
    this.#depasse.disconnect()
    clearTimeout(this.#minuteur)
  }

  /** Personne ne verrait la frappe : tout s'affiche d'un coup. */
  #montrerTout(): void {
    this.arreter()
    this.#saisie.finir()
    this.#saisie.element.classList.remove('h-tape')
    this.#fenetre.classList.add('h-net')
    this.#fenetre.classList.remove('h-attend')
  }

  #taper(lettres: number): void {
    this.#saisie.ecrire(HISTOIRE.question.slice(0, lettres))
    this.#saisie.element.classList.add('h-tape')
    const fini = lettres >= HISTOIRE.question.length
    this.#minuteur = setTimeout(() => (fini ? this.#envoyer() : this.#taper(lettres + 1)), fini ? ENVOI : PAR_LETTRE)
  }

  #envoyer(): void {
    this.#saisie.finir()
    this.#saisie.element.classList.remove('h-tape')
    this.#lignes.forEach((ligne, i) => { ligne.style.transitionDelay = `${(i + 1) * PAR_PARAGRAPHE}ms` })
    this.#fenetre.classList.remove('h-attend')
  }
}

/** D. L'histoire de Ben, affichée comme une réponse sur l'écran du Mac. */
export function creerHistoire(): Partie {
  // Ni badge de moteur ni avertissement IA : ce texte est écrit par Ben.
  const lignes = HISTOIRE.paragraphes.map((texte) => creer('p', { texte }))
  const signature = creer('p', { classe: 'h-signature', texte: HISTOIRE.signature })
  const bulle = creer('h2', { classe: 'e-bulle', texte: HISTOIRE.question, attributs: { id: 'titre-histoire' } })
  const fenetre = creerFenetre('mac', HISTOIRE.question, [bulle, creer('div', { classe: 'e-carte' }, ...lignes, signature)])
  const champ = fenetre.querySelector<HTMLElement>('.e-champ')
  if (!champ) throw new Error("Barre de saisie absente de l'écran du Mac.")
  const saisie = matchMedia(ETROIT).matches ? saisieDansLaBulle(bulle) : saisieDansLeChamp(champ)
  const frappe = animationsReduites() ? null : new Frappe(fenetre, bulle, saisie, [...lignes, signature])
  const element = creer('section', { classe: 's-partie s-histoire', attributs: { 'aria-labelledby': 'titre-histoire' } },
    creerMac(fenetre).element)
  return { element, detruire: () => frappe?.arreter() }
}
