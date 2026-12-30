/** « Top 10 des bleus » : le classement racoleur, gros numéros, boutons énormes. */
import type { Site } from '../../contenu';
import { rectangle } from '../commun';
import type { VarianteSite } from '../pagesSites';
import { ecrireDans, eclater, etiqueter, fleche, fond, pencher, photographier, titrer, trait, type Feuille } from './feuille';
import { TOP } from './textes';

const VIOLET = '#7a00d6';
const JAUNE = '#ffe100';
const ENCRE = '#1c1024';
const MARGE = 16;
const HAUT_ENTETE = 56;

function entete(f: Feuille, site: Site): void {
  rectangle(f.ctx, { x: 0, y: 0, l: f.l, h: HAUT_ENTETE }, VIOLET);
  pencher(f, MARGE + 100, 28, -0.035, (p) => {
    rectangle(p.ctx, { x: MARGE - 4, y: 11, l: 214, h: 34 }, JAUNE, 6);
    titrer(p, site.nom, { famille: 'grasse', taille: 20, graisse: 800, couleur: ENCRE, interligne: 34 }, { x: MARGE + 4, y: 11, l: 198 });
  });
  for (let i = 0; i < 3; i++) rectangle(f.ctx, { x: f.l - 38, y: 20 + i * 7, l: 22, h: 3 }, '#ffffff', 1.5);
}

/** Un rang du classement : son numéro, son échantillon de ciel, son commentaire. */
function rang(f: Feuille, texte: string, i: number, y: number, l: number, h: number): void {
  const [numero = '', ...reste] = texte.split(' ');
  rectangle(f.ctx, { x: MARGE, y, l, h: h - 6 }, '#f4eefa', 8);
  etiqueter(f, { x: MARGE, y, l: 46, h: h - 6 }, numero, { famille: 'grasse', taille: 21, graisse: 800, couleur: VIOLET });
  // Trois bleus différents, à condition de le savoir.
  photographier(f, 'ciel', { x: MARGE + 48, y: y + 5, l: h - 16, h: h - 16 }, { u: 0.3, v: 0.44 + i * 0.012, zoom: 5, rayon: 5 });
  titrer(f, reste.join(' '), { famille: 'arial', taille: 15, graisse: 700, couleur: ENCRE, interligne: 19 }, { x: MARGE + h + 42, y: y + (h - 6) / 2 - 9.5, l: l - h - 50 });
}

function suivant(f: Feuille, x: number, y: number, l: number): number {
  rectangle(f.ctx, { x, y: y + 4, l, h: 46 }, '#b89f00', 10);
  rectangle(f.ctx, { x, y, l, h: 46 }, JAUNE, 10);
  titrer(f, TOP.bouton, { famille: 'grasse', taille: 19, graisse: 800, couleur: ENCRE, interligne: 25 }, { x: x + 8, y: y + 3, l: l - 44, aligne: 'centre' });
  titrer(f, TOP.sousBouton, { famille: 'arial', taille: 11, couleur: ENCRE, interligne: 14 }, { x: x + 8, y: y + 27, l: l - 44, aligne: 'centre' });
  fleche(f, x + l - 22, y + 23, 11, ENCRE);
  return y + 60;
}

function numeroSept(f: Feuille, x: number, y: number, rayon: number): void {
  eclater(f, x, y, rayon, 16, JAUNE);
  pencher(f, x, y, -0.12, (p) =>
    titrer(p, '7', { famille: 'grasse', taille: rayon * 1.15, graisse: 800, couleur: VIOLET, interligne: rayon * 1.4 }, { x: x - rayon, y: y - rayon * 0.7, l: rayon * 2, aligne: 'centre' }));
}

export function top(f: Feuille, site: Site, variante: VarianteSite): void {
  fond(f, '#ffffff');
  const large = variante === 2;
  const l = large ? 268 : f.l - 2 * MARGE;
  let y = HAUT_ENTETE + 12;
  if (variante === 0) {
    photographier(f, 'ciel', { x: 0, y: HAUT_ENTETE, l: f.l, h: 132 }, { v: 0.5 });
    numeroSept(f, f.l - 66, HAUT_ENTETE + 74, 52);
    y = HAUT_ENTETE + 142;
  }
  if (large) {
    photographier(f, 'ciel', { x: 300, y: HAUT_ENTETE, l: f.l - 300, h: f.h - HAUT_ENTETE }, { u: 0.4 });
    numeroSept(f, 390, 172, 70);
    suivant(f, 312, 274, 156);
  }
  entete(f, site);
  y = titrer(f, site.titre, { famille: 'grasse', taille: 26, graisse: 800, couleur: ENCRE, interligne: 30 }, { x: MARGE, y, l }, 2);
  y = ecrireDans(f, TOP.auteur, { famille: 'arial', taille: 12, couleur: '#75687f', interligne: 18 }, { x: MARGE, y: y + 2, l }) + 7;
  const h = variante === 0 ? 45 : 44;
  const rangs = variante === 0 ? site.lignes : [...site.lignes, ...TOP.suite];
  rangs.forEach((texte, i) => {
    if (y + i * h + h - 6 <= f.h) rang(f, texte, i, y + i * h, l, h);
  });
  y += rangs.length * h + 4;
  if (variante !== 0) return;
  y = suivant(f, MARGE, y, l);
  trait(f, MARGE, y, f.l - MARGE, y, '#e3d8ec');
  ecrireDans(f, TOP.partages, { famille: 'arial', taille: 11, couleur: '#75687f', interligne: 15 }, { x: MARGE, y: y + 4, l });
}
