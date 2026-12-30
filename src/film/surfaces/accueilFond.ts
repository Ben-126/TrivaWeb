/** Le fond d'écran de l'iPhone : une photo tellement floue qu'il n'en reste que les couleurs, calculée ici, sans image. */
import type { Contexte, Taille } from './commun';

type Couleur = readonly [rouge: number, vert: number, bleu: number];

/** Du haut vers le bas : ciel couvert, bleu-vert profond, brume grise, terre chaude. y : part de la hauteur. */
const BANDES: readonly { readonly y: number; readonly couleur: Couleur }[] = [
  { y: 0, couleur: [62, 96, 113] },
  { y: 0.14, couleur: [52, 89, 99] },
  { y: 0.3, couleur: [68, 104, 103] },
  { y: 0.47, couleur: [92, 108, 109] },
  { y: 0.62, couleur: [112, 107, 101] },
  { y: 0.78, couleur: [98, 91, 84] },
  { y: 0.9, couleur: [118, 101, 86] },
  { y: 1, couleur: [151, 119, 90] },
];

/** Des masses floues. Place et rayons en parts de la largeur et de la hauteur ; force : part de la couleur au centre. */
const MASSES: readonly { readonly x: number; readonly y: number; readonly l: number; readonly h: number; readonly couleur: Couleur; readonly force: number }[] = [
  { x: 0.86, y: 0.05, l: 0.4, h: 0.09, couleur: [80, 112, 128], force: 0.5 },
  { x: 0.1, y: 0.21, l: 0.42, h: 0.1, couleur: [43, 80, 84], force: 0.5 },
  { x: 0.72, y: 0.36, l: 0.24, h: 0.11, couleur: [62, 84, 74], force: 0.6 },
  { x: 0.22, y: 0.46, l: 0.24, h: 0.08, couleur: [118, 130, 128], force: 0.42 },
  { x: 0.66, y: 0.53, l: 0.17, h: 0.06, couleur: [92, 88, 58], force: 0.55 },
  { x: 0.95, y: 0.6, l: 0.24, h: 0.07, couleur: [124, 126, 126], force: 0.4 },
  { x: 0.82, y: 0.71, l: 0.21, h: 0.055, couleur: [44, 41, 37], force: 0.78 },
  { x: 0.3, y: 0.66, l: 0.22, h: 0.045, couleur: [86, 70, 52], force: 0.6 },
  { x: 0.04, y: 0.78, l: 0.22, h: 0.06, couleur: [70, 72, 76], force: 0.5 },
  { x: 0.48, y: 0.83, l: 0.3, h: 0.05, couleur: [122, 110, 98], force: 0.4 },
  { x: 0.22, y: 0.98, l: 0.4, h: 0.05, couleur: [168, 124, 84], force: 0.55 },
];

const lisser = (t: number): number => t * t * (3 - 2 * t);

function couleurDeBande(y: number): Couleur {
  const suivante = Math.max(1, BANDES.findIndex((bande) => bande.y >= y));
  const [a, b] = [BANDES[suivante - 1], BANDES[suivante]];
  const part = lisser((y - a.y) / (b.y - a.y));
  return [0, 1, 2].map((i) => a.couleur[i] + (b.couleur[i] - a.couleur[i]) * part) as unknown as Couleur;
}

/** Une cloche, point par point : étroite, elle fait une tache ; large, une brume. */
const cloche = (longueur: number, centre: number, rayon: number): Float32Array =>
  Float32Array.from({ length: longueur }, (_, i) => Math.exp(-(((i + 0.5) / longueur - centre) ** 2) / (rayon * rayon)));

/** La même cloche, seulement tous les PAS points. */
const clocheAuxReperes = (longueur: number, reperes: number, centre: number, rayon: number): Float32Array =>
  Float32Array.from({ length: reperes }, (_, i) => Math.exp(-(((i * PAS + 0.5) / longueur - centre) ** 2) / (rayon * rayon)));

/** Un grain d'un demi-niveau, toujours le même : sans lui, des bandes se verraient dans un dégradé aussi lent. */
function grain(x: number, y: number): number {
  const n = 52.9829189 * ((0.06711056 * x + 0.00583715 * y) % 1);
  return n - Math.floor(n);
}

/** Les masses sont si larges qu'un point sur quatre suffit : entre deux, la couleur va tout droit. L'écart reste sous un niveau. */
const PAS = 4;

function calculer(largeur: number, hauteur: number): ImageData {
  const image = new ImageData(largeur, hauteur);
  const { data } = image;
  const reperes = Math.ceil(largeur / PAS) + 1;
  const ligne = new Float32Array(reperes * 3);
  let rang = 0;
  const masses = MASSES.map((m) => ({ ...m, enX: clocheAuxReperes(largeur, reperes, m.x, m.l), enY: cloche(hauteur, m.y, m.h) }));
  for (let y = 0; y < hauteur; y++) {
    const base = couleurDeBande((y + 0.5) / hauteur);
    const forces = masses.map((m) => m.enY[y] * m.force);
    for (let repere = 0; repere < reperes; repere++) {
      let [r, v, b] = base;
      for (let i = 0; i < masses.length; i++) {
        const { couleur, enX } = masses[i];
        const part = forces[i] * enX[repere];
        r += (couleur[0] - r) * part;
        v += (couleur[1] - v) * part;
        b += (couleur[2] - b) * part;
      }
      ligne[repere * 3] = r;
      ligne[repere * 3 + 1] = v;
      ligne[repere * 3 + 2] = b;
    }
    for (let x = 0; x < largeur; x++) {
      const [gauche, reste] = [Math.floor(x / PAS) * 3, (x % PAS) / PAS];
      const seuil = grain(x, y);
      for (let i = gauche; i < gauche + 3; i++) data[rang++] = Math.floor(ligne[i] + (ligne[i + 3] - ligne[i]) * reste + seuil);
      data[rang++] = 255;
    }
  }
  return image;
}

const dejaFaits = new Map<string, HTMLCanvasElement>();

/** Pose le fond sur toute la surface. Calculé une seule fois par taille. */
export function dessinerFondIphone(ctx: Contexte, taille: Taille): void {
  const { width, height } = ctx.canvas;
  const cle = `${width}x${height}`;
  let fond = dejaFaits.get(cle);
  if (!fond) {
    fond = Object.assign(document.createElement('canvas'), { width, height });
    const dessin = fond.getContext('2d');
    if (!dessin) throw new Error("Contexte 2D indisponible pour le fond d'écran.");
    dessin.putImageData(calculer(width, height), 0, 0);
    dejaFaits.set(cle, fond);
  }
  ctx.drawImage(fond, 0, 0, taille.largeur, taille.hauteur);
}
