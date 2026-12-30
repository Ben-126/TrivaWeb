/** Taille de l'image, en pixels CSS. */
export interface Cadre {
  readonly largeur: number
  readonly hauteur: number
  readonly aspect: number
  readonly portrait: boolean
}

/**
 * Une scène du film. GSAP anime ses nombres, puis « actualiser » pose tous les acteurs partagés
 * d'après ces seuls nombres : revenir en arrière redonne donc exactement la même image.
 */
export interface SceneFilm {
  readonly nom: string
  /** Durée relative dans la timeline principale. */
  readonly duree: number
  /** Les mots montrés, recopiés en HTML pour les lecteurs d'écran. */
  readonly textes: readonly string[]
  animer(timeline: gsap.core.Timeline, debut: number): void
  /** Recalcule la mise en page ; appelé au départ et à chaque changement de taille. */
  cadrer(cadre: Cadre): void
  /** Appelé à chaque image pour la scène en cours seulement. « temps » en secondes. */
  actualiser(temps: number): void
  /** Facultatif : appelé à chaque image de la scène précédente, pour laisser deviner la suite. */
  annoncer?(temps: number): void
  /** Montre ou cache les objets propres à la scène. */
  afficher(visible: boolean): void
}
