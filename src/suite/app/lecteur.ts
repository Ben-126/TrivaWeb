import { VIDEOS_NASA } from '../../film/surfaces/medias'
import { animationsReduites, creer } from '../dom'
import { creerTrace } from './icones'
import { LECTEUR } from './textes'

const PASSAGES = [VIDEOS_NASA.prisme, VIDEOS_NASA.rebond] as const
const TOTAL = PASSAGES.reduce((somme, { duree }) => somme + duree, 0)
const PAS = 0.1 // secondes, au clavier

const minutes = (secondes: number): string => `${Math.floor(secondes / 60)}:${String(Math.floor(secondes % 60)).padStart(2, '0')}`

/** Les deux passages de la vidéo de la NASA, lus l'un après l'autre comme un seul film muet. Rien n'est chargé avant qu'on l'ouvre. */
export class Lecteur {
  readonly element: HTMLElement
  readonly #videos = PASSAGES.map(({ url, fixe, largeur, hauteur }) => {
    const video = creer('video', { attributs: { src: url, poster: fixe, width: String(largeur), height: String(hauteur), preload: 'auto', playsinline: '', 'aria-hidden': 'true' } })
    video.muted = true
    return video
  })
  readonly #bouton = creer('button', { classe: 'x-touche x-jouer', attributs: { type: 'button' } })
  readonly #barre = creer('input', { classe: 'x-avancement', attributs: { type: 'range', min: '0', max: String(TOTAL), step: String(PAS), value: '0', 'aria-label': LECTEUR.avancement } })
  readonly #ecoule = creer('span', { classe: 'x-temps' })
  readonly #reste = creer('span', { classe: 'x-temps' })
  readonly #panne = creer('p', { classe: 'x-legende', attributs: { role: 'status' } })
  #rang = 0
  #joue = false
  #boucle = 0

  constructor() {
    this.#videos.forEach((video, i) => {
      video.addEventListener('ended', () => this.#suivante(i))
      video.addEventListener('error', () => this.#echouer())
    })
    this.#bouton.addEventListener('click', () => { if (this.#joue) this.pause(); else this.#jouer() })
    this.#barre.addEventListener('input', () => this.#aller(Number(this.#barre.value)))
    this.element = creer('div', { classe: 'x-lecteur' },
      creer('div', { classe: 'x-images', attributs: { role: 'img', 'aria-label': LECTEUR.description } }, ...this.#videos),
      creer('div', { classe: 'x-commandes' }, this.#bouton, this.#ecoule, this.#barre, this.#reste), this.#panne)
    this.#montrer()
    this.#etat(false)
    if (!animationsReduites()) this.#jouer()
  }

  pause(): void {
    this.#etat(false)
    for (const video of this.#videos) video.pause()
  }

  /** Arrête aussi le chargement. */
  detruire(): void {
    this.pause()
    for (const video of this.#videos) {
      video.removeAttribute('src')
      video.load()
    }
  }

  get #temps(): number {
    const avant = PASSAGES.slice(0, this.#rang).reduce((somme, { duree }) => somme + duree, 0)
    return Math.min(TOTAL, avant + Math.min(PASSAGES[this.#rang]?.duree ?? 0, this.#videos[this.#rang]?.currentTime ?? 0))
  }

  #jouer(): void {
    if (this.#temps >= TOTAL - PAS) this.#aller(0)
    this.#etat(true)
    this.#videos[this.#rang]?.play().catch((erreur: unknown) => {
      // Mise en pause ou fermeture pendant le chargement : rien à signaler.
      if (erreur instanceof DOMException && erreur.name === 'AbortError') return
      this.pause() // lecture refusée par le navigateur : le bouton permet de la lancer
    })
  }

  #suivante(rang: number): void {
    if (rang !== this.#rang) return
    if (rang === this.#videos.length - 1) {
      this.#etat(false)
      return
    }
    this.#rang = rang + 1
    this.#montrer()
    if (this.#joue) this.#jouer()
  }

  #aller(temps: number): void {
    const premiere = PASSAGES[0].duree
    const rang = temps < premiere ? 0 : 1
    const change = rang !== this.#rang
    if (change) this.#videos[this.#rang]?.pause()
    this.#rang = rang
    const video = this.#videos[rang]
    if (video) video.currentTime = rang === 0 ? temps : temps - premiere
    this.#montrer()
    if (change && this.#joue) this.#jouer()
  }

  #montrer(): void {
    this.#videos.forEach((video, i) => video.classList.toggle('x-montree', i === this.#rang))
    const suivante = this.#videos[this.#rang + 1]
    if (suivante && !this.#joue) suivante.currentTime = 0
    this.#ecrire()
  }

  #etat(joue: boolean): void {
    this.#joue = joue
    this.#bouton.replaceChildren(creerTrace(joue ? 'pause' : 'jouer'))
    this.#bouton.setAttribute('aria-label', joue ? LECTEUR.pause : LECTEUR.jouer)
    cancelAnimationFrame(this.#boucle)
    if (joue) this.#boucle = requestAnimationFrame(this.#image)
    this.#ecrire()
  }

  readonly #image = (): void => {
    this.#ecrire()
    this.#boucle = requestAnimationFrame(this.#image)
  }

  #ecrire(): void {
    const temps = this.#temps
    this.#barre.value = String(temps)
    this.#barre.style.setProperty('--lu', `${(100 * temps) / TOTAL}%`)
    this.#barre.setAttribute('aria-valuetext', minutes(temps))
    const [ecoule, reste] = [minutes(temps), `\u2212${minutes(TOTAL - Math.floor(temps))}`] // les deux font toujours 0:16
    if (this.#ecoule.textContent !== ecoule) this.#ecoule.textContent = ecoule
    if (this.#reste.textContent !== reste) this.#reste.textContent = reste
  }

  #echouer(): void {
    if (!this.element.isConnected) return // fermée : le chargement a été coupé exprès
    this.pause()
    this.#panne.textContent = LECTEUR.panne
  }
}
