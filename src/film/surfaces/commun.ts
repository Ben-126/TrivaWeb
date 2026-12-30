/** Outils communs aux surfaces à plat : canvas, texte, formes. Aucune dépendance à Three.js. */

export interface Rect {
  readonly x: number;
  readonly y: number;
  readonly l: number;
  readonly h: number;
}

export interface Taille {
  readonly largeur: number;
  readonly hauteur: number;
}

/** Trace d'un texte dessiné, en points : sert à vérifier que rien n'est coupé ni hors cadre. */
export interface TexteDessine {
  /** Hauteur ajoutée au cadre par l'inclinaison du texte : les lettres, elles, n'y sont pas. */
  readonly penche?: number;
  readonly texte: string;
  readonly rect: Rect;
  /** Vrai si le texte dépasse la largeur qui lui était réservée. */
  readonly coupe: boolean;
}

export type Contexte = CanvasRenderingContext2D;
export type Graisse = 400 | 500 | 600 | 700 | 800;

export interface Surface {
  readonly canvas: HTMLCanvasElement;
  /** Contexte déjà mis à l'échelle : on y dessine en points. */
  readonly ctx: Contexte;
}

const FAMILLE = 'system-ui, -apple-system, sans-serif';

export const police = (taille: number, graisse: Graisse = 400): string =>
  `${graisse} ${taille}px ${FAMILLE}`;

/** Prépare un canvas (fourni ou créé) de `taille` points, à `echelle` pixels par point. */
export function preparerSurface(taille: Taille, echelle: number, canvas?: HTMLCanvasElement): Surface {
  if (!(echelle > 0)) throw new RangeError(`Échelle invalide : ${echelle}`);
  const toile = canvas ?? document.createElement('canvas');
  toile.width = Math.round(taille.largeur * echelle);
  toile.height = Math.round(taille.hauteur * echelle);
  const ctx = toile.getContext('2d');
  if (!ctx) throw new Error('Contexte 2D indisponible pour dessiner la surface.');
  ctx.setTransform(echelle, 0, 0, echelle, 0, 0);
  ctx.clearRect(0, 0, taille.largeur, taille.hauteur);
  return { canvas: toile, ctx };
}

export function rectangle(ctx: Contexte, r: Rect, couleur: string, rayon = 0): void {
  ctx.beginPath();
  ctx.roundRect(r.x, r.y, r.l, r.h, Math.min(rayon, r.l / 2, r.h / 2));
  ctx.fillStyle = couleur;
  ctx.fill();
}

export function contour(ctx: Contexte, r: Rect, couleur: string, rayon: number, epaisseur = 1): void {
  ctx.beginPath();
  ctx.roundRect(r.x, r.y, r.l, r.h, Math.min(rayon, r.l / 2, r.h / 2));
  ctx.strokeStyle = couleur;
  ctx.lineWidth = epaisseur;
  ctx.stroke();
}

export function disque(ctx: Contexte, x: number, y: number, rayon: number, couleur: string): void {
  ctx.beginPath();
  ctx.arc(x, y, rayon, 0, Math.PI * 2);
  ctx.fillStyle = couleur;
  ctx.fill();
}

export function mesurer(ctx: Contexte, texte: string, fonte: string): number {
  ctx.font = fonte;
  return ctx.measureText(texte).width;
}

export interface Style {
  readonly fonte: string;
  readonly couleur: string;
  /** Hauteur de la ligne : le texte y est centré verticalement. */
  readonly interligne: number;
}

export interface Placement {
  readonly x: number;
  readonly y: number;
  /** Largeur réservée ; au-delà le texte est signalé comme coupé. */
  readonly largeurMax: number;
  readonly aligne?: 'gauche' | 'centre' | 'droite';
}

const PART = { gauche: 0, centre: 0.5, droite: 1 } as const;
const TOLERANCE = 0.5;

/** Écrit une ligne dont `y` est le haut, et la note dans `journal`. */
export function ecrire(
  ctx: Contexte,
  journal: TexteDessine[],
  texte: string,
  style: Style,
  place: Placement,
): Rect {
  const largeur = mesurer(ctx, texte, style.fonte);
  const x = place.x - largeur * PART[place.aligne ?? 'gauche'];
  ctx.fillStyle = style.couleur;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(texte, x, place.y + style.interligne / 2);
  const rect = { x, y: place.y, l: largeur, h: style.interligne };
  journal.push({ texte, rect, coupe: largeur > place.largeurMax + TOLERANCE });
  return rect;
}

/** Découpe aux espaces ordinaires seulement : les espaces insécables restent soudées. */
export function couper(ctx: Contexte, texte: string, fonte: string, largeurMax: number): string[] {
  const lignes: string[] = [];
  let courante = '';
  for (const mot of texte.split(' ')) {
    const essai = courante ? `${courante} ${mot}` : mot;
    if (courante && mesurer(ctx, essai, fonte) > largeurMax) {
      lignes.push(courante);
      courante = mot;
    } else {
      courante = essai;
    }
  }
  if (courante) lignes.push(courante);
  return lignes;
}

/** Écrit un paragraphe et renvoie le rectangle de chaque ligne. */
export function paragraphe(
  ctx: Contexte,
  journal: TexteDessine[],
  texte: string,
  style: Style,
  place: Placement,
): Rect[] {
  return couper(ctx, texte, style.fonte, place.largeurMax).map((ligne, i) =>
    ecrire(ctx, journal, ligne, style, { ...place, y: place.y + i * style.interligne }),
  );
}

export const basDe = (rects: readonly Rect[], defaut: number): number => {
  const dernier = rects.at(-1);
  return dernier ? dernier.y + dernier.h : defaut;
};
