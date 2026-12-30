/** « Accepter les 847 cookies ? » : la même fenêtre, quatre fois, de moins en moins digne. */
import { POP_UP_COOKIES, RETOURS_DES_COOKIES } from '../../contenu';
import { contour, disque, rectangle, type Rect, type Taille } from '../commun';
import { croix, ecrireDans, etiqueter, hachurer, pencher, titrer, type Encre, type Feuille } from './feuille';
import { FENETRES } from './textes';

const ENCRE = '#1f1f21';
const GRIS = '#6d6d72';
const VERT = '#1a9d4b';
const ROUGE = '#e4002b';
const BISCUIT = { pate: '#d39a56', bord: '#a96f32', chocolat: '#4a2a17' } as const;

export const TAILLES_COOKIES = [
  { largeur: 320, hauteur: 150 },
  { largeur: 350, hauteur: 190 },
  { largeur: 384, hauteur: 212 },
  { largeur: 420, hauteur: 262 },
] as const satisfies readonly Taille[];

const PEPITES = [[-0.4, -0.3, 0.15], [0.18, -0.52, 0.11], [0.02, 0.02, 0.16], [-0.46, 0.3, 0.12], [0.1, 0.52, 0.14], [0.52, 0.28, 0.11]] as const;

/** Un cookie, croqué d'un côté. */
function biscuit(f: Feuille, x: number, y: number, rayon: number, tour = 0, croque = true): void {
  const { ctx } = f;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tour);
  ctx.beginPath();
  if (croque) {
    // Trois coups de dents, en haut à droite.
    ctx.arc(0, 0, rayon, 0.02, Math.PI * 1.62);
    ctx.arc(rayon * 0.52, -rayon * 0.72, rayon * 0.26, Math.PI * 1.15, Math.PI * 0.4, true);
    ctx.arc(rayon * 0.84, -rayon * 0.3, rayon * 0.28, Math.PI * 1.05, Math.PI * 0.42, true);
    ctx.closePath();
  } else {
    ctx.arc(0, 0, rayon, 0, Math.PI * 2);
  }
  ctx.fillStyle = BISCUIT.pate;
  ctx.fill();
  ctx.strokeStyle = BISCUIT.bord;
  ctx.lineWidth = rayon * 0.09;
  ctx.stroke();
  for (const [u, v, r] of PEPITES) disque(ctx, u * rayon, v * rayon, r * rayon, BISCUIT.chocolat);
  ctx.restore();
}

function fenetre(f: Feuille, r: Rect, couleur: string, bord: string, rayon: number, epaisseur: number): void {
  rectangle(f.ctx, r, couleur, rayon);
  contour(f.ctx, r, bord, rayon, epaisseur);
}

type Dessin = (f: Feuille, boutons: readonly [string, string], phrase: string) => Rect[];

/** Premier passage : une fenêtre presque correcte. */
const polie: Dessin = (f, [oui, non], phrase) => {
  fenetre(f, { x: 1, y: 1, l: f.l - 2, h: f.h - 2 }, '#ffffff', '#c7c7cc', 14, 2);
  biscuit(f, 35, 36, 18);
  titrer(f, POP_UP_COOKIES, { famille: 'systeme', taille: 17, graisse: 700, couleur: ENCRE, interligne: 23 }, { x: 64, y: 14, l: f.l - 80 });
  ecrireDans(f, phrase, { famille: 'systeme', taille: 13, couleur: GRIS, interligne: 17 }, { x: 64, y: 38, l: f.l - 80 });
  const encre: Encre = { famille: 'systeme', taille: 15, graisse: 600, couleur: '#ffffff' };
  const premier = etiqueter(f, { x: 16, y: f.h - 56, l: 170, h: 40 }, oui, encre, VERT, 9);
  return [premier, etiqueter(f, { x: 194, y: f.h - 56, l: f.l - 210, h: 40 }, non, { ...encre, taille: 13, graisse: 400, couleur: GRIS })];
};

/** Deuxième : des réglages, tous allumés, impossibles à éteindre. */
const reglee: Dessin = (f, [oui, encore], phrase) => {
  fenetre(f, { x: 1.5, y: 1.5, l: f.l - 3, h: f.h - 3 }, '#ffffff', '#9c9ca2', 14, 3);
  biscuit(f, 36, 36, 20, 0.5);
  titrer(f, POP_UP_COOKIES, { famille: 'systeme', taille: 20, graisse: 700, couleur: ENCRE, interligne: 26 }, { x: 66, y: 12, l: f.l - 82 });
  titrer(f, phrase, { famille: 'systeme', taille: 13, couleur: GRIS, interligne: 18 }, { x: 66, y: 38, l: f.l - 82 });
  FENETRES.reglages.forEach((texte, i) => {
    const y = 66 + i * 21;
    titrer(f, texte, { famille: 'systeme', taille: 14, couleur: ENCRE, interligne: 20 }, { x: 20, y, l: 230 });
    rectangle(f.ctx, { x: f.l - 52, y: y + 1.5, l: 32, h: 17 }, VERT, 8.5);
    disque(f.ctx, f.l - 28.5, y + 10, 7, '#ffffff');
  });
  const l = (f.l - 42) / 2;
  const encre: Encre = { famille: 'systeme', taille: 16, graisse: 700, couleur: '#ffffff' };
  return [oui, encore].map((texte, i) => etiqueter(f, { x: 16 + i * (l + 10), y: f.h - 56, l, h: 42 }, texte, encre, VERT, 9));
};

/** Troisième : elle crie. */
const criarde: Dessin = (f, [oui, encore], phrase) => {
  hachurer(f, { x: 0, y: 0, l: f.l, h: f.h }, '#ffd400', ROUGE, 15);
  fenetre(f, { x: 11, y: 11, l: f.l - 22, h: f.h - 22 }, '#ffffff', ROUGE, 0, 3);
  croix(f, f.l - 27, 27, 5, '#dcdce0', 2);
  titrer(f, POP_UP_COOKIES, { famille: 'affiche', taille: 35, couleur: ROUGE, interligne: 44 }, { x: 22, y: 24, l: f.l - 64 });
  titrer(f, phrase, { famille: 'arial', taille: 15, graisse: 700, couleur: ENCRE, interligne: 20 }, { x: 22, y: 70, l: f.l - 44 });
  const l = (f.l - 56) / 2;
  return [oui, encore].map((texte, i) => {
    const r = { x: 22 + i * (l + 12), y: 102, l, h: 82 };
    rectangle(f.ctx, { ...r, y: r.y + 6 }, '#0f6b31', 12);
    return etiqueter(f, r, texte, { famille: 'affiche', taille: 52, couleur: '#ffffff' }, VERT, 12);
  });
};

/** Quatrième : elle supplie, avec toutes ses copies derrière elle. */
const suppliante: Dessin = (f, [allez, pitie], phrase) => {
  const cadre = { x: 2, y: 38, l: f.l - 40, h: f.h - 40 };
  for (const recul of [36, 24, 12]) {
    fenetre(f, { ...cadre, x: cadre.x + recul, y: cadre.y - recul }, '#ffe9d2', BISCUIT.bord, 16, 2);
    croix(f, cadre.x + recul + cadre.l - 15, cadre.y - recul + 8, 3, BISCUIT.bord);
  }
  fenetre(f, cadre, '#fff8ee', ROUGE, 16, 4);
  biscuit(f, 52, 88, 32, -0.3);
  biscuit(f, cadre.l - 28, 218, 17, 0.9);
  biscuit(f, cadre.l - 24, 184, 10, 2, false);
  titrer(f, POP_UP_COOKIES, { famille: 'ecole', taille: 24, graisse: 700, couleur: ENCRE, interligne: 34 }, { x: 98, y: 50, l: cadre.l - 112 });
  ecrireDans(f, phrase, { famille: 'ecole', taille: 17.5, couleur: '#6b4a2b', interligne: 24 }, { x: 98, y: 88, l: cadre.l - 112 });
  const encre: Encre = { famille: 'ecole', taille: 21, graisse: 700, couleur: '#ffffff' };
  const premier = etiqueter(f, { x: 20, y: f.h - 72, l: 126, h: 52 }, allez, encre, VERT, 26);
  let second: Rect = { x: 158, y: f.h - 72, l: 164, h: 52 };
  pencher(f, second.x + second.l / 2, second.y + 26, -0.035, (p) => { second = etiqueter(p, second, pitie, encre, ROUGE, 26); });
  return [premier, second];
};

const DESSINS: readonly Dessin[] = [polie, reglee, criarde, suppliante];

/** Dessine le retour n° `retour` (de 0 à 3) et renvoie ses boutons. */
export function cookies(f: Feuille, retour: number): Rect[] {
  const boutons = RETOURS_DES_COOKIES[retour];
  const phrase = FENETRES.cookies[retour];
  const dessiner = DESSINS[retour];
  if (!boutons || !phrase || !dessiner) throw new RangeError(`Retour des cookies inconnu : ${retour}`);
  return dessiner(f, boutons, phrase);
}
