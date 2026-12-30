/** Images et vidéos du tri : le schéma du ciel et la vidéo de la NASA. */

export interface Media {
  readonly url: string;
  readonly largeur: number;
  readonly hauteur: number;
}

/** Fichiers produits par atelier/medias.mjs. Crédit de la vidéo : PHRASES_DU_FILM.creditVideo. */
export const MEDIAS = {
  schema: { url: '/medias/schema-ciel.webp', largeur: 1280, hauteur: 800 },
  video: { url: '/medias/nasa-ciel.webp', largeur: 1280, hauteur: 720 },
} as const satisfies Record<string, Media>;

export interface Passage extends Media {
  /** Première image du passage, à montrer en attendant la lecture. */
  readonly fixe: string;
  readonly duree: number;
}

/** Les deux passages choisis de la vidéo de la NASA : MP4 H.264, muets, sans texte ni logo. */
export const VIDEOS_NASA = {
  prisme: { url: '/medias/nasa-prisme.mp4', fixe: '/medias/nasa-prisme.webp', largeur: 1280, hauteur: 720, duree: 11 },
  rebond: { url: '/medias/nasa-rebond.mp4', fixe: '/medias/nasa-rebond.webp', largeur: 1280, hauteur: 720, duree: 5 },
} as const satisfies Record<string, Passage>;

export async function chargerImage(media: Media, priorite: 'auto' | 'low' = 'auto'): Promise<HTMLImageElement> {
  const image = new Image(media.largeur, media.hauteur);
  image.fetchPriority = priorite;
  image.style.height = 'auto';
  image.src = media.url;
  try {
    await image.decode();
  } catch (cause) {
    throw new Error(`Image introuvable ou illisible : ${media.url}`, { cause });
  }
  return image;
}
