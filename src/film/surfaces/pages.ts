/**
 * Les surfaces du bazar : sites, pubs, pop-ups, retours des cookies, bonnes pages.
 * Tout est déterministe : un descripteur donne toujours le même dessin.
 */
import { BONNES_PAGES, POP_UPS, PUBS, SITES } from '../contenu';
import { preparerSurface, type Contexte, type Rect, type Surface, type Taille, type TexteDessine } from './commun';
import { dessinerSite, TAILLES_SITE, type VarianteSite } from './pagesSites';
import { SANS_PHOTOS, type NomPhoto, type Photos } from './photos';
import { dessinerBonnePage, TAILLE_BONNE } from './sites/bonnes';
import { cookies, TAILLES_COOKIES } from './sites/cookies';
import { dessinerFenetre, tailleDeFenetre } from './sites/fenetres';
import type { Feuille } from './sites/feuille';
import { dessinerPub, TAILLE_PUB } from './sites/pubs';

export type Descripteur =
  | { readonly type: 'site'; readonly index: number; readonly variante: VarianteSite }
  | { readonly type: 'pub'; readonly index: number }
  | { readonly type: 'popup'; readonly index: number }
  /** `retour` de 0 à 3 : la fenêtre revient, de plus en plus grosse et insistante. */
  | { readonly type: 'cookies'; readonly retour: number }
  | { readonly type: 'bonne'; readonly index: number; readonly seulePhrase?: boolean };

export interface ZonesPage {
  readonly cadre: Rect;
  /** Boutons des pubs et pop-ups. */
  readonly boutons: readonly Rect[];
  /** Lignes de la phrase utile des bonnes pages (vide ailleurs). */
  readonly phrase: readonly Rect[];
  readonly textes: readonly TexteDessine[];
  /** Bonnes pages : ce qui entoure la phrase. `textes` ne contient alors que les lignes de la phrase, lues par le tri. */
  readonly autour: readonly TexteDessine[];
  /** Photos encore grises : il faudra redessiner la page quand elles seront chargées. */
  readonly manquantes: ReadonlySet<NomPhoto>;
}

function requis<T>(valeur: T | undefined, quoi: string): T {
  if (valeur === undefined) throw new RangeError(`Surface inconnue : ${quoi}`);
  return valeur;
}

export function tailleDe(d: Descripteur): Taille {
  switch (d.type) {
    case 'site': return TAILLES_SITE[d.variante];
    case 'pub': return TAILLE_PUB;
    case 'popup': return tailleDeFenetre(d.index);
    case 'cookies': return requis(TAILLES_COOKIES[d.retour], `cookies ${d.retour}`);
    case 'bonne': return TAILLE_BONNE;
  }
}

type Contenu = Pick<ZonesPage, 'boutons' | 'phrase' | 'autour'>;
const RIEN: Contenu = { boutons: [], phrase: [], autour: [] };

function dessinerContenu(f: Feuille, d: Descripteur): Contenu {
  switch (d.type) {
    case 'site':
      dessinerSite(f, d.index, d.variante);
      return RIEN;
    case 'bonne': {
      const { lignes, autour } = dessinerBonnePage(f, d.index, d.seulePhrase ?? false);
      return { boutons: [], phrase: lignes, autour };
    }
    case 'pub': return { ...RIEN, boutons: dessinerPub(f, d.index) };
    case 'popup': return { ...RIEN, boutons: dessinerFenetre(f, d.index) };
    case 'cookies': return { ...RIEN, boutons: cookies(f, d.retour) };
  }
}

/** Dessine dans un contexte en points, à l'origine. Les fenêtres ont des coins transparents. */
export function dessinerPage(ctx: Contexte, d: Descripteur, photos: Photos = SANS_PHOTOS): ZonesPage {
  const textes: TexteDessine[] = [];
  const { largeur, hauteur } = tailleDe(d);
  const manquantes = new Set<NomPhoto>();
  const contenu = dessinerContenu({ ctx, journal: textes, photos, manquantes, l: largeur, h: hauteur }, d);
  return { cadre: { x: 0, y: 0, l: largeur, h: hauteur }, ...contenu, textes, manquantes };
}

/** Sans `photos`, leur place reste grise : la page peut être redessinée dans le même canvas quand elles arrivent. */
export function creerPage(
  d: Descripteur,
  echelle: number,
  canvas?: HTMLCanvasElement,
  photos?: Photos,
): Surface & { readonly zones: ZonesPage } {
  const surface = preparerSurface(tailleDe(d), echelle, canvas);
  return { ...surface, zones: dessinerPage(surface.ctx, d, photos) };
}

export const NOMBRE_DE_SURFACES = 40;
/** Premier avec 40 : la permutation passe une fois par chaque surface et mélange les familles. */
const PAS_DE_MELANGE = 17;

/** Les 40 surfaces du bazar : 3 bonnes pages, 5 pubs, 4 pop-ups, 28 sites (cookies à part). */
export function composerBazar(): Descripteur[] {
  const sites = (variante: VarianteSite, nombre: number): Descripteur[] =>
    SITES.slice(0, nombre).map((_, index) => ({ type: 'site', index, variante }));
  const toutes: Descripteur[] = [
    ...BONNES_PAGES.map((_, index): Descripteur => ({ type: 'bonne', index })),
    ...PUBS.map((_, index): Descripteur => ({ type: 'pub', index })),
    ...POP_UPS.slice(1).map((_, i): Descripteur => ({ type: 'popup', index: i + 1 })),
    ...sites(0, 10),
    ...sites(1, 10),
    ...sites(2, 8),
  ];
  return toutes.map((_, i) => requis(toutes[(i * PAS_DE_MELANGE) % toutes.length], `mélange ${i}`));
}
