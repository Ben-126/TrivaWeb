/** Les icônes du dock et les boutons du verrou : des dessins à nous, sans marque ni logo. */
import { disque, type Contexte, type Rect } from './commun';
import { dessinerTuile } from './accueilVerre';
import type { dessiner } from './icones';

type Dessin = Parameters<typeof dessiner>[1];
export type Teintes = readonly [haut: string, bas: string];

const ROND = (x: number, y: number, r: number): string => `M${x + r} ${y}a${r} ${r} 0 1 1 ${-2 * r} 0a${r} ${r} 0 1 1 ${2 * r} 0z`;

const CAMERA: Dessin = {
  aplat: `M9.3 4.500h5.400a1.5 1.5 0 0 1 1.3.7l.9 1.500h2.300A2.6 2.6 0 0 1 21.8 9.300v7.800a2.6 2.6 0 0 1-2.6 2.600H4.800a2.6 2.6 0 0 1-2.6-2.600V9.300a2.6 2.6 0 0 1 2.6-2.600h2.300l.9-1.500a1.5 1.5 0 0 1 1.3-.7z${ROND(12, 13, 4.3)}${ROND(12, 13, 2.8)}`,
};
export const LAMPE: Dessin = { aplat: `M7.3 2.500h9.400v1.900H7.300zM7.3 5.900h9.400c0 2.4-2.1 3.2-2.1 5.300v8.800a1.5 1.5 0 0 1-1.5 1.500h-2.200a1.5 1.5 0 0 1-1.5-1.500v-8.800c0-2.1-2.1-2.9-2.1-5.300z${ROND(12, 13, 1.1)}` };
export const APPAREIL_PHOTO = CAMERA;

/** Symboles pleins, dans un carré de 24 x 24. */
const TELEPHONE = 'M7.1 3.100l1.5-.1a1.3 1.3 0 0 1 1.3.8l1.3 3.200a1.3 1.3 0 0 1-.4 1.500L9.1 9.900a12.5 12.5 0 0 0 5 5l1.4-1.700a1.3 1.3 0 0 1 1.5-.4l3.2 1.300a1.3 1.3 0 0 1 .8 1.300l-.1 1.500a4 4 0 0 1-4.3 3.900C9.5 20.2 3.8 14.5 3.2 7.400A4 4 0 0 1 7.1 3.100z';
const BULLE = 'M12 3.800c5.3 0 9.5 3.4 9.5 7.700s-4.2 7.7-9.5 7.700a11.6 11.6 0 0 1-2.7-.3c-1.1.9-2.7 1.5-4.5 1.600a.4.4 0 0 1-.3-.7c.8-.8 1.3-1.7 1.4-2.6-2.1-1.4-3.4-3.5-3.4-5.7 0-4.3 4.2-7.7 9.5-7.700z';
const NOTE = 'M20 3.600v12.300a2.9 2.5 0 1 1-1.7-2.300V7.300L10 9v9.400a2.9 2.5 0 1 1-1.7-2.300V6.200a1 1 0 0 1 .8-1l9.7-2.400a1 1 0 0 1 1.2.8z';

const VERT: Teintes = ['#66e873', '#22b03a'];
const ROSE: Teintes = ['#ff7d92', '#ee3350'];
const CADRAN: Teintes = ['#fbfbfc', '#c3c4ca'];
/** Le symbole éclaire à peine la tuile, sous lui. En traits superposés : l'ombre floue de Safari change d'un dessin à l'autre. */
const LUEUR = { descend: 1.1, traits: [{ largeur: 6.4, part: 0.045 }, { largeur: 4.6, part: 0.06 }, { largeur: 3, part: 0.08 }, { largeur: 1.5, part: 0.11 }] } as const;
const ARETE = 0.55; // points : fil clair au bord du symbole

function degrade(ctx: Contexte, haut: number, bas: number, [clair, fonce]: Teintes): CanvasGradient {
  const couleur = ctx.createLinearGradient(0, haut, 0, bas);
  couleur.addColorStop(0, clair);
  couleur.addColorStop(1, fonce);
  return couleur;
}

/** Un symbole en couleur, plus clair en haut, avec une arête fine et sa lueur sur la tuile. */
export function dessinerSymbole(ctx: Contexte, r: Rect, trace: string, part: number, teintes: Teintes): void {
  const echelle = (r.l * part) / 24;
  const forme = new Path2D(trace);
  ctx.save();
  ctx.translate(r.x + r.l / 2 - 12 * echelle, r.y + r.h / 2 - 12 * echelle);
  ctx.scale(echelle, echelle);
  ctx.save();
  ctx.translate(0, LUEUR.descend / echelle);
  ctx.lineJoin = 'round';
  ctx.strokeStyle = teintes[1];
  for (const { largeur, part: force } of LUEUR.traits) {
    ctx.globalAlpha = force;
    ctx.lineWidth = largeur / echelle;
    ctx.stroke(forme);
  }
  ctx.restore();
  ctx.fillStyle = degrade(ctx, 3, 21, teintes);
  ctx.fill(forme, 'evenodd');
  ctx.clip(forme, 'evenodd');
  ctx.lineWidth = (2 * ARETE) / echelle;
  ctx.strokeStyle = 'rgb(255 255 255 / 0.2)';
  ctx.stroke(forme);
  ctx.restore();
}

const GRADUATIONS = 12;
const AIGUILLE = { longueur: 17.2, demi: 3.5, angle: Math.PI / 5, nord: '#f0392f', sud: '#55565c', pivot: 1.7 } as const;

/** Une boussole claire : le seul bleu de l'écran reste celui de Triva. */
function dessinerBoussole(ctx: Contexte, r: Rect): void {
  const rayon = r.l * 0.395;
  ctx.save();
  ctx.translate(r.x + r.l / 2, r.y + r.h / 2);
  ctx.fillStyle = degrade(ctx, -rayon, rayon, CADRAN);
  ctx.beginPath();
  ctx.arc(0, 0, rayon, 0, 2 * Math.PI);
  ctx.fill();
  ctx.lineCap = 'round';
  for (let i = 0; i < GRADUATIONS; i++) {
    const grande = i % 3 === 0;
    ctx.save();
    ctx.rotate((i * 2 * Math.PI) / GRADUATIONS);
    ctx.lineWidth = grande ? 1.5 : 1;
    ctx.strokeStyle = grande ? '#6c6d74' : '#a2a3aa';
    ctx.beginPath();
    ctx.moveTo(0, -rayon + 2.6);
    ctx.lineTo(0, -rayon + (grande ? 5.6 : 4.8));
    ctx.stroke();
    ctx.restore();
  }
  ctx.rotate(AIGUILLE.angle);
  for (const [sens, couleur] of [[-1, AIGUILLE.nord], [1, AIGUILLE.sud]] as const) {
    ctx.fillStyle = couleur;
    ctx.fill(new Path2D(`M${-AIGUILLE.demi} 0L0 ${sens * AIGUILLE.longueur}L${AIGUILLE.demi} 0Z`));
  }
  disque(ctx, 0, 0, AIGUILLE.pivot, '#fff');
  ctx.restore();
}

/** Dans le dock, les apps n'ont pas de nom, comme sur un iPhone. */
export const DOCK: readonly ((ctx: Contexte, place: Rect) => void)[] = [
  (ctx, r) => { dessinerSymbole(ctx, r, TELEPHONE, 0.8, VERT); },
  dessinerBoussole,
  (ctx, r) => { dessinerSymbole(ctx, r, BULLE, 0.88, VERT); },
  (ctx, r) => { dessinerSymbole(ctx, r, NOTE, 0.7, ROSE); },
];

export function dessinerApp(ctx: Contexte, place: Rect, dessin: (ctx: Contexte, place: Rect) => void): void {
  dessinerTuile(ctx, place);
  dessin(ctx, place);
}
