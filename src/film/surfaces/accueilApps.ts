/** Les apps autour de Triva sur l'accueil : des dessins à nous, sans marque ni logo. Aucun bleu : il reste à Triva. */
import { disque, police, type Contexte, type Graisse, type Rect } from './commun';
import { dessinerSymbole, type Teintes } from './ecransIphoneIcones';

type DessinApp = (ctx: Contexte, place: Rect) => void;

export interface AppAccueil {
  readonly nom: string;
  readonly dessiner: DessinApp;
}

const ROND = (x: number, y: number, r: number): string => `M${x + r} ${y}a${r} ${r} 0 1 1 ${-2 * r} 0a${r} ${r} 0 1 1 ${2 * r} 0z`;
const SOLEIL: Teintes = ['#ffdc5c', '#f7ae1c'];
const NUAGE = 'M7.2 20a4.2 4.2 0 0 1-.5-8.37 5.6 5.6 0 0 1 10.7-1.03A4.75 4.75 0 0 1 17.5 20z';
const MONTAGNES = 'M2 19.5L8.6 10.6a1 1 0 0 1 1.6 0l4.4 6 1.8-2.2a1 1 0 0 1 1.6 0l4 5.1a.8.8 0 0 1-.6 1.3H2.6a.8.8 0 0 1-.6-1.3z';
const LIVRE = 'M11.3 6.3C9.3 4.9 6.5 4.3 3.5 4.5a1 1 0 0 0-1 1v11.7a1 1 0 0 0 1.1 1c2.9-.2 5.6.3 7.7 1.7zM12.7 6.3c2-1.4 4.8-2 7.8-1.8a1 1 0 0 1 1 1v11.7a1 1 0 0 1-1.1 1c-2.9-.2-5.6.3-7.7 1.7z';
const REPERE = `M12 21.7C9.2 19 5 14.6 5 10a7 7 0 0 1 14 0c0 4.6-4.2 9-7 11.7z${ROND(12, 9.8, 2.6)}`;
const CADRAN = { rayon: 25, fond: '#f1f1f3', encre: '#1b1b1d', heures: '#77787e', trotteuse: '#ff9500' } as const;
const LIGNES = [34, 34, 22] as const;

function ecrireAuCentre(ctx: Contexte, r: Rect, texte: string, taille: number, graisse: Graisse, couleur: string, y: number): void {
  ctx.save();
  ctx.font = police(taille, graisse);
  ctx.fillStyle = couleur;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(texte, r.x + r.l / 2, r.y + y);
  ctx.restore();
}

function tracerLigne(ctx: Contexte, [x0, y0, x1, y1]: readonly [number, number, number, number], epaisseur: number, couleur: string): void {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineWidth = epaisseur;
  ctx.strokeStyle = couleur;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.stroke();
  ctx.restore();
}

/** Le jour de l'écran verrouillé : mercredi 9. */
const calendrier: DessinApp = (ctx, r) => {
  ecrireAuCentre(ctx, r, 'MER.', 11, 600, '#ff5147', 15);
  ecrireAuCentre(ctx, r, '9', 38, 400, '#f5f5f7', 39);
};

/** À la même heure que la barre d'état : 09:41. */
const horloge: DessinApp = (ctx, r) => {
  const [x, y] = [r.x + r.l / 2, r.y + r.h / 2];
  const aiguille = (angle: number, de: number, a: number, epaisseur: number, couleur: string): void => {
    const [s, c] = [Math.sin(angle), -Math.cos(angle)];
    tracerLigne(ctx, [x + s * de, y + c * de, x + s * a, y + c * a], epaisseur, couleur);
  };
  disque(ctx, x, y, CADRAN.rayon, CADRAN.fond);
  for (let i = 0; i < 12; i++) aiguille((i * Math.PI) / 6, 20.5, 22.5, 1.3, CADRAN.heures);
  aiguille(((9 + 41 / 60) * Math.PI) / 6, 0, 12, 2.6, CADRAN.encre);
  aiguille((41 * Math.PI) / 30, 0, 18, 2.2, CADRAN.encre);
  aiguille(0.5, -4, 19, 0.9, CADRAN.trotteuse);
  disque(ctx, x, y, 1.8, CADRAN.trotteuse);
};

const meteo: DessinApp = (ctx, r) => {
  dessinerSymbole(ctx, { ...r, x: r.x - 8, y: r.y - 7 }, ROND(12, 12, 9), 0.42, SOLEIL);
  dessinerSymbole(ctx, { ...r, x: r.x + 3, y: r.y + 3 }, NUAGE, 0.72, ['#ffffff', '#cfd2d8']);
};

const notes: DessinApp = (ctx, r) => {
  LIGNES.forEach((longueur, i) => {
    const y = r.y + 27 + i * 9;
    tracerLigne(ctx, [r.x + 15, y, r.x + 15 + longueur, y], 2.2, '#8e8f94');
  });
  ctx.fillStyle = '#ffcf3d';
  ctx.beginPath();
  ctx.roundRect(r.x + 13, r.y + 13, 38, 5.5, 2.7);
  ctx.fill();
};

const photos: DessinApp = (ctx, r) => {
  dessinerSymbole(ctx, r, ROND(17, 7, 2.6), 0.8, SOLEIL);
  dessinerSymbole(ctx, r, MONTAGNES, 0.8, ['#8fe0a0', '#3a9a63']);
};

/** Dans l'ordre de la grille ; Triva se glisse au milieu (RANG_TRIVA, dans ecransIphone.ts). */
export const APPS: readonly AppAccueil[] = [
  { nom: 'Calendrier', dessiner: calendrier },
  { nom: 'Photos', dessiner: photos },
  { nom: 'Horloge', dessiner: horloge },
  { nom: 'Météo', dessiner: meteo },
  { nom: 'Notes', dessiner: notes },
  { nom: 'Livres', dessiner: (ctx, r) => { dessinerSymbole(ctx, r, LIVRE, 0.78, ['#ffb35c', '#ef7d1a']); } },
  { nom: 'Plans', dessiner: (ctx, r) => { dessinerSymbole(ctx, r, REPERE, 0.74, ['#ff8079', '#e0362c']); } },
];
