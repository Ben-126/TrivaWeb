import { ACCUEIL } from './app/textes'
import { animationsReduites, creer, type Partie } from './dom'
import { creerFenetre } from './ecrans'
import { creerMac } from './appareils'
import { Reponse } from './histoire-reponse'
import { APP, HISTOIRE } from './textes'

/* Les temps, en millisecondes : un peu plus de six secondes en tout. */
const ATTENTE = 400 // l'écran vide se voit, puis on tape
const PAR_LETTRE = 36
const HESITATIONS = [0, 22, -8, 30, -4, 14] // une frappe n'est pas un métronome
const ENTRE_DEUX_MOTS = 60
const ENVOI = 260 // la question est tapée, elle part
const VOL = 520 // la bulle monte à sa place
const PAR_GROUPE = 72
const SANS_VOL = 280 // tapée dans sa bulle, la question est déjà à sa place
const EFFACEMENT = 200 // l'écran vide s'en va avant que la bulle prenne sa place
const AVANT_SIGNATURE = 250 // la réponse est terminée
const SIGNATURE = 300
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

/** L'écran vide de l'app, le temps que la question parte. Du décor : il disparaît ensuite. */
function creerEcranVide(fenetre: HTMLElement): readonly HTMLElement[] {
  const vide = creer('div', { classe: 'h-vide', attributs: { 'aria-hidden': 'true' } },
    creer('b', { texte: ACCUEIL.titre }),
    creer('div', { classe: 'e-section', texte: ACCUEIL.section }),
    ...ACCUEIL.exemples.map((texte) => creer('span', { classe: 'e-bouton', texte })))
  const titre = creer('b', { classe: 'h-neuf', texte: APP.nouvelle })
  fenetre.querySelector('.e-fil')?.append(vide)
  fenetre.querySelector('.e-titre')?.prepend(titre)
  return [vide, titre]
}

interface Scene {
  readonly fenetre: HTMLElement
  readonly bulle: HTMLElement
  readonly carte: HTMLElement
  readonly paragraphes: readonly HTMLElement[]
  readonly signature: HTMLElement
  /** La barre de saisie, quand elle est assez près pour que la question en parte. */
  readonly champ: HTMLElement | null
  readonly saisie: Saisie
}

/** Le texte est toujours dans la page : l'animation ne change que ce qu'on en voit. */
class Film {
  readonly #scene: Scene
  readonly #decor: readonly HTMLElement[]
  readonly #reponse: Reponse
  readonly #ecoute = new AbortController()
  readonly #vue: IntersectionObserver
  /** La question passe au-dessus de l'écran : on défile vite, la réponse n'attend plus. */
  readonly #depasse = new IntersectionObserver((entrees) => {
    if ((entrees.at(-1)?.boundingClientRect.bottom ?? 1) <= 0) this.#montrerTout()
  })
  #minuteur: ReturnType<typeof setTimeout> | undefined
  #vol: Animation | undefined

  constructor(scene: Scene) {
    const { fenetre, bulle, carte, paragraphes, saisie } = scene
    this.#scene = scene
    this.#decor = creerEcranVide(fenetre)
    this.#reponse = new Reponse(carte, paragraphes)
    scene.signature.classList.add('h-avenir')
    fenetre.classList.add('h-attend', 'h-joue')
    this.#vue = new IntersectionObserver((entrees) => {
      if (!entrees.at(-1)?.isIntersecting) return
      this.#vue.disconnect()
      this.#ecouter()
      this.#dans(ATTENTE, () => this.#commencer())
      this.#depasse.observe(bulle)
    }, { rootMargin: saisie.marge })
    this.#vue.observe(saisie.element)
  }

  arreter(): void {
    this.#vue.disconnect()
    this.#depasse.disconnect()
    this.#ecoute.abort()
    this.#vol?.cancel()
    clearTimeout(this.#minuteur)
  }

  /** Rien ne force à attendre : un clic, ou une fenêtre qui change de largeur, montre tout. */
  #ecouter(): void {
    const { signal } = this.#ecoute
    const largeur = innerWidth
    this.#scene.fenetre.addEventListener('click', () => this.#montrerTout(), { signal })
    addEventListener('resize', () => { if (innerWidth !== largeur) this.#montrerTout() }, { signal })
  }

  #dans(delai: number, suite: () => void): void {
    this.#minuteur = setTimeout(suite, delai)
  }

  /** Personne ne verrait la suite : tout s'affiche d'un coup. */
  #montrerTout(): void {
    this.#scene.fenetre.classList.add('h-net')
    this.#finir()
  }

  #finir(): void {
    const { fenetre, saisie, signature } = this.#scene
    this.arreter()
    saisie.finir()
    saisie.element.classList.remove('h-tape')
    signature.classList.remove('h-avenir')
    this.#reponse.finir()
    for (const element of this.#decor) element.remove()
    fenetre.classList.remove('h-attend', 'h-joue', 'h-envoi', 'h-reflechit')
  }

  /** Tapée dans sa bulle, la question prend la place de l'écran vide ; dans la barre, il reste jusqu'à l'envoi. */
  #commencer(): void {
    if (this.#scene.champ) return this.#taper(1)
    this.#scene.fenetre.classList.add('h-envoi')
    this.#dans(EFFACEMENT, () => this.#taper(1))
  }

  #taper(lettres: number): void {
    const { saisie } = this.#scene
    saisie.ecrire(HISTOIRE.question.slice(0, lettres))
    saisie.element.classList.add('h-tape')
    if (lettres >= HISTOIRE.question.length) return this.#dans(ENVOI, () => this.#envoyer())
    const pause = HISTOIRE.question[lettres - 1] === ' ' ? ENTRE_DEUX_MOTS : 0
    this.#dans(PAR_LETTRE + pause + (HESITATIONS[lettres % HESITATIONS.length] ?? 0), () => this.#taper(lettres + 1))
  }

  #envoyer(): void {
    const { fenetre, saisie, champ, bulle } = this.#scene
    const depart = champ?.getBoundingClientRect()
    saisie.finir()
    saisie.element.classList.remove('h-tape')
    fenetre.classList.add('h-envoi')
    // La carte n'arrive qu'avec ses premiers mots : la bulle monte d'abord, seule.
    fenetre.classList.add('h-reflechit')
    fenetre.classList.remove('h-attend')
    if (depart) this.#envoler(bulle, depart)
    this.#reponse.grandirJusqua(this.#reponse.groupes[0] ?? bulle)
    this.#dans(depart ? VOL : SANS_VOL, () => this.#ecrire(0))
  }

  /** La bulle part de la barre de saisie, là où la question vient d'être tapée. */
  #envoler(bulle: HTMLElement, depart: DOMRect): void {
    const arrivee = bulle.getBoundingClientRect()
    const x = depart.left - arrivee.left
    const y = depart.top + depart.height / 2 - (arrivee.top + arrivee.height / 2)
    this.#vol = bulle.animate([{ transform: `translate(${x}px, ${y}px)` }, { transform: 'none' }],
      { duration: VOL, easing: 'cubic-bezier(0.3, 0.9, 0.25, 1)' })
  }

  #ecrire(rang: number): void {
    const groupe = this.#reponse.groupes[rang]
    if (!groupe) return this.#dans(AVANT_SIGNATURE, () => this.#signer())
    this.#scene.fenetre.classList.remove('h-reflechit')
    groupe.classList.remove('h-avenir')
    this.#reponse.grandirJusqua(groupe)
    this.#dans(PAR_GROUPE, () => this.#ecrire(rang + 1))
  }

  /** Réponse terminée : la signature arrive là où l'app pose son avertissement (AIDisclaimerLine). */
  #signer(): void {
    const { signature } = this.#scene
    signature.classList.remove('h-avenir')
    this.#reponse.grandirJusqua(signature)
    this.#dans(SIGNATURE, () => this.#finir())
  }
}

/** D. L'histoire de Ben, affichée comme une réponse sur l'écran du Mac. */
export function creerHistoire(): Partie {
  // Pas de badge de moteur : ce texte est écrit par Ben. Sa signature tient la place de l'avertissement IA.
  const paragraphes = HISTOIRE.paragraphes.map((texte) => creer('p', { texte }))
  const signature = creer('p', { classe: 'e-legende h-signature', texte: HISTOIRE.signature })
  const bulle = creer('h2', { classe: 'e-bulle', texte: HISTOIRE.question, attributs: { id: 'titre-histoire' } })
  const carte = creer('div', { classe: 'e-carte' }, ...paragraphes, signature)
  const fenetre = creerFenetre('mac', HISTOIRE.question, [bulle, carte])
  const champ = fenetre.querySelector<HTMLElement>('.e-champ')
  if (!champ) throw new Error("Barre de saisie absente de l'écran du Mac.")
  const etroit = matchMedia(ETROIT).matches
  const saisie = etroit ? saisieDansLaBulle(bulle) : saisieDansLeChamp(champ)
  const film = animationsReduites() ? null
    : new Film({ fenetre, bulle, carte, paragraphes, signature, champ: etroit ? null : champ, saisie })
  const element = creer('section', { classe: 's-partie s-histoire', attributs: { 'aria-labelledby': 'titre-histoire' } },
    creerMac(fenetre).element)
  return { element, detruire: () => film?.arreter() }
}
