/** « Science facile » : le site scolaire, cahier à grands carreaux, tableau noir et bonne humeur forcée. */
import type { Site } from '../../contenu';
import { contour, disque, rectangle, type Rect } from '../commun';
import type { VarianteSite } from '../pagesSites';
import { ecrireDans, etoiles, fond, pencher, titrer, trait, type Feuille } from './feuille';
import { ECOLE } from './textes';

const VERT = '#00875a';
const TABLEAU = '#22493b';
const BOIS = '#b07a45';
const ENCRE = '#2b2140';
const ROUGE = '#d6303a';
const LIGNE = '#e3d9ee';
const MARGE_ROUGE = 44;
const HAUT_ENTETE = 58;
const CARREAU = 20;

function cahier(f: Feuille): void {
  fond(f, '#fffef9');
  for (let y = HAUT_ENTETE + CARREAU; y < f.h; y += CARREAU) trait(f, 0, y, f.l, y, LIGNE);
  for (let x = MARGE_ROUGE + CARREAU; x < f.l; x += CARREAU) trait(f, x, HAUT_ENTETE, x, f.h, '#f0e9f6');
  trait(f, MARGE_ROUGE, HAUT_ENTETE, MARGE_ROUGE, f.h, '#ee8f9b', 1.5);
  for (const v of [0.3, 0.55, 0.8]) disque(f.ctx, 18, f.h * v, 8, '#d9d6d0'); // trous du classeur
}

function entete(f: Feuille, site: Site): void {
  rectangle(f.ctx, { x: 0, y: 0, l: f.l, h: HAUT_ENTETE }, VERT);
  for (let x = 0; x < f.l; x += 16) disque(f.ctx, x + 8, HAUT_ENTETE, 8, VERT); // feston
  const lettres = [...site.nom];
  const taille = 27;
  titrer(f, lettres.join(''), { famille: 'ecole', taille, graisse: 700, couleur: '#ffffff', interligne: HAUT_ENTETE }, { x: 16, y: 0, l: f.l - 140 });
  pencher(f, f.l - 66, 30, 0.07, (p) => {
    rectangle(p.ctx, { x: f.l - 116, y: 16, l: 102, h: 27 }, '#ffd84d', 13);
    titrer(p, ECOLE.lecon, { famille: 'ecole', taille: 13, graisse: 700, couleur: ENCRE, interligne: 27 }, { x: f.l - 110, y: 16, l: 90, aligne: 'centre' });
  });
}

/** Le tableau, avec le cours entier dessus. */
function tableau(f: Feuille, r: Rect): void {
  rectangle(f.ctx, r, BOIS, 5);
  const ardoise = { x: r.x + 8, y: r.y + 8, l: r.l - 16, h: r.h - 20 };
  rectangle(f.ctx, ardoise, TABLEAU, 2);
  // Traces du chiffon : de larges passages à peine plus clairs.
  f.ctx.strokeStyle = 'rgba(255, 255, 255, 0.045)';
  f.ctx.lineWidth = 22;
  f.ctx.lineCap = 'round';
  f.ctx.stroke(new Path2D(`M${ardoise.x + 24} ${ardoise.y + ardoise.h * 0.3}q${ardoise.l * 0.4} -24 ${ardoise.l - 60} 6M${ardoise.x + 40} ${ardoise.y + ardoise.h * 0.75}q${ardoise.l * 0.3} 20 ${ardoise.l - 90} -8`));
  pencher(f, r.x + r.l / 2, r.y + r.h / 2, -0.04, (p) =>
    titrer(p, ECOLE.tableau, { famille: 'craie', taille: 42, couleur: '#f6f4ea', interligne: 54 }, { x: r.x + 22, y: r.y + r.h / 2 - 34, l: r.l - 44, aligne: 'centre' }));
  const y = r.y + r.h / 2 + 24;
  f.ctx.strokeStyle = '#ffd84d';
  f.ctx.lineWidth = 3;
  f.ctx.stroke(new Path2D(`M${r.x + r.l * 0.22} ${y}q${r.l * 0.28} -12 ${r.l * 0.56} -8`));
  rectangle(f.ctx, { x: r.x + r.l - 74, y: r.y + r.h - 13, l: 20, h: 5 }, '#ffffff', 2);
  rectangle(f.ctx, { x: r.x + r.l - 48, y: r.y + r.h - 13, l: 13, h: 5 }, '#ffd84d', 2);
}

function exercice(f: Feuille, x: number, y: number, l: number): number {
  let bas = titrer(f, ECOLE.exercice, { famille: 'ecole', taille: 15, graisse: 700, couleur: VERT, interligne: CARREAU }, { x, y, l });
  ECOLE.choix.forEach((choix, i) => {
    contour(f.ctx, { x: x + 1, y: bas + 4, l: 13, h: 13 }, ENCRE, 2, 1.6);
    if (i === 2) {
      f.ctx.strokeStyle = ROUGE;
      f.ctx.lineWidth = 3;
      f.ctx.stroke(new Path2D(`M${x + 2} ${bas + 9}l5 6 11 -15`));
    }
    bas = ecrireDans(f, choix, { famille: 'ecole', taille: 14, couleur: ENCRE, interligne: CARREAU }, { x: x + 24, y: bas, l: l - 24 });
  });
  return bas;
}

function note(f: Feuille, x: number, y: number): void {
  pencher(f, x, y, -0.16, (p) => {
    titrer(p, ECOLE.note, { famille: 'feutre', taille: 30, couleur: ROUGE, interligne: 36 }, { x: x - 45, y: y - 18, l: 90, aligne: 'centre' });
    p.ctx.strokeStyle = ROUGE;
    p.ctx.lineWidth = 2.5;
    p.ctx.beginPath();
    p.ctx.ellipse(x, y, 52, 26, 0, 0.3, Math.PI * 2 + 0.1);
    p.ctx.stroke();
  });
}

export function ecole(f: Feuille, site: Site, variante: VarianteSite): void {
  cahier(f);
  entete(f, site);
  const x = MARGE_ROUGE + 12;
  const l = (variante === 2 ? 262 : f.l) - x - 14;
  let y = HAUT_ENTETE + 20;
  if (variante === 0) {
    tableau(f, { x: 26, y: 76, l: f.l - 42, h: 142 });
    y = 226;
  }
  if (variante === 2) tableau(f, { x: 268, y: 78, l: 198, h: 146 });
  y = titrer(f, site.titre, { famille: 'ecole', taille: 23, graisse: 700, couleur: ENCRE, interligne: 28 }, { x, y, l }, 2) + 4;
  for (const ligne of site.lignes) y = ecrireDans(f, ligne, { famille: 'ecole', taille: 15, couleur: ENCRE, interligne: CARREAU }, { x, y, l }) + 2;
  y = exercice(f, x, y + 8, l) + 8;
  if (variante === 2) {
    note(f, 372, 254);
    ecrireDans(f, ECOLE.eleves, { famille: 'ecole', taille: 13, couleur: '#6b617c', interligne: 18 }, { x: 278, y: 292, l: 190 });
    return;
  }
  note(f, f.l - 68, y - 10);
  y = ecrireDans(f, ECOLE.retenir, { famille: 'ecole', taille: 15, graisse: 700, couleur: ROUGE, interligne: CARREAU }, { x, y, l }) + 2;
  y = ecrireDans(f, ECOLE.duree, { famille: 'ecole', taille: 13, couleur: '#6b617c', interligne: 18 }, { x, y, l }) + 2;
  if (variante === 0) return;
  y = ecrireDans(f, ECOLE.prochain, { famille: 'ecole', taille: 13, couleur: '#6b617c', interligne: 18 }, { x, y, l }) + 6;
  etoiles(f, x, y, 24, 5, '#ffc31f');
  ecrireDans(f, ECOLE.eleves, { famille: 'ecole', taille: 13, couleur: '#6b617c', interligne: 18 }, { x, y: y + 30, l });
}
