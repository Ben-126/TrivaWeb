/** Fausses images des pages du bazar : aplats simples, sans bleu (réservé à la clé et aux citations). */
import { disque, rectangle, type Contexte, type Rect } from './commun';

export type Image = 'paysage' | 'video' | 'salade' | 'graphique' | 'echelle';

type Dessin = (ctx: Contexte, r: Rect) => void;

function triangle(ctx: Contexte, r: Rect, points: readonly [number, number][], couleur: string): void {
  ctx.beginPath();
  points.forEach(([u, v]) => ctx.lineTo(r.x + u * r.l, r.y + v * r.h));
  ctx.fillStyle = couleur;
  ctx.fill();
}

const DESSINS: Record<Image, Dessin> = {
  paysage: (ctx, r) => {
    rectangle(ctx, r, '#f4b183');
    disque(ctx, r.x + r.l * 0.72, r.y + r.h * 0.28, r.h * 0.12, '#fff1d6');
    triangle(ctx, r, [[0, 1], [0.28, 0.42], [0.62, 1]], '#7b4a3a');
    triangle(ctx, r, [[0.3, 1], [0.66, 0.55], [1, 1]], '#4a2a22');
  },
  video: (ctx, r) => {
    rectangle(ctx, r, '#1f5c4d');
    triangle(ctx, r, [[0, 1], [0, 0.72], [0.35, 0.58], [0.7, 0.78], [1, 0.66], [1, 1]], '#2e8b74');
    const cx = r.x + r.l / 2;
    const cy = r.y + r.h / 2;
    disque(ctx, cx, cy, 26, '#ffffff');
    ctx.fillStyle = '#111';
    ctx.fill(new Path2D(`M${cx - 8} ${cy - 12}l20 12-20 12z`));
  },
  salade: (ctx, r) => {
    rectangle(ctx, r, '#f1e7d3');
    const cx = r.x + r.l / 2;
    const cy = r.y + r.h / 2;
    const d = Math.min(r.l, r.h);
    disque(ctx, cx, cy, d * 0.44, '#ffffff');
    [[-0.18, -0.06, '#5b9a3c'], [0.14, -0.14, '#7cb342'], [0.04, 0.14, '#4c8a2f'], [-0.08, 0.1, '#8bc34a']].forEach(
      ([u, v, c]) => disque(ctx, cx + Number(u) * d, cy + Number(v) * d, d * 0.18, String(c)),
    );
    disque(ctx, cx + d * 0.12, cy + d * 0.04, d * 0.07, '#d9452f');
  },
  graphique: (ctx, r) => {
    rectangle(ctx, r, '#f2f2f4');
    [0.35, 0.55, 0.3, 0.8, 0.62].forEach((part, i) => {
      const l = r.l / 8;
      const barre = { x: r.x + l * (0.9 + i * 1.35), y: r.y + r.h * (0.9 - part * 0.8), l, h: r.h * part * 0.8 };
      rectangle(ctx, barre, i === 3 ? '#e4572e' : '#8e8e93', 3);
    });
  },
  echelle: (ctx, r) => {
    rectangle(ctx, r, '#2b2233');
    disque(ctx, r.x + r.l * 0.2, r.y + r.h * 0.26, r.h * 0.1, '#f5e9c8');
    const x = r.x + r.l * 0.55;
    for (const dx of [0, 46]) rectangle(ctx, { x: x + dx, y: r.y + r.h * 0.12, l: 7, h: r.h * 0.88 }, '#b9895a');
    for (let v = 0.22; v < 1; v += 0.15) rectangle(ctx, { x, y: r.y + r.h * v, l: 50, h: 6 }, '#b9895a');
  },
};

export function dessinerImage(ctx: Contexte, sorte: Image, r: Rect): void {
  ctx.save();
  ctx.beginPath();
  ctx.rect(r.x, r.y, r.l, r.h);
  ctx.clip();
  DESSINS[sorte](ctx, r);
  ctx.restore();
}
