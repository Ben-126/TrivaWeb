/** Icônes au trait, proches des symboles de l'app, et logo de Triva (triva-appicon-clair.svg). */
import { disque, rectangle, type Contexte, type Rect } from './commun';

/** Chaque tracé tient dans un carré de 24 x 24. */
const TRACES = {
  compose: 'M20 12v6a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3h6M10 14l1-4 8.5-8.5 3 3L14 13z',
  trombone: 'M19 10l-8.5 8.5a4 4 0 0 1-5.6-5.6l9-9a2.7 2.7 0 0 1 3.8 3.8l-9 9a1.3 1.3 0 0 1-1.9-1.9l8-8',
  loupe: 'M16 10a6.5 6.5 0 1 1-13 0 6.5 6.5 0 1 1 13 0zM14.5 14.5L21 21',
  loupeTexte: 'M17 10a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0zM15 15.5L22 22M6 8.5h7M6 12h5',
  micro: 'M9 6a3 3 0 0 1 6 0v6a3 3 0 0 1-6 0zM5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3.5M8.5 21.5h7',
  journal: 'M7 4h14v13a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V8h4v9M11 8h6M11 12h6M11 16h6',
  horloge: 'M21.5 12a9.5 9.5 0 1 1-19 0 9.5 9.5 0 1 1 19 0zM12 6.5V12H7.5',
  etoile: 'M12 2.5l2.8 6.1 6.7.7-5 4.5 1.4 6.6-5.9-3.4-5.9 3.4 1.4-6.6-5-4.5 6.7-.7z',
  engrenage:
    'M10.3 2h3.4l.5 3 1.7.8 2.6-1.800 2.4 2.400-1.800 2.600.8 1.700 3 .5v3.4l-3 .5-.8 1.700 1.800 2.600-2.400 2.400-2.600-1.800-1.700.8-.5 3h-3.4l-.5-3-1.700-.8-2.600 1.800-2.400-2.400 1.800-2.600-.8-1.700-3-.5v-3.4l3-.5.8-1.700-1.800-2.600 2.400-2.400 2.600 1.800 1.700-.8zM15.200 12a3.2 3.2 0 1 1-6.4 0 3.2 3.2 0 1 1 6.400 0z',
  copier: 'M9 8h11v13H9zM5 16H4V3h11v2',
  partager: 'M12 15V3M8 7l4-4 4 4M7 10H5v11h14V10h-2',
  ecouter: 'M3 9h4l5-4v14l-5-4H3zM16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11',
  chevronHaut: 'M4 15l8-8 8 8',
} as const;

export type Icone = keyof typeof TRACES;

export function icone(
  ctx: Contexte,
  nom: Icone,
  centre: { readonly x: number; readonly y: number },
  taille: number,
  couleur: string,
  plein = false,
): void {
  const trace = new Path2D(TRACES[nom]);
  ctx.save();
  ctx.translate(centre.x - taille / 2, centre.y - taille / 2);
  ctx.scale(taille / 24, taille / 24);
  ctx.lineWidth = 1.8;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = couleur;
  if (plein) {
    ctx.fillStyle = couleur;
    ctx.fill(trace, 'evenodd');
  }
  ctx.stroke(trace);
  ctx.restore();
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

const LOGO = { bleu: '#007AFF', reflet: '#7FB8FF', fond: '#FFFFFF' } as const;

function barreInclinee(ctx: Contexte, r: Rect, couleur: string): void {
  ctx.save();
  ctx.translate(120, 122);
  ctx.rotate(-Math.PI / 4);
  ctx.translate(-120, -122);
  rectangle(ctx, r, couleur, Math.min(r.l, r.h) / 2);
  ctx.restore();
}

/** L'icône de l'app, reprise forme pour forme du SVG (boîte de 160). */
export function iconeTriva(ctx: Contexte, cadre: Rect): void {
  rectangle(ctx, cadre, LOGO.fond, cadre.l * 0.225);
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

/** Points de réseau, Wi-Fi et batterie en charge, comme sur la capture. */
export function temoinsDEtat(ctx: Contexte, droite: number, milieu: number): void {
  for (let i = 0; i < 4; i++) disque(ctx, droite - 66 + i * 5.5, milieu + 5, 1.6, '#4a4a4a');
  ctx.strokeStyle = '#fff';
  ctx.lineCap = 'butt';
  ctx.lineWidth = 2.6;
  for (const rayon of [3, 7.5, 12]) {
    ctx.beginPath();
    ctx.arc(droite - 34, milieu + 6, rayon, -Math.PI * 0.75, -Math.PI * 0.25);
    ctx.stroke();
  }
  rectangle(ctx, { x: droite - 25, y: milieu - 7, l: 26, h: 13 }, '#30d158', 4);
  rectangle(ctx, { x: droite + 2, y: milieu - 3, l: 2, h: 5 }, '#30d158', 1);
  ctx.fillStyle = '#10401f';
  ctx.fill(new Path2D(`M${droite - 11} ${milieu - 7}l-6 8h4l-2 6 7-9h-4z`));
}
