/**
 * L'écran de réponse de Triva en sombre, 402 x 874 pt, refait d'après atelier/FICHE-ECRAN.md.
 * « porte » : question, réponse, citations, sources. « iphone » : le reste de l'app en plus.
 * La question et la réponse sont à la même place dans les deux modes (à défilement égal).
 */
import { REPONSE, type Source } from '../contenu';
import {
  couper, ecrire, mesurer, paragraphe, police, preparerSurface, basDe,
  type Contexte, type Rect, type Surface, type TexteDessine,
} from './commun';
import { ecrireReponse, mettreEnPageReponse, CORPS, type MiseEnPageReponse } from './ecranTrivaTexte';
import { ACCENT, barresDuBas, enTete, verre } from './ecranTrivaHabillage';
import { icone } from './icones';

export const TAILLE_ECRAN = { largeur: 402, hauteur: 874 } as const;
/** Zone où défile la conversation dans l'iPhone, entre l'en-tête et la barre de saisie. */
export const FIL_VISIBLE: Rect = { x: 0, y: 246.3, l: 402, h: 470.7 };

const HAUT_DU_FIL = 270.3;
const HAUTEUR_BULLE = 52.4;
const FONDU = 24;
const MARGE_BAS_FIL = 20;
const CARTE = { x: 20, l: 362, marge: 16 } as const;
const TEXTE_X = CARTE.x + CARTE.marge;
const TEXTE_L = CARTE.l - 2 * CARTE.marge;
const TITRE_X = TEXTE_X + 24;
const LEGENDE = { fonte: police(12), couleur: 'rgba(255, 255, 255, 0.8)', interligne: 16 } as const;
const AVERTISSEMENT =
  'Réponse générée par IA. Elle peut contenir des erreurs\u00a0: vérifie les sources. Pas un avis médical, juridique ou financier.';
const LICENCE = { avant: 'Wikipédia · ', lien: 'CC BY-SA 4.0' } as const;

export type ModeEcran = 'porte' | 'iphone';

export interface OptionsEcran {
  readonly mode: ModeEcran;
  /** Écriture de la réponse, de 0 à 1 (1 par défaut). */
  readonly progression?: number;
  /** Défilement de la conversation, de 0 (question en haut) à 1 (bas de la carte). */
  readonly defilement?: number;
  /** Affiche les sources ; par défaut quand la réponse est entièrement écrite. */
  readonly sources?: boolean;
  /** Affiche les [n] ; faux pour laisser la place aux fils bleus. */
  readonly citations?: boolean;
}

/** Rectangles en points, défilement compris. */
export interface ZonesEcran {
  readonly question: Rect;
  readonly carte: Rect;
  readonly phrases: readonly (readonly Rect[])[];
  readonly citations: readonly Rect[];
  readonly sources: readonly Rect[];
  /** Points de conversation cachés sous la barre de saisie quand le défilement vaut 0. */
  readonly depassement: number;
  readonly textes: readonly TexteDessine[];
}

interface Plan {
  readonly bulle: Rect;
  readonly reponse: MiseEnPageReponse;
  readonly yReponse: number;
  readonly yAvertissement: number;
  readonly yEnTeteSources: number;
  readonly sources: readonly Rect[];
  readonly yActions: number;
  readonly basCarte: number;
}

const borner = (v: number): number => Math.min(1, Math.max(0, v));
const hauteurSource = (s: Source): number => (s.numero === 1 ? 54 : 38);

function planifier(ctx: Contexte): Plan {
  const largeurQuestion = mesurer(ctx, REPONSE.question, CORPS.fonte) + 32;
  const bulle = { x: 382 - largeurQuestion, y: HAUT_DU_FIL, l: largeurQuestion, h: HAUTEUR_BULLE };
  const yReponse = bulle.y + bulle.h + 16 + CARTE.marge;
  const reponse = mettreEnPageReponse(ctx, TEXTE_X, yReponse, TEXTE_L);
  const yAvertissement = yReponse + reponse.lignes * CORPS.interligne + 12;
  const lignesAvis = couper(ctx, AVERTISSEMENT, LEGENDE.fonte, TEXTE_L).length;
  const yEnTeteSources = yAvertissement + lignesAvis * LEGENDE.interligne + 12;
  let y = yEnTeteSources + 13 + 8;
  const sources = REPONSE.sources.map((s) => {
    const rect = { x: TEXTE_X, y, l: TEXTE_L, h: hauteurSource(s) };
    y += rect.h + 12;
    return rect;
  });
  return { bulle, reponse, yReponse, yAvertissement, yEnTeteSources, sources, yActions: y, basCarte: y + 44 + 8 };
}

function dessinerSource(ctx: Contexte, journal: TexteDessine[], source: Source, r: Rect): void {
  const fort = { fonte: police(13, 500), couleur: '#fff', interligne: 18 };
  const place = { x: TITRE_X, largeurMax: r.x + r.l - TITRE_X };
  ecrire(ctx, journal, String(source.numero), { ...fort, couleur: ACCENT }, { x: r.x, y: r.y, largeurMax: 16 });
  ecrire(ctx, journal, source.titre, fort, { ...place, y: r.y });
  ecrire(ctx, journal, source.domaine, LEGENDE, { ...place, y: r.y + 22 });
  if (source.numero !== 1) return;
  const avant = ecrire(ctx, journal, LICENCE.avant, LEGENDE, { ...place, y: r.y + 38 });
  ecrire(ctx, journal, LICENCE.lien, { ...LEGENDE, couleur: ACCENT }, { ...place, x: avant.x + avant.l, y: r.y + 38 });
}

function dessinerSources(ctx: Contexte, journal: TexteDessine[], plan: Plan): void {
  const style = { fonte: police(11, 500), couleur: 'rgba(235, 235, 245, 0.3)', interligne: 13 };
  let x = TEXTE_X;
  for (const lettre of 'SOURCES') {
    const r = ecrire(ctx, journal, lettre, style, { x, y: plan.yEnTeteSources, largeurMax: 12 });
    x += r.l + 1.5;
  }
  REPONSE.sources.forEach((source, i) => {
    const rect = plan.sources[i];
    if (rect) dessinerSource(ctx, journal, source, rect);
  });
}

function dessinerActions(ctx: Contexte, y: number): void {
  const gris = '#6d6d6d';
  (['copier', 'partager', 'ecouter'] as const).forEach((nom, i) => {
    icone(ctx, nom, { x: TEXTE_X + 22 + i * 48, y: y + 22 }, 20, gris);
  });
  icone(ctx, 'etoile', { x: TEXTE_X + TEXTE_L - 22, y: y + 22 }, 20, gris);
}

function dessinerFil(
  ctx: Contexte,
  journal: TexteDessine[],
  plan: Plan,
  options: Required<OptionsEcran>,
): Rect {
  verre(ctx, plan.bulle, 20, '#1c2e3d');
  ecrire(ctx, journal, REPONSE.question, CORPS, { x: plan.bulle.x + 16, y: plan.bulle.y + (HAUTEUR_BULLE - CORPS.interligne) / 2 + 0.7, largeurMax: 322 });
  const bas = options.mode === 'iphone' ? plan.basCarte : basDe(plan.sources, plan.yActions) + CARTE.marge;
  const haut = plan.yReponse - CARTE.marge;
  const carte = { x: CARTE.x, y: haut, l: CARTE.l, h: bas - haut };
  verre(ctx, carte, 20);
  ecrireReponse(ctx, journal, plan.reponse, { x: TEXTE_X, y: plan.yReponse, largeurMax: TEXTE_L }, options);
  if (options.sources) dessinerSources(ctx, journal, plan);
  if (options.mode === 'iphone' && options.progression >= 1) {
    paragraphe(ctx, journal, AVERTISSEMENT, LEGENDE, { x: TEXTE_X, y: plan.yAvertissement, largeurMax: TEXTE_L });
    dessinerActions(ctx, plan.yActions);
  }
  return carte;
}

/** Seul fondu permis : au bord haut d'une conversation qui a défilé. */
function fonduHaut(ctx: Contexte): void {
  const y = FIL_VISIBLE.y;
  const degrade = ctx.createLinearGradient(0, y, 0, y + FONDU);
  degrade.addColorStop(0, '#000');
  degrade.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = degrade;
  ctx.fillRect(0, y, TAILLE_ECRAN.largeur, FONDU);
}

/** Dessine l'écran dans un contexte déjà exprimé en points (402 x 874). */
export function dessinerEcranTriva(ctx: Contexte, demande: OptionsEcran): ZonesEcran {
  const progression = borner(demande.progression ?? 1);
  const options: Required<OptionsEcran> = {
    mode: demande.mode,
    progression,
    defilement: borner(demande.defilement ?? 0),
    sources: demande.sources ?? progression >= 1,
    citations: demande.citations ?? true,
  };
  const textes: TexteDessine[] = [];
  const plan = planifier(ctx);
  const basVisible = FIL_VISIBLE.y + FIL_VISIBLE.h;
  const course = Math.max(0, plan.basCarte + MARGE_BAS_FIL - basVisible);
  const monte = course * options.defilement;
  const iphone = options.mode === 'iphone';

  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, TAILLE_ECRAN.largeur, TAILLE_ECRAN.hauteur);
  ctx.save();
  if (iphone) {
    ctx.beginPath();
    ctx.rect(FIL_VISIBLE.x, FIL_VISIBLE.y, FIL_VISIBLE.l, FIL_VISIBLE.h);
    ctx.clip();
  }
  ctx.translate(0, -monte);
  const carte = dessinerFil(ctx, textes, plan, options);
  ctx.restore();
  if (iphone) {
    if (monte > 0) fonduHaut(ctx);
    enTete(ctx, textes);
    barresDuBas(ctx, textes);
  }

  const monter = (r: Rect): Rect => ({ ...r, y: r.y - monte });
  return {
    question: monter(plan.bulle),
    carte: monter(carte),
    phrases: plan.reponse.phrases.map((lignes) => lignes.map(monter)),
    citations: plan.reponse.citations.map(monter),
    sources: plan.sources.map(monter),
    depassement: Math.max(0, plan.basCarte - basVisible),
    textes,
  };
}

/** Crée (ou réutilise) un canvas à `echelle` pixels par point et y dessine l'écran. */
export function creerEcranTriva(
  options: OptionsEcran,
  echelle: number,
  canvas?: HTMLCanvasElement,
): Surface & { readonly zones: ZonesEcran } {
  const surface = preparerSurface(TAILLE_ECRAN, echelle, canvas);
  return { ...surface, zones: dessinerEcranTriva(surface.ctx, options) };
}
