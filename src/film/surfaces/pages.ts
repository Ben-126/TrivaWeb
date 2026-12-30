/**
 * Les surfaces du bazar : sites, pubs, pop-ups, retours des cookies, bonnes pages.
 * Tout est déterministe : un descripteur donne toujours le même dessin.
 */
import { POP_UPS, POP_UP_COOKIES, PUBS, RETOURS_DES_COOKIES, SITES, BONNES_PAGES } from '../contenu';
import {
  basDe, contour, couper, ecrire, paragraphe, police, preparerSurface, rectangle,
  type Contexte, type Rect, type Surface, type Taille, type TexteDessine,
} from './commun';
import { dessinerBonnePage, dessinerSite, TAILLES_SITE, TAILLE_BONNE, type VarianteSite } from './pagesSites';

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
}

const TAILLE_PUB: Taille = { largeur: 300, hauteur: 220 };
const TAILLES_COOKIES: readonly Taille[] = [
  { largeur: 320, hauteur: 128 },
  { largeur: 348, hauteur: 144 },
  { largeur: 380, hauteur: 164 },
  { largeur: 420, hauteur: 186 },
];
const TAILLE_POPUP: Taille = { largeur: 320, hauteur: 128 };
const FONDS_PUB = ['#ffd400', '#ff2d78', '#1f1f22', '#00875a', '#ff6a00'] as const;
const VERT = '#1a9d4b';
const ROUGE = '#e4002b';

function requis<T>(valeur: T | undefined, quoi: string): T {
  if (valeur === undefined) throw new RangeError(`Surface inconnue : ${quoi}`);
  return valeur;
}

export function tailleDe(d: Descripteur): Taille {
  switch (d.type) {
    case 'site': return TAILLES_SITE[d.variante];
    case 'pub': return TAILLE_PUB;
    case 'popup': return TAILLE_POPUP;
    case 'cookies': return requis(TAILLES_COOKIES[d.retour], `cookies ${d.retour}`);
    case 'bonne': return TAILLE_BONNE;
  }
}

interface Bouton {
  readonly texte: string;
  readonly fond: string;
  readonly encre: string;
  readonly taille: number;
}

function bouton(ctx: Contexte, journal: TexteDessine[], r: Rect, b: Bouton): Rect {
  rectangle(ctx, r, b.fond, r.h / 2);
  const style = { fonte: police(b.taille, 700), couleur: b.encre, interligne: r.h };
  ecrire(ctx, journal, b.texte, style, { x: r.x + r.l / 2, y: r.y, largeurMax: r.l - 12, aligne: 'centre' });
  return r;
}

function dessinerPub(ctx: Contexte, journal: TexteDessine[], index: number): Rect[] {
  const pub = requis(PUBS[index], `pub ${index}`);
  const fond = requis(FONDS_PUB[index], `pub ${index}`);
  const { largeur, hauteur } = TAILLE_PUB;
  const encre = index === 0 ? '#111111' : '#ffffff';
  rectangle(ctx, { x: 0, y: 0, l: largeur, h: hauteur }, fond);
  contour(ctx, { x: 8, y: 8, l: largeur - 16, h: hauteur - 16 }, encre, 10, 2);
  const titre = { fonte: police(28, 800), couleur: encre, interligne: 32 };
  const place = { x: largeur / 2, largeurMax: largeur - 40, aligne: 'centre' } as const;
  const bas = basDe(paragraphe(ctx, journal, pub.titre, titre, { ...place, y: 26 }), 26);
  paragraphe(ctx, journal, pub.ligne, { fonte: police(14, 500), couleur: encre, interligne: 19 }, { ...place, y: bas + 8 });
  const b = { texte: pub.bouton, fond: encre, encre: encre === '#ffffff' ? '#111111' : '#ffffff', taille: 16 };
  return [bouton(ctx, journal, { x: 70, y: hauteur - 60, l: 160, h: 40 }, b)];
}

interface Fenetre {
  readonly titre: string;
  readonly boutons: readonly string[];
  readonly taille: Taille;
  /** Insistance, de 0 à 3 : seuls les retours des cookies la font monter. */
  readonly rang: number;
}

function boutonsDeFenetre(ctx: Contexte, journal: TexteDessine[], f: Fenetre): Rect[] {
  const { largeur, hauteur } = f.taille;
  const h = 40 + f.rang * 6;
  const l = (largeur - 44) / 2;
  return f.boutons.map((texte, i) => {
    const vert = i === 0 || f.rang > 0;
    const b = { texte, fond: vert ? VERT : '#e5e5ea', encre: vert ? '#ffffff' : '#3a3a3c', taille: 14 + f.rang * 2 };
    const pleine = largeur - 32;
    // Libellés longs : les boutons passent l'un sous l'autre.
    const empile = couper(ctx, f.boutons.join(' '), police(b.taille, 700), l - 12).length > 2;
    const r = empile
      ? { x: 16, y: hauteur - 16 - (2 - i) * h - (1 - i) * 8, l: pleine, h }
      : { x: 16 + i * (l + 12), y: hauteur - 16 - h, l, h };
    return bouton(ctx, journal, r, b);
  });
}

function dessinerFenetre(ctx: Contexte, journal: TexteDessine[], f: Fenetre): Rect[] {
  const { largeur, hauteur } = f.taille;
  const cadre = { x: 1, y: 1, l: largeur - 2, h: hauteur - 2 };
  rectangle(ctx, cadre, '#ffffff', 18);
  contour(ctx, cadre, f.rang >= 2 ? ROUGE : '#c7c7cc', 18, 2 + f.rang);
  const titre = { fonte: police(17 + f.rang * 2, 700), couleur: '#111', interligne: 22 + f.rang * 3 };
  const place = { x: largeur / 2, y: 20, largeurMax: largeur - 40, aligne: 'centre' } as const;
  paragraphe(ctx, journal, f.titre, titre, place);
  return boutonsDeFenetre(ctx, journal, f);
}

function contenuDe(ctx: Contexte, journal: TexteDessine[], d: Descripteur): { boutons: Rect[]; phrase: readonly Rect[] } {
  switch (d.type) {
    case 'site':
      dessinerSite(ctx, journal, d.index, d.variante);
      return { boutons: [], phrase: [] };
    case 'bonne':
      return { boutons: [], phrase: dessinerBonnePage(ctx, journal, d.index, d.seulePhrase ?? false).lignes };
    case 'pub':
      return { boutons: dessinerPub(ctx, journal, d.index), phrase: [] };
    case 'popup': {
      const p = requis(POP_UPS[d.index], `pop-up ${d.index}`);
      return { boutons: dessinerFenetre(ctx, journal, { ...p, taille: tailleDe(d), rang: 0 }), phrase: [] };
    }
    case 'cookies': {
      const boutons = requis(RETOURS_DES_COOKIES[d.retour], `cookies ${d.retour}`);
      const fenetre = { titre: POP_UP_COOKIES, boutons, taille: tailleDe(d), rang: d.retour };
      return { boutons: dessinerFenetre(ctx, journal, fenetre), phrase: [] };
    }
  }
}

/** Dessine dans un contexte en points, à l'origine. Les fenêtres ont des coins transparents. */
export function dessinerPage(ctx: Contexte, d: Descripteur): ZonesPage {
  const textes: TexteDessine[] = [];
  const { largeur, hauteur } = tailleDe(d);
  const zones = contenuDe(ctx, textes, d);
  return { cadre: { x: 0, y: 0, l: largeur, h: hauteur }, ...zones, textes };
}

export function creerPage(
  d: Descripteur,
  echelle: number,
  canvas?: HTMLCanvasElement,
): Surface & { readonly zones: ZonesPage } {
  const surface = preparerSurface(tailleDe(d), echelle, canvas);
  return { ...surface, zones: dessinerPage(surface.ctx, d) };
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
