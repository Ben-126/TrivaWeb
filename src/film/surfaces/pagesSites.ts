/** Les sites inventés (à jeter) : chacun a son dessin dans sites/. */
import { SITES, type Site } from '../contenu';
import type { Taille } from './commun';
import { avis } from './sites/avis';
import { complot } from './sites/complot';
import { diaporama } from './sites/diaporama';
import { ecole } from './sites/ecole';
import type { Feuille } from './sites/feuille';
import { forum } from './sites/forum';
import { infos } from './sites/infos';
import { sondage } from './sites/sondage';
import { tonton } from './sites/tonton';
import { top } from './sites/top';
import { voisine } from './sites/voisine';

export type VarianteSite = 0 | 1 | 2;

/** 0 : page d'accueil, l'image en haut ; 1 : page de texte ; 2 : page large, l'image à droite. */
export const TAILLES_SITE: Record<VarianteSite, Taille> = {
  0: { largeur: 360, hauteur: 480 },
  1: { largeur: 360, hauteur: 420 },
  2: { largeur: 480, hauteur: 340 },
};

/** Dans l'ordre de SITES (contenu.ts). */
const DESSINS: readonly ((f: Feuille, site: Site, variante: VarianteSite) => void)[] = [
  complot, top, infos, ecole, tonton, avis, forum, sondage, voisine, diaporama,
];

export function dessinerSite(f: Feuille, index: number, variante: VarianteSite): void {
  const site = SITES[index];
  const dessiner = DESSINS[index];
  if (!site || !dessiner) throw new RangeError(`Site inconnu : ${index}`);
  dessiner(f, site, variante);
}
