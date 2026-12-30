/** Les matières de l'accueil : l'arrondi continu d'iOS, le verre clair du dock, les tuiles sombres des apps. */
import type { Contexte, Rect } from './commun';

/** Un coin d'iOS, en parts de son rayon : il commence bien avant le quart de cercle, sans cassure. */
const COIN = { debut: 1.528665, a: 1.08849296, b: 0.86840694, c: 0.63149379, d: 0.07491139, e: 0.37282383, f: 0.16905956 } as const;

/** Rectangle aux coins continus, comme les icônes et le dock d'un iPhone. */
export function formeContinue({ x, y, l, h }: Rect, rayon: number): Path2D {
  const r = Math.min(rayon, Math.min(l, h) / 2 / COIN.debut);
  const forme = new Path2D();
  const coins = [[x + l, y, -1, 1], [x + l, y + h, -1, -1], [x, y + h, 1, -1], [x, y, 1, 1]] as const;
  coins.forEach(([cx, cy, sx, sy], i) => {
    const point = (u: number, v: number): [number, number] => {
      const [px, py] = i % 2 === 0 ? [u, v] : [v, u]; // un coin sur deux se parcourt dans l'autre sens
      return [cx + sx * px * r, cy + sy * py * r];
    };
    if (i === 0) forme.moveTo(...point(COIN.debut, 0));
    else forme.lineTo(...point(COIN.debut, 0));
    forme.bezierCurveTo(...point(COIN.a, 0), ...point(COIN.b, 0), ...point(COIN.c, COIN.d));
    forme.bezierCurveTo(...point(COIN.e, COIN.f), ...point(COIN.f, COIN.e), ...point(COIN.d, COIN.c));
    forme.bezierCurveTo(...point(0, COIN.b), ...point(0, COIN.a), ...point(0, COIN.debut));
  });
  forme.closePath();
  return forme;
}

/** Une bille aplatie : les bouts sont des demi-cercles. */
export function formeCapsule({ x, y, l, h }: Rect): Path2D {
  const forme = new Path2D();
  forme.roundRect(x, y, l, h, h / 2);
  return forme;
}

/** De haut en bas : la lumière accroche les bords du haut et du bas, presque pas les côtés. */
function degradeVertical(ctx: Contexte, { y, h }: Rect, couleur: string, parts: readonly [haut: number, cotes: number, bas: number], bord: number): CanvasGradient {
  const degrade = ctx.createLinearGradient(0, y, 0, y + h);
  const [haut, cotes, bas] = parts;
  const teinte = (part: number): string => `rgb(${couleur} / ${part})`;
  degrade.addColorStop(0, teinte(haut));
  degrade.addColorStop(bord, teinte(cotes));
  degrade.addColorStop(1 - bord, teinte(cotes));
  degrade.addColorStop(1, teinte(bas));
  return degrade;
}

const BLANC = '255 255 255';
const NOIR = '0 0 0';
const LUEUR_DU_BORD = [{ largeur: 14, part: 0.012 }, { largeur: 9, part: 0.016 }, { largeur: 5, part: 0.024 }] as const;

/** Trace à l'intérieur de la forme seulement. */
function dansLaForme(ctx: Contexte, forme: Path2D, tracer: () => void): void {
  ctx.save();
  ctx.clip(forme);
  tracer();
  ctx.restore();
}

/** Verre clair d'iOS : le fond passe à travers, un filet sombre le détoure, un liseré clair court dessus et dessous. */
export function verreClair(ctx: Contexte, r: Rect, forme: Path2D): void {
  ctx.save();
  ctx.lineWidth = 0.9;
  ctx.strokeStyle = degradeVertical(ctx, r, NOIR, [0.12, 0.5, 0.12], 0.4);
  ctx.stroke(forme);
  ctx.restore();
  dansLaForme(ctx, forme, () => {
    ctx.fillStyle = degradeVertical(ctx, r, BLANC, [0.06, 0.035, 0.05], 0.4);
    ctx.fill(forme);
    for (const { largeur, part } of LUEUR_DU_BORD) {
      ctx.lineWidth = largeur;
      ctx.strokeStyle = `rgb(${BLANC} / ${part})`;
      ctx.stroke(forme);
    }
    ctx.lineWidth = 1.7;
    ctx.strokeStyle = degradeVertical(ctx, r, BLANC, [0.42, 0.13, 0.42], 0.34);
    ctx.stroke(forme);
  });
}

export interface Tuile {
  readonly haut: string;
  readonly bas: string;
  /** Force du liseré de lumière. */
  readonly lisere: number;
}

export const TUILE_SOMBRE: Tuile = { haut: '#212122', bas: '#0d0d0e', lisere: 1 };
export const TUILE_NOIRE: Tuile = { haut: '#000', bas: '#000', lisere: 0.8 };
/** Rayon des icônes, en part de leur côté. */
export const ARRONDI_ICONE = 0.272;

/** Le fond d'une icône sombre : presque noir, à peine plus clair en haut, un fil de lumière sur l'arête. */
export function dessinerTuile(ctx: Contexte, r: Rect, { haut, bas, lisere }: Tuile = TUILE_SOMBRE): void {
  const forme = formeContinue(r, r.l * ARRONDI_ICONE);
  const fond = ctx.createLinearGradient(0, r.y, 0, r.y + r.h);
  fond.addColorStop(0, haut);
  fond.addColorStop(1, bas);
  ctx.fillStyle = fond;
  ctx.fill(forme);
  dansLaForme(ctx, forme, () => {
    ctx.lineWidth = 2.6;
    ctx.strokeStyle = degradeVertical(ctx, r, BLANC, [0.07 * lisere, 0.035 * lisere, 0.05 * lisere], 0.3);
    ctx.stroke(forme);
    ctx.lineWidth = 0.9;
    ctx.strokeStyle = degradeVertical(ctx, r, BLANC, [0.34 * lisere, 0.05 * lisere, 0.2 * lisere], 0.24);
    ctx.stroke(forme);
  });
}
