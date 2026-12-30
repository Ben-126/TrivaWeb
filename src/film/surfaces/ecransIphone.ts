/** Écran verrouillé et écran d'accueil de l'iPhone, mêmes dimensions que l'écran de Triva. */
import {
  disque, ecrire, police, preparerSurface, rectangle,
  type Contexte, type Rect, type Surface, type TexteDessine,
} from './commun';
import { PHRASES_DU_FILM } from '../contenu';
import { TAILLE_ECRAN } from './ecranTriva';
import { cadenas, icone, iconeTriva, temoinsDEtat } from './icones';

const HEURE_VERROU = '9:41';
const HEURE_ACCUEIL = '09:41';
const ILOT: Rect = { x: 138, y: 14, l: 126, h: 37 };
const ICONE = { cote: 62, rayon: 14, colonnes: 4, rangees: 5, x: 29, y: 92, pasX: 94, pasY: 100 } as const;
/** La place de Triva : deuxième rangée, deuxième colonne, comme sur le storyboard. */
const PLACE_TRIVA = { colonne: 1, rangee: 1 } as const;
const GRIS_ICONE = '#1c1c1e';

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
  if (ilot) rectangle(ctx, ILOT, '#111113', 19);
}

export function dessinerEcranVerrouille(ctx: Contexte, options: OptionsVerrou = {}): ZonesVerrou {
  const textes: TexteDessine[] = [];
  const centre = TAILLE_ECRAN.largeur / 2;
  const d = options.decalage ?? 0;
  fondNoir(ctx, options.ilot ?? true);
  const zoneCadenas = { x: centre - 12, y: 84, l: 24, h: 24 };
  cadenas(ctx, zoneCadenas.x, zoneCadenas.y, zoneCadenas.l, '#fff');
  const heure = ecrire(ctx, textes, HEURE_VERROU,
    { fonte: police(96, 600), couleur: '#fff', interligne: 108 },
    { x: centre, y: 122, largeurMax: 360, aligne: 'centre' });
  icone(ctx, 'chevronHaut', { x: centre, y: 772 + d }, 24, '#fff');
  const [debut, fin] = couperIndication();
  const style = { fonte: police(17, 500), couleur: '#fff', interligne: 22 };
  const place = { x: centre, largeurMax: 340, aligne: 'centre' } as const;
  ecrire(ctx, textes, debut, style, { ...place, y: 790 + d });
  ecrire(ctx, textes, fin, style, { ...place, y: 812 + d });
  const barre = { x: centre - 72, y: 858, l: 144, h: 5 };
  rectangle(ctx, barre, '#fff', 3);
  return { cadenas: zoneCadenas, heure, indication: { x: 31, y: 760 + d, l: 340, h: 74 }, barre, textes };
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

export function dessinerEcranAccueil(ctx: Contexte, options: OptionsAccueil = {}): ZonesAccueil {
  const textes: TexteDessine[] = [];
  fondNoir(ctx, options.ilot ?? true);
  ecrire(ctx, textes, HEURE_ACCUEIL, { fonte: police(17, 600), couleur: '#fff', interligne: 22 },
    { x: 80, y: 21, largeurMax: 90, aligne: 'centre' });
  temoinsDEtat(ctx, 358, 32);
  const triva = caseIcone(PLACE_TRIVA.colonne, PLACE_TRIVA.rangee);
  for (let rangee = 0; rangee < ICONE.rangees; rangee++) {
    for (let colonne = 0; colonne < ICONE.colonnes; colonne++) {
      if (colonne === PLACE_TRIVA.colonne && rangee === PLACE_TRIVA.rangee) continue;
      rectangle(ctx, caseIcone(colonne, rangee), GRIS_ICONE, ICONE.rayon);
    }
  }
  if (options.avecIcone ?? true) {
    iconeTriva(ctx, triva);
    ecrire(ctx, textes, PHRASES_DU_FILM.nom, { fonte: police(12, 500), couleur: '#fff', interligne: 16 },
      { x: triva.x + triva.l / 2, y: triva.y + triva.h + 6, largeurMax: ICONE.pasX, aligne: 'centre' });
  }
  rectangle(ctx, { x: 14, y: 758, l: 374, h: 96 }, '#0f0f10', 34);
  for (let colonne = 0; colonne < ICONE.colonnes; colonne++) {
    rectangle(ctx, { ...caseIcone(colonne, 0), y: 775 }, GRIS_ICONE, ICONE.rayon);
  }
  for (let i = 0; i < 3; i++) disque(ctx, 189 + i * 12, 734, 3, i === 0 ? '#fff' : '#48484a');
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
