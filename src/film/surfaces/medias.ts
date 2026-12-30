/** Les deux images du tri : le schéma du ciel et une image fixe de la vidéo de la NASA. */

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

export async function chargerImage(media: Media): Promise<HTMLImageElement> {
  const image = new Image(media.largeur, media.hauteur);
  image.style.height = 'auto';
  image.src = media.url;
  try {
    await image.decode();
  } catch (cause) {
    throw new Error(`Image introuvable ou illisible : ${media.url}`, { cause });
  }
  return image;
}
