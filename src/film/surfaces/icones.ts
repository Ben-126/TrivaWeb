/** Icônes au trait, proches des symboles de l'app, et logo de Triva (triva-appicon-sombre.svg). */
import { disque, rectangle, type Contexte, type Rect } from './commun';

/** Une icône : un trait, des aplats, ou les deux. Chaque tracé tient à peu près dans un carré de 24 x 24. */
interface Dessin {
  readonly trait?: string;
  readonly epaisseur?: number;
  /** Trait plus fort ou plus fin que l'autre (manche de la loupe, lignes de texte). */
  readonly second?: { readonly trait: string; readonly epaisseur: number };
  readonly aplat?: string;
  /** Forme quand l'icône est demandée pleine. */
  readonly pleine?: string;
}

/** Relevées au tiers de point près sur les captures de l'app (atelier/outils/comparer-ecran.mjs). */
const DESSINS = {
  compose: { trait: 'M15.76 4.17H6.89A4.8 4.8 0 0 0 2.09 8.97V17.11A4.8 4.8 0 0 0 6.89 21.91H15.13A4.8 4.8 0 0 0 19.93 17.11V8.24', epaisseur: 1.92, aplat: 'M19.83 2.92L21.29 4.38L10.96 14.71L8.56 15.55L9.5 13.25ZM21.03 2.09A1.1 1.1 0 1 1 23.22 2.09A1.1 1.1 0 1 1 21.03 2.09Z' },
  trombone: { trait: 'M19.32 12.86L11.95 20.23A5.2 5.2 0 0 1 4.61 12.89L14.33 3.13A3.72 3.72 0 0 1 19.58 8.39L9.88 18.1A1.92 1.92 0 0 1 7.16 15.38L14.34 8.22', epaisseur: 1.56 },
  loupe: { trait: 'M17.9 9.85A8 8 0 1 1 1.9 9.85A8 8 0 1 1 17.9 9.85Z', epaisseur: 2.2, second: { trait: 'M15.9 15.85L21.6 21.6', epaisseur: 2.9 } },
  loupeTexte: { trait: 'M17.34 10.26A7.2 7.2 0 1 1 2.94 10.26A7.2 7.2 0 1 1 17.34 10.26ZM7.2 9H13.08M7.2 11.64H11.28', epaisseur: 1.75, second: { trait: 'M15.6 15.96L20.52 20.82', epaisseur: 2.3 } },
  micro: { trait: 'M9.12 4.92A2.88 2.88 0 0 1 14.88 4.92V11.88A2.88 2.88 0 0 1 9.12 11.88ZM5.58 9.84V11.64A6.42 6.42 0 0 0 18.42 11.64V9.84M12 18.06V21.84M7.56 21.84H16.44', epaisseur: 1.5 },
  journal: { aplat: 'M7.25 0H21.6A3 3 0 0 1 24.6 3V21A3 3 0 0 1 21.6 24H3.4A3.2 3.2 0 0 0 4.25 21.8V3A3 3 0 0 1 7.25 0ZM2.25 8.65V21A1.5 1.5 0 0 1 -0.75 21V11.4A2.8 2.8 0 0 1 2.25 8.65ZM8.8 5.3H20A0.65 0.65 0 0 1 20 6.6H8.8A0.65 0.65 0 0 1 8.8 5.3ZM8.8 9.2H20A0.65 0.65 0 0 1 20 10.5H8.8A0.65 0.65 0 0 1 8.8 9.2ZM15.8 13.2H20A0.65 0.65 0 0 1 20 14.5H15.8A0.65 0.65 0 0 1 15.8 13.2ZM15.8 17.2H20A0.65 0.65 0 0 1 20 18.5H15.8A0.65 0.65 0 0 1 15.8 17.2ZM9.65 13.15H12.25A1.5 1.5 0 0 1 13.75 14.65V17.25A1.5 1.5 0 0 1 12.25 18.75H9.65A1.5 1.5 0 0 1 8.15 17.25V14.65A1.5 1.5 0 0 1 9.65 13.15Z' },
  horloge: { aplat: 'M23.7 12A11.7 11.7 0 1 1 0.3 12A11.7 11.7 0 1 1 23.7 12ZM11.07 4.9A0.78 0.78 0 0 1 12.63 4.9V12.55A0.78 0.78 0 0 1 11.85 13.33H6.1A0.78 0.78 0 0 1 6.1 11.77H11.07Z' },
  etoile: { trait: 'M12 1.75L14.5 9.35L22.6 9.35L16.1 14.26L18.6 21.85L12 17.26L5.4 21.85L7.8 14.26L1.3 9.35L9.5 9.35Z', epaisseur: 1.55, pleine: 'M12 0.76L15.33 8.28L23.84 8.65L17.43 14.39L19.4 22.84L12 18.4L4.6 22.84L6.7 14.39L0.16 8.65L8.73 8.28Z' },
  engrenage: { aplat: 'M19.96 9.01L22.99 9.37Q23.72 9.44 23.87 10.21L23.87 13.79Q23.72 14.56 22.99 14.63L19.96 14.99L19.74 15.51L21.63 17.91Q22.1 18.48 21.66 19.12L19.12 21.66Q18.48 22.1 17.91 21.63L15.51 19.74L14.99 19.96L14.63 22.99Q14.56 23.72 13.79 23.87L10.21 23.87Q9.44 23.72 9.37 22.99L9.01 19.96L8.49 19.74L6.09 21.63Q5.52 22.1 4.88 21.66L2.34 19.12Q1.9 18.48 2.37 17.91L4.26 15.51L4.04 14.99L1.01 14.63Q0.28 14.56 0.13 13.79L0.13 10.21Q0.28 9.44 1.01 9.37L4.04 9.01L4.26 8.49L2.37 6.09Q1.9 5.52 2.34 4.88L4.88 2.34Q5.52 1.9 6.09 2.37L8.49 4.26L9.01 4.04L9.37 1.01Q9.44 0.28 10.21 0.13L13.79 0.13Q14.56 0.28 14.63 1.01L14.99 4.04L15.51 4.26L17.91 2.37Q18.48 1.9 19.12 2.34L21.66 4.88Q22.1 5.52 21.63 6.09L19.74 8.49ZM16 12A4 4 0 1 1 8 12A4 4 0 1 1 16 12Z' },
  copier: { trait: 'M2.8 6.3A1.8 1.8 0 0 1 4.6 5.2L10.2 5.2L16.7 11.8L16.7 22A1.8 1.8 0 0 1 15.1 23.6L4.4 23.6A1.8 1.8 0 0 1 2.8 22ZM9.2 5.4L9.2 12A0.84 0.84 0 0 0 10 12.8L16.6 12.8M7.6 4L7.6 1.8A1.8 1.8 0 0 1 9.2 0L15 0L21.6 6.6L21.6 17A1.8 1.8 0 0 1 20 18.6L17.8 18.6M15.2 0.2L15.2 6.2A0.84 0.84 0 0 0 16 7L21.4 7', epaisseur: 1.55 },
  partager: { trait: 'M9 8.4L7.4 8.4A3.36 3.36 0 0 0 4 11.8L4 19.4A3.36 3.36 0 0 0 7.4 22.8L16.6 22.8A3.36 3.36 0 0 0 20 19.4L20 11.8A3.36 3.36 0 0 0 16.6 8.4L15 8.4M12 15.4L12 2M8.7 5.3L12 2L15.4 5.3', epaisseur: 1.55 },
  ecouter: { trait: 'M1.6 9.2A1.08 1.08 0 0 1 2.6 8.3L6.2 8.3L11.4 3.7A0.48 0.48 0 0 1 12.1 4L12.1 19.2A0.48 0.48 0 0 1 11.4 19.5L6.2 14.9L2.6 14.9A1.08 1.08 0 0 1 1.6 14ZM16.6 7.9A5.4 5.4 0 0 1 16.6 15.4M20.2 5.3A10.2 10.2 0 0 1 20.2 17.9', epaisseur: 1.55 },
  chevronHaut: { trait: 'M4 15l8-8 8 8', epaisseur: 1.8 },
} as const satisfies Readonly<Record<string, Dessin>>;

export type Icone = keyof typeof DESSINS;
const ARRONDI_PLEIN = 1.2; // adoucit les pointes d'une forme pleine

/** Dessine une icône dans un carré de `taille` points. */
export function dessiner(ctx: Contexte, dessin: Dessin, centre: { readonly x: number; readonly y: number }, taille: number, couleur: string, plein = false): void {
  ctx.save();
  ctx.translate(centre.x - taille / 2, centre.y - taille / 2);
  ctx.scale(taille / 24, taille / 24);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = couleur;
  ctx.fillStyle = couleur;
  const tracer = (trait: string, epaisseur: number): void => {
    ctx.lineWidth = epaisseur;
    ctx.stroke(new Path2D(trait));
  };
  if (plein && dessin.pleine) {
    ctx.fill(new Path2D(dessin.pleine));
    tracer(dessin.pleine, ARRONDI_PLEIN);
  } else {
    if (dessin.aplat) ctx.fill(new Path2D(dessin.aplat), 'evenodd');
    if (dessin.trait) tracer(dessin.trait, dessin.epaisseur ?? 1.8);
    if (dessin.second) tracer(dessin.second.trait, dessin.second.epaisseur);
  }
  ctx.restore();
}

export function icone(
  ctx: Contexte,
  nom: Icone,
  centre: { readonly x: number; readonly y: number },
  taille: number,
  couleur: string,
  plein = false,
): void {
  dessiner(ctx, DESSINS[nom], centre, taille, couleur, plein);
}

export function cadenas(ctx: Contexte, x: number, y: number, taille: number, couleur: string): void {
  const u = taille / 16;
  ctx.beginPath();
  ctx.arc(x + 8 * u, y + 5.5 * u, 3.6 * u, Math.PI, 0);
  ctx.lineTo(x + 11.6 * u, y + 8 * u);
  ctx.moveTo(x + 4.4 * u, y + 8 * u);
  ctx.lineTo(x + 4.4 * u, y + 5.5 * u);
  ctx.strokeStyle = couleur;
  ctx.lineWidth = 1.8 * u;
  ctx.stroke();
  rectangle(ctx, { x: x + 2 * u, y: y + 7 * u, l: 12 * u, h: 9 * u }, couleur, 2 * u);
}

const LOGO = { bleu: '#0A84FF', reflet: '#5AAAFF' } as const;

function barreInclinee(ctx: Contexte, r: Rect, couleur: string): void {
  ctx.save();
  ctx.translate(120, 122);
  ctx.rotate(-Math.PI / 4);
  ctx.translate(-120, -122);
  rectangle(ctx, r, couleur, Math.min(r.l, r.h) / 2);
  ctx.restore();
}

/** Le logo de l'icône sombre, repris forme pour forme du SVG (boîte de 160), sans son fond noir. */
export function logoTriva(ctx: Contexte, cadre: Rect): void {
  ctx.save();
  ctx.translate(cadre.x, cadre.y);
  ctx.scale(cadre.l / 160, cadre.h / 160);
  ctx.translate(80, 80);
  ctx.scale(0.62, 0.62);
  ctx.translate(-83.5, -83.5);
  ctx.beginPath();
  ctx.arc(66, 66, 47, 0, Math.PI * 2);
  ctx.strokeStyle = LOGO.bleu;
  ctx.lineWidth = 14;
  ctx.stroke();
  barreInclinee(ctx, { x: 112, y: 87, l: 16, h: 61 }, LOGO.bleu);
  barreInclinee(ctx, { x: 113, y: 118, l: 35, h: 14 }, LOGO.bleu);
  barreInclinee(ctx, { x: 113, y: 134, l: 29, h: 14 }, LOGO.bleu);
  ctx.strokeStyle = LOGO.reflet;
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.stroke(new Path2D('M32 66 A34 34 0 0 1 40.5 43.6'));
  barreInclinee(ctx, { x: 115, y: 104, l: 4, h: 32 }, LOGO.reflet);
  ctx.restore();
}

const VERT_BATTERIE = '#34c759';
const RESEAU_ABSENT = 'rgb(255 255 255 / 0.259)'; // #424242 sur le noir de l'app
const ECLAIR = 'M15.33 -0.17L8.42 7.83L12.83 8.00L10.92 13.83L18.50 5.50L14.17 5.33Z';

/** Points de réseau, Wi-Fi et batterie en charge, comme sur la capture. droite : 1,3 point avant le bord droit de la batterie. fond : ce qu'on voit autour de l'éclair. */
export function temoinsDEtat(ctx: Contexte, droite: number, milieu: number, fond = '#000'): void {
  ctx.save();
  ctx.translate(droite - 25, milieu - 6.7);
  for (let i = 0; i < 4; i++) disque(ctx, -54.3 + i * 5.65, 12.7, 1.72, RESEAU_ABSENT);
  ctx.strokeStyle = '#fff';
  ctx.fillStyle = '#fff';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.lineWidth = 2.6;
  for (const { rayon, y, angle } of [{ rayon: 11.25, y: 12.5, angle: 0.82 }, { rayon: 6.65, y: 12.95, angle: 0.77 }]) {
    ctx.beginPath();
    ctx.arc(-17.7, y, rayon, -Math.PI / 2 - angle, -Math.PI / 2 + angle);
    ctx.stroke();
  }
  ctx.lineWidth = 1;
  const pied = new Path2D('M-19.95 11.3Q-17.7 9.5 -15.45 11.3L-17.7 13.4Z');
  ctx.fill(pied);
  ctx.stroke(pied);
  rectangle(ctx, { x: 0, y: 0, l: 26.3, h: 13.7 }, VERT_BATTERIE, 4.2);
  ctx.fill(new Path2D('M27 4.3a2.6 2.6 0 0 1 0 5z'));
  const eclair = new Path2D(ECLAIR);
  ctx.strokeStyle = fond;
  ctx.lineWidth = 2.6;
  ctx.stroke(eclair);
  ctx.fillStyle = '#808080';
  ctx.strokeStyle = '#808080';
  ctx.lineWidth = 0.6;
  ctx.fill(eclair);
  ctx.stroke(eclair);
  ctx.restore();
}
