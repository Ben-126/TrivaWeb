/** Écran verrouillé et écran d'accueil de l'iPhone, mêmes dimensions que l'écran de Triva. */
import {
  disque, ecrire, mesurer, police, preparerSurface, rectangle,
  type Contexte, type Rect, type Surface, type TexteDessine,
} from './commun';
import { PHRASES_DU_FILM } from '../contenu';
import { TAILLE_ECRAN } from './ecranTriva';
import { barreDEtat, verre } from './ecranTrivaHabillage';
import { APPAREIL_PHOTO, APPS, dessinerTuile, DOCK, ecrireNom, LAMPE } from './ecransIphoneIcones';
import { cadenas, dessiner, icone, iconeTriva } from './icones';

const HEURE = '09:41';
const DATE = 'mercredi 9 septembre';
const RECHERCHER = 'Rechercher';
/** Dynamic Island : une pièce noire et sa caméra, à peine plus claires que l'écran éteint. */
export const ILOT: Rect = { x: 138, y: 14, l: 126, h: 37 };
const COULEURS_ILOT = { fond: '#0f0f11', lentille: '#17181d', iris: '#1f2430' } as const;
const LENTILLE = { depuisLaDroite: 18.5, rayon: 6.2, iris: 2.6 } as const;
const ICONE = { cote: 62, colonnes: 4, x: 29, y: 92, pasX: 94, pasY: 100 } as const;
/** La place de Triva : deuxième rangée, deuxième colonne, comme sur le storyboard. */
const PLACE_TRIVA = { colonne: 1, rangee: 1 } as const;
const DOCK_PLACE = { x: 14, y: 758, l: 374, h: 96, rayon: 36, yIcones: 775, fond: '#121213' } as const;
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

const caseIcone = (colonne: number, rangee: number): Rect => ({
  x: ICONE.x + colonne * ICONE.pasX,
  y: ICONE.y + rangee * ICONE.pasY,
  l: ICONE.cote,
  h: ICONE.cote,
});

/** La capsule « Rechercher », au-dessus du dock. */
function dessinerRecherche(ctx: Contexte, textes: TexteDessine[]): void {
  const fonte = police(13, 500);
  const [loupe, espace, marge] = [11, 5, 12];
  const texte = mesurer(ctx, RECHERCHER, fonte);
  const largeur = 2 * marge + loupe + espace + texte;
  const place = { x: (TAILLE_ECRAN.largeur - largeur) / 2, y: 716, l: largeur, h: 30 };
  verre(ctx, place, 15, DOCK_PLACE.fond);
  icone(ctx, 'loupe', { x: place.x + marge + loupe / 2, y: place.y + 15 }, loupe, '#fff');
  ecrire(ctx, textes, RECHERCHER, { fonte, couleur: '#fff', interligne: 18 }, { x: place.x + marge + loupe + espace, y: place.y + 6, largeurMax: texte + 1 });
}

export function dessinerEcranAccueil(ctx: Contexte, options: OptionsAccueil = {}): ZonesAccueil {
  const textes: TexteDessine[] = [];
  fondNoir(ctx, options.ilot ?? true);
  barreDEtat(ctx, textes);
  APPS.forEach((rangee, r) => rangee.forEach((app, colonne) => {
    if (!app) return;
    const place = caseIcone(colonne, r);
    dessinerTuile(ctx, place, app.dessin);
    ecrireNom(ctx, textes, app.nom, place, ICONE.pasX);
  }));
  const triva = caseIcone(PLACE_TRIVA.colonne, PLACE_TRIVA.rangee);
  if (options.avecIcone ?? true) {
    iconeTriva(ctx, triva);
    ecrireNom(ctx, textes, PHRASES_DU_FILM.nom, triva, ICONE.pasX);
  }
  dessinerRecherche(ctx, textes);
  const { rayon, yIcones, fond, ...dock } = DOCK_PLACE;
  verre(ctx, dock, rayon, fond);
  DOCK.forEach((dessin, colonne) => dessinerTuile(ctx, { ...caseIcone(colonne, 0), y: yIcones }, dessin));
  return { icone: triva, textes };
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
