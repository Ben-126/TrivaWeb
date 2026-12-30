/** Les sites inventés (à jeter) et les trois bonnes pages sans nom. */
import { BONNES_PAGES, SITES, type Site } from '../contenu';
import {
  basDe, disque, paragraphe, police, rectangle,
  type Contexte, type Rect, type Taille, type TexteDessine,
} from './commun';
import { dessinerImage, type Image } from './images';

export type VarianteSite = 0 | 1 | 2;

/** 0 : image en haut ; 1 : texte seul ; 2 : page large, image à droite. */
export const TAILLES_SITE: Record<VarianteSite, Taille> = {
  0: { largeur: 360, hauteur: 480 },
  1: { largeur: 360, hauteur: 420 },
  2: { largeur: 480, hauteur: 340 },
};
export const TAILLE_BONNE: Taille = { largeur: 360, hauteur: 480 };

const IMAGES_DES_SITES: readonly Image[] = [
  'salade', 'graphique', 'video', 'graphique', 'paysage', 'paysage', 'video', 'graphique', 'echelle', 'paysage',
];
const LARGEURS_DE_BARRES = [0.96, 0.88, 0.92, 0.6, 0.94, 0.82, 0.9, 0.45] as const;
const MARGE = 18;

/** Lignes grises de remplissage, sans hasard : le motif dépend de `graine`. */
function barres(ctx: Contexte, zone: Rect, graine: number): void {
  for (let i = 0, y = zone.y; y + 8 <= zone.y + zone.h; i++, y += 17) {
    const part = LARGEURS_DE_BARRES[(i + graine) % LARGEURS_DE_BARRES.length] ?? 1;
    rectangle(ctx, { x: zone.x, y, l: zone.l * part, h: 8 }, '#d7d7db', 4);
  }
}

/** Noir sur les bandeaux clairs, blanc sinon. */
function encre(fond: string): string {
  const [r = 0, v = 0, b = 0] = [1, 3, 5].map((i) => parseInt(fond.slice(i, i + 2), 16));
  return 0.299 * r + 0.587 * v + 0.114 * b > 150 ? '#111111' : '#ffffff';
}

function bandeau(ctx: Contexte, journal: TexteDessine[], site: Site, largeur: number): number {
  const hauteur = 84;
  rectangle(ctx, { x: 0, y: 0, l: largeur, h: hauteur }, site.bandeau);
  for (let i = 0; i < 3; i++) disque(ctx, MARGE + i * 13, 14, 4, 'rgba(255, 255, 255, 0.75)');
  const style = { fonte: police(21, 800), couleur: encre(site.bandeau), interligne: 25 };
  const place = { x: MARGE, y: 28, largeurMax: largeur - 2 * MARGE };
  paragraphe(ctx, journal, site.nom, style, place);
  return hauteur;
}

function corpsDeSite(
  ctx: Contexte,
  journal: TexteDessine[],
  site: Site,
  colonne: { readonly x: number; readonly y: number; readonly l: number },
): number {
  const titre = { fonte: police(23, 700), couleur: '#111', interligne: 28 };
  const place = { x: colonne.x, largeurMax: colonne.l };
  let y = basDe(paragraphe(ctx, journal, site.titre, titre, { ...place, y: colonne.y }), colonne.y) + 10;
  const texte = { fonte: police(14), couleur: '#3a3a3c', interligne: 19 };
  for (const ligne of site.lignes) {
    y = basDe(paragraphe(ctx, journal, ligne, texte, { ...place, y }), y) + 5;
  }
  return y + 8;
}

export function dessinerSite(
  ctx: Contexte,
  journal: TexteDessine[],
  index: number,
  variante: VarianteSite,
): void {
  const site = SITES[index];
  const image = IMAGES_DES_SITES[index];
  if (!site || !image) throw new RangeError(`Site inconnu : ${index}`);
  const { largeur, hauteur } = TAILLES_SITE[variante];
  rectangle(ctx, { x: 0, y: 0, l: largeur, h: hauteur }, '#ffffff');
  let y = bandeau(ctx, journal, site, largeur);
  let largeurTexte = largeur - 2 * MARGE;
  if (variante === 0) {
    dessinerImage(ctx, image, { x: 0, y, l: largeur, h: 150 });
    y += 150;
  }
  if (variante === 2) {
    largeurTexte = 250;
    dessinerImage(ctx, image, { x: 286, y: y + MARGE, l: 176, h: hauteur - y - 2 * MARGE });
  }
  const fin = corpsDeSite(ctx, journal, site, { x: MARGE, y: y + 14, l: largeurTexte });
  barres(ctx, { x: MARGE, y: fin, l: largeurTexte, h: hauteur - fin - 10 }, index + variante);
}

export interface ZonesBonnePage {
  /** Un rectangle par ligne de la phrase utile. */
  readonly lignes: readonly Rect[];
}

const HAUT_DE_PHRASE = [152, 186, 118] as const;

/**
 * Page sans nom. Avec `seulePhrase`, il ne reste que la phrase, en bleu sur noir opaque,
 * aux mêmes places : on peut passer d'une texture à l'autre sans rien déplacer.
 */
export function dessinerBonnePage(
  ctx: Contexte,
  journal: TexteDessine[],
  index: number,
  seulePhrase: boolean,
): ZonesBonnePage {
  const page = BONNES_PAGES[index];
  const haut = HAUT_DE_PHRASE[index];
  if (!page || haut === undefined) throw new RangeError(`Bonne page inconnue : ${index}`);
  const { largeur, hauteur } = TAILLE_BONNE;
  const colonne = largeur - 48;
  rectangle(ctx, { x: 0, y: 0, l: largeur, h: hauteur }, seulePhrase ? '#000000' : '#ffffff');
  const style = { fonte: police(19, 600), couleur: seulePhrase ? '#0a84ff' : '#111111', interligne: 27 };
  const lignes = paragraphe(ctx, journal, page.phrase, style, { x: 24, y: haut, largeurMax: colonne });
  if (!seulePhrase) {
    rectangle(ctx, { x: 0, y: 0, l: largeur, h: 44 }, '#ececef');
    for (let i = 0; i < 3; i++) disque(ctx, 18 + i * 13, 22, 4, '#b4b4ba');
    rectangle(ctx, { x: 24, y: 64, l: colonne * 0.72, h: 18 }, '#3a3a3c', 6);
    barres(ctx, { x: 24, y: 98, l: colonne, h: haut - 108 }, index);
    const fin = basDe(lignes, haut) + 18;
    barres(ctx, { x: 24, y: fin, l: colonne, h: hauteur - fin - 16 }, index + 3);
  }
  return { lignes };
}
