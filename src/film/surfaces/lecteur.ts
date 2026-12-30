/** L'habillage d'un lecteur vidéo : bouton au centre, barre de lecture, temps, son coupé, plein écran. */
import { disque, ecrire, police, rectangle, type Contexte, type Taille } from './commun';

const BLANC = '#ffffff';
const MARGE = 14;
const HAUTEUR_BARRE = 40;
const RAYON_BOUTON = 27;

const minutes = (secondes: number): string => `${Math.floor(secondes / 60)}:${String(Math.floor(secondes % 60)).padStart(2, '0')}`;

function trace(ctx: Contexte, chemin: string, plein = false): void {
  const dessin = new Path2D(chemin);
  if (plein) ctx.fill(dessin);
  else ctx.stroke(dessin);
}

export interface Lecture {
  /** Secondes. */
  readonly position: number;
  readonly duree: number;
  /** Plus de gros bouton au milieu, et « pause » en bas. */
  readonly enLecture?: boolean;
}

export function dessinerLecteur(ctx: Contexte, { largeur, hauteur }: Taille, { position, duree, enLecture = false }: Lecture): void {
  if (!enLecture) {
    const [x, y] = [largeur / 2, hauteur / 2 - 6];
    disque(ctx, x, y, RAYON_BOUTON, 'rgba(0, 0, 0, 0.68)');
    ctx.fillStyle = BLANC;
    trace(ctx, `M${x - 8} ${y - 12}L${x + 13} ${y}L${x - 8} ${y + 12}Z`, true);
  }

  rectangle(ctx, { x: 0, y: hauteur - HAUTEUR_BARRE, l: largeur, h: HAUTEUR_BARRE }, 'rgba(0, 0, 0, 0.68)');
  const piste = { x: MARGE, y: hauteur - HAUTEUR_BARRE + 8, l: largeur - 2 * MARGE, h: 4 };
  rectangle(ctx, piste, 'rgba(255, 255, 255, 0.35)', 2);
  rectangle(ctx, { ...piste, l: (piste.l * position) / duree }, BLANC, 2);
  disque(ctx, piste.x + (piste.l * position) / duree, piste.y + 2, 5.5, BLANC);

  const milieu = hauteur - 13;
  ctx.fillStyle = BLANC;
  ctx.strokeStyle = BLANC;
  ctx.lineWidth = 1.8;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  if (enLecture) trace(ctx, `M${MARGE} ${milieu - 6}h3.5v12h-3.5ZM${MARGE + 6.5} ${milieu - 6}h3.5v12h-3.5Z`, true);
  else trace(ctx, `M${MARGE} ${milieu - 6}L${MARGE + 10} ${milieu}L${MARGE} ${milieu + 6}Z`, true);
  ecrire(ctx, [], `${minutes(position)} / ${minutes(duree)}`, { fonte: police(12, 500), couleur: BLANC, interligne: 16 }, { x: MARGE + 20, y: milieu - 8, largeurMax: 100 });
  const son = largeur - MARGE - 48;
  trace(ctx, `M${son} ${milieu - 3}h4l5 -4v14l-5 -4h-4Z`, true);
  trace(ctx, `M${son + 13} ${milieu - 3}l6 6M${son + 19} ${milieu - 3}l-6 6`);
  const plein = largeur - MARGE - 13;
  trace(ctx, `M${plein} ${milieu - 2}v-4h4M${plein + 9} ${milieu - 6}h4v4M${plein + 13} ${milieu + 2}v4h-4M${plein + 4} ${milieu + 6}h-4v-4`);
}
