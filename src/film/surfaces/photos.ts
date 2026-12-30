/** Les vraies photos des faux sites, toutes CC0 (Wikimedia Commons), recadrées par atelier/medias.mjs. */
import { chargerImage, type Media } from './medias';

const photo = (nom: string, largeur: number, hauteur: number): Media => ({ url: `/medias/bazar/${nom}.webp`, largeur, hauteur });

export const PHOTOS = {
  barometre: photo('barometre', 480, 1124),
  chat: photo('chat', 300, 288),
  ciel: photo('ciel', 591, 794),
  echelle: photo('echelle', 720, 1130),
  lampe: photo('lampe', 300, 438),
  lunettes: photo('lunettes', 760, 305),
  nain: photo('nain', 300, 428),
  nuages: photo('nuages', 1000, 560),
  parapluie: photo('parapluie', 720, 468),
  salade: photo('salade', 1000, 837),
  velo: photo('velo', 820, 568),
} as const satisfies Record<string, Media>;

export type NomPhoto = keyof typeof PHOTOS;
/** Une photo absente n'est pas encore chargée. */
export type Photos = Readonly<Partial<Record<NomPhoto, HTMLImageElement>>>;

export const SANS_PHOTOS: Photos = {};

/** Une photo qui manque ne gâche pas les autres : sa place reste grise, et on le signale. */
export async function chargerPhotos(): Promise<Photos> {
  const noms = Object.keys(PHOTOS) as NomPhoto[];
  const essais = await Promise.allSettled(noms.map(async (nom) => [nom, await chargerImage(PHOTOS[nom], 'low')] as const));
  return Object.fromEntries(essais.flatMap((essai) => {
    if (essai.status === 'fulfilled') return [essai.value];
    console.warn('Photo du bazar absente.', essai.reason);
    return [];
  }));
}
