/** Écran verrouillé et écran d'accueil de l'iPhone, mêmes dimensions que l'écran de Triva. */
import {
  disque, ecrire, mesurer, police, preparerSurface, rectangle,
  type Contexte, type Rect, type Surface, type TexteDessine,
} from './commun';
import { PHRASES_DU_FILM } from '../contenu';
import { TAILLE_ECRAN } from './ecranTriva';
import { barreDEtat, verre } from './ecranTrivaHabillage';
import { dessinerFondIphone } from './accueilFond';
import { dessinerTuile, formeCapsule, formeContinue, TUILE_NOIRE, verreClair } from './accueilVerre';
import { APPS } from './accueilApps';
import { APPAREIL_PHOTO, dessinerApp, DOCK, LAMPE } from './ecransIphoneIcones';
import { cadenas, dessiner, icone, logoTriva } from './icones';

const HEURE = '09:41';
const DATE = 'mercredi 9 septembre';
const RECHERCHER = 'Recherche';
/** Dynamic Island : une pièce noire et sa caméra, à peine plus claires que l'écran éteint. */
export const ILOT: Rect = { x: 138, y: 14, l: 126, h: 37 };
const COULEURS_ILOT = { fond: '#0f0f11', lentille: '#17181d', iris: '#1f2430' } as const;
const LENTILLE = { depuisLaDroite: 18.5, rayon: 6.2, iris: 2.6 } as const;
/** Mesures d'un vrai iPhone, en points. */
export const COTE_ICONE = 64;
/** Coins de l'écran, en points (voir RAYON_IPHONE, dans iphone.ts). */
export const RAYON_ECRAN = 62;
const GRILLE = { x: 30.5, y: 90.3, pasX: 92.33, pasY: 98, colonnes: 4 } as const;
const placeDansLaGrille = (rang: number): Rect => ({
  x: GRILLE.x + (rang % GRILLE.colonnes) * GRILLE.pasX, y: GRILLE.y + Math.floor(rang / GRILLE.colonnes) * GRILLE.pasY, l: COTE_ICONE, h: COTE_ICONE,
});
/** Au milieu des autres : deuxième rangée, deuxième colonne. Sa case attend la clé. */
const RANG_TRIVA = 5;
const PLACE_TRIVA = placeDansLaGrille(RANG_TRIVA);
const NOM_SOUS_ICONE = { ecart: 4.5, largeurMax: 88 } as const;
const DOCK_PLACE = { cadre: { x: 16.7, y: 753.8, l: 368.6, h: 103.1 }, rayon: 44, icones: { x: 36.7, y: 773.4, pas: 88.2 } } as const;
const CAPSULE = { y: 703.6, h: 29.8, marge: 12.6, loupe: 10, espace: 4, encre: 'rgb(255 255 255 / 0.68)' } as const;
const LOUPE_GRASSE = { trait: 'M18 9.6A7.6 7.6 0 1 1 2.8 9.6A7.6 7.6 0 1 1 18 9.6Z', epaisseur: 3.2, second: { trait: 'M16.4 16L21.4 21', epaisseur: 4 } } as const;
const FOND_SOUS_LA_BATTERIE = '#456372';
const BOUTON_VERROU = { x: 70, y: 802, rayon: 25, dessin: 25, fond: '#1c1c1e' } as const;

export interface OptionsVerrou {
  /** Décalage vertical de l'indication « Glisse… », en points (pour la faire bouger). */
  readonly decalage?: number;
  readonly ilot?: boolean;
}

export interface OptionsAccueil {
  /** Faux : la place de Triva reste vide, le logo 3D viendra s'y poser. */
  readonly avecIcone?: boolean;
  readonly ilot?: boolean;
}

export interface ZonesVerrou {
  readonly cadenas: Rect;
  readonly heure: Rect;
  readonly indication: Rect;
  readonly barre: Rect;
  readonly textes: readonly TexteDessine[];
}

export interface ZonesAccueil {
  readonly icone: Rect;
  readonly textes: readonly TexteDessine[];
}

function fondNoir(ctx: Contexte, ilot: boolean): void {
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, TAILLE_ECRAN.largeur, TAILLE_ECRAN.hauteur);
  if (ilot) dessinerIlot(ctx);
}

function dessinerIlot(ctx: Contexte): void {
  rectangle(ctx, ILOT, COULEURS_ILOT.fond, ILOT.h / 2);
  const [x, y] = [ILOT.x + ILOT.l - LENTILLE.depuisLaDroite, ILOT.y + ILOT.h / 2];
  disque(ctx, x, y, LENTILLE.rayon, COULEURS_ILOT.lentille);
  disque(ctx, x, y, LENTILLE.iris, COULEURS_ILOT.iris);
}

/** Lampe à gauche, appareil photo à droite, en verre. */
function dessinerBoutonsDuVerrou(ctx: Contexte): void {
  const { x, y, rayon, dessin, fond } = BOUTON_VERROU;
  for (const [centre, image] of [[x, LAMPE], [TAILLE_ECRAN.largeur - x, APPAREIL_PHOTO]] as const) {
    verre(ctx, { x: centre - rayon, y: y - rayon, l: 2 * rayon, h: 2 * rayon }, rayon, fond);
    dessiner(ctx, image, { x: centre, y }, dessin, '#fff');
  }
}

export function dessinerEcranVerrouille(ctx: Contexte, options: OptionsVerrou = {}): ZonesVerrou {
  const textes: TexteDessine[] = [];
  const centre = TAILLE_ECRAN.largeur / 2;
  const d = options.decalage ?? 0;
  fondNoir(ctx, options.ilot ?? true);
  dessinerBoutonsDuVerrou(ctx);
  const zoneCadenas = { x: centre - 11, y: 66, l: 22, h: 22 };
  cadenas(ctx, zoneCadenas.x, zoneCadenas.y, zoneCadenas.l, '#fff');
  ecrire(ctx, textes, DATE, { fonte: police(21, 600), couleur: '#fff', interligne: 28 }, { x: centre, y: 98, largeurMax: 300, aligne: 'centre' });
  const heure = ecrire(ctx, textes, HEURE,
    { fonte: police(96, 600), couleur: '#fff', interligne: 108 },
    { x: centre, y: 120, largeurMax: 360, aligne: 'centre' });
  icone(ctx, 'chevronHaut', { x: centre, y: 772 + d }, 24, '#fff');
  const [debut, fin] = couperIndication();
  const style = { fonte: police(17, 500), couleur: '#fff', interligne: 22 };
  const place = { x: centre, largeurMax: 340, aligne: 'centre' } as const;
  ecrire(ctx, textes, debut, style, { ...place, y: 790 + d });
  ecrire(ctx, textes, fin, style, { ...place, y: 812 + d });
  const barre = { x: centre - 72, y: 858, l: 144, h: 5 };
  rectangle(ctx, barre, '#fff', 3);
  return { cadenas: zoneCadenas, heure, indication: { x: centre - 90, y: 760 + d, l: 180, h: 74 }, barre, textes };
}

/** Deux lignes, coupées avant « pour » comme sur le storyboard. */
function couperIndication(): [string, string] {
  const phrase: string = PHRASES_DU_FILM.deverrouiller;
  const ou = phrase.indexOf(' pour ');
  if (ou < 0) throw new Error(`Indication de déverrouillage inattendue : ${phrase}`);
  return [phrase.slice(0, ou), phrase.slice(ou + 1)];
}

/** La capsule « Recherche », au-dessus du dock. */
function dessinerRecherche(ctx: Contexte, textes: TexteDessine[]): void {
  const { y, h, marge, loupe, espace, encre } = CAPSULE;
  const fonte = police(12, 500);
  const texte = mesurer(ctx, RECHERCHER, fonte);
  const l = 2 * marge + loupe + espace + texte;
  const place = { x: (TAILLE_ECRAN.largeur - l) / 2, y, l, h };
  verreClair(ctx, place, formeCapsule(place));
  dessiner(ctx, LOUPE_GRASSE, { x: place.x + marge + loupe / 2, y: y + h / 2 + 0.4 }, loupe, encre);
  ecrire(ctx, textes, RECHERCHER, { fonte, couleur: encre, interligne: 18 }, { x: place.x + marge + loupe + espace, y: y + h / 2 - 9, largeurMax: texte + 1 });
}

function dessinerDock(ctx: Contexte): void {
  const { cadre, rayon, icones } = DOCK_PLACE;
  verreClair(ctx, cadre, formeContinue(cadre, rayon));
  DOCK.forEach((dessin, i) => { dessinerApp(ctx, { x: icones.x + i * icones.pas, y: icones.y, l: COTE_ICONE, h: COTE_ICONE }, dessin); });
}

/** L'icône sombre de l'app (triva-appicon-sombre.svg), sous l'arrondi d'iOS. Sans logo : la tuile noire où la clé vient se poser. */
export function dessinerIconeTriva(ctx: Contexte, place: Rect, avecLogo = true): void {
  dessinerTuile(ctx, place, TUILE_NOIRE);
  if (avecLogo) logoTriva(ctx, place);
}

/** Le nom d'une app, sous son icône. */
function ecrireNom(ctx: Contexte, journal: TexteDessine[], nom: string, r: Rect): void {
  const { ecart, largeurMax } = NOM_SOUS_ICONE;
  ecrire(ctx, journal, nom, { fonte: police(12, 500), couleur: '#fff', interligne: 16 }, { x: r.x + r.l / 2, y: r.y + r.h + ecart, largeurMax, aligne: 'centre' });
}

/** Un fond clair montre les coins de l'écran : ils sont dessinés ici, lisses, sur le noir du bord. */
function dessinerFondArrondi(ctx: Contexte): void {
  const { largeur, hauteur } = TAILLE_ECRAN;
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, largeur, hauteur);
  ctx.save();
  ctx.clip(formeContinue({ x: 0, y: 0, l: largeur, h: hauteur }, RAYON_ECRAN));
  dessinerFondIphone(ctx, TAILLE_ECRAN);
  ctx.restore();
}

export function dessinerEcranAccueil(ctx: Contexte, options: OptionsAccueil = {}): ZonesAccueil {
  const textes: TexteDessine[] = [];
  dessinerFondArrondi(ctx);
  if (options.ilot ?? true) dessinerIlot(ctx);
  barreDEtat(ctx, textes, FOND_SOUS_LA_BATTERIE);
  APPS.forEach(({ nom, dessiner: dessin }, i) => {
    const place = placeDansLaGrille(i < RANG_TRIVA ? i : i + 1);
    dessinerApp(ctx, place, dessin);
    ecrireNom(ctx, textes, nom, place);
  });
  if (options.avecIcone ?? true) {
    dessinerIconeTriva(ctx, PLACE_TRIVA);
    ecrireNom(ctx, textes, PHRASES_DU_FILM.nom, PLACE_TRIVA);
  }
  dessinerRecherche(ctx, textes);
  dessinerDock(ctx);
  return { icone: PLACE_TRIVA, textes };
}

export function creerEcranVerrouille(
  echelle: number,
  options?: OptionsVerrou,
  canvas?: HTMLCanvasElement,
): Surface & { readonly zones: ZonesVerrou } {
  const surface = preparerSurface(TAILLE_ECRAN, echelle, canvas);
  return { ...surface, zones: dessinerEcranVerrouille(surface.ctx, options) };
}

export function creerEcranAccueil(
  echelle: number,
  options?: OptionsAccueil,
  canvas?: HTMLCanvasElement,
): Surface & { readonly zones: ZonesAccueil } {
  const surface = preparerSurface(TAILLE_ECRAN, echelle, canvas);
  return { ...surface, zones: dessinerEcranAccueil(surface.ctx, options) };
}
