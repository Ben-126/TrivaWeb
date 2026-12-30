import type { Texture } from 'three'
import type { Taille } from '../surfaces/commun'
import { dessinerLecteur } from '../surfaces/lecteur'
import { VIDEOS_NASA, type Passage } from '../surfaces/medias'

/** Où chaque passage se trouve dans la vidéo entière de la NASA (168 s), pour la barre de lecture. */
const PASSAGES: readonly { readonly media: Passage; readonly debut: number }[] = [
  { media: VIDEOS_NASA.prisme, debut: 28 }, { media: VIDEOS_NASA.rebond, debut: 86 },
]
const DUREE_ENTIERE = 168
const OUBLIEE = 400 // ms sans être dessinée : elle n'est plus à l'écran, on la met en pause

interface Reseau { readonly saveData?: boolean }

/** L'appareil accepte-t-il une vidéo ? Pas en mode économie de données. */
export function videoPermise(): boolean {
  return !(navigator as Navigator & { readonly connection?: Reseau }).connection?.saveData
}

function creerLecteur({ url }: Passage): HTMLVideoElement {
  const video = document.createElement('video')
  video.muted = true
  video.playsInline = true
  video.disableRemotePlayback = true
  video.preload = 'auto'
  video.src = url
  return video
}

/**
 * Les deux passages de la NASA, l'un après l'autre et en boucle, dessinés dans la toile qui montrait l'image fixe.
 * Rien ne bouge tant que la première image n'est pas là ; si l'appareil refuse, l'image fixe reste.
 */
export class VideoDuBazar {
  readonly #texture: Texture
  readonly #dessin: CanvasRenderingContext2D
  readonly #taille: Taille
  readonly #lecteurs = PASSAGES.map(({ media }) => creerLecteur(media))
  #rang = 0
  #refusee = false
  #derniere = -1
  #veille = 0

  constructor(texture: Texture, dessin: CanvasRenderingContext2D, taille: Taille) {
    this.#texture = texture
    this.#dessin = dessin
    this.#taille = taille
    this.#lecteurs.forEach((lecteur, i) => {
      lecteur.addEventListener('error', () => { this.#refusee = true })
      lecteur.addEventListener('ended', () => {
        this.#rang = (i + 1) % this.#lecteurs.length
        this.#lecteurs[this.#rang].currentTime = 0
      })
    })
  }

  /** À appeler chaque fois que la surface est dessinée. */
  montrer(): void {
    if (this.#refusee) return
    clearTimeout(this.#veille)
    this.#veille = window.setTimeout(() => { this.#lecteurs[this.#rang].pause() }, OUBLIEE)
    const lecteur = this.#lecteurs[this.#rang]
    if (lecteur.paused && lecteur.readyState >= HTMLMediaElement.HAVE_FUTURE_DATA) {
      lecteur.play().catch((erreur: unknown) => {
        // Interrompue par une pause : elle repartira. Tout autre refus est définitif.
        if (!(erreur instanceof DOMException && erreur.name === 'AbortError')) this.#refusee = true
      })
    }
    if (lecteur.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA && !lecteur.paused) this.#dessiner(lecteur)
  }

  #dessiner(lecteur: HTMLVideoElement): void {
    const position = PASSAGES[this.#rang].debut + lecteur.currentTime
    if (position === this.#derniere) return
    this.#derniere = position
    const { largeur, hauteur } = this.#taille
    this.#dessin.drawImage(lecteur, 0, 0, largeur, hauteur)
    dessinerLecteur(this.#dessin, this.#taille, { position, duree: DUREE_ENTIERE, enLecture: true })
    this.#texture.needsUpdate = true
  }
}
