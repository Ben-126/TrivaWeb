/** « Bleu ou pas bleu ? » : le sondage plein écran, deux camps, des chiffres énormes. */
import type { Site } from '../../contenu';
import { rectangle, type Rect } from '../commun';
import type { VarianteSite } from '../pagesSites';
import { ecrireDans, etiqueter, fond, pencher, photographier, titrer, type Encre, type Feuille } from './feuille';
import { SONDAGE } from './textes';

const ROUGE = '#d81b1b';
const ENCRE = '#1b1b1b';
const CREME = '#fff7ec';
const MARGE = 16;
const COULEURS = ['#1b1b1b', ROUGE, '#c9a400'] as const;

function entete(f: Feuille, site: Site): void {
  rectangle(f.ctx, { x: 0, y: 0, l: f.l, h: 54 }, ROUGE);
  titrer(f, site.nom, { famille: 'grasse', taille: 27, graisse: 800, couleur: '#ffffff', interligne: 54 }, { x: MARGE, y: 0, l: f.l - 2 * MARGE, aligne: 'centre' });
}

function camp(f: Feuille, r: Rect, nom: string, dessiner: () => void): void {
  dessiner();
  const h = 30;
  etiqueter(f, { x: r.x + 14, y: r.y + r.h - h - 12, l: r.l - 28, h }, nom, { famille: 'grasse', taille: 17, graisse: 800, couleur: ENCRE }, '#ffffff', 15);
}

/** Le duel : un ciel contre un mur rouge. */
function duel(f: Feuille, r: Rect): void {
  const moitie = r.l / 2;
  const [bleu = '', pasBleu = ''] = SONDAGE.camps;
  const gauche = { ...r, l: moitie };
  const droite = { ...r, x: r.x + moitie, l: moitie };
  camp(f, gauche, bleu, () => photographier(f, 'ciel', gauche, { v: 0.4 }));
  camp(f, droite, pasBleu, () => rectangle(f.ctx, droite, '#f0503c'));
  const [cx, cy] = [r.x + moitie, r.y + r.h * 0.38];
  pencher(f, cx, cy, -0.1, (p) =>
    etiqueter(p, { x: cx - 24, y: cy - 21, l: 48, h: 42 }, 'VS', { famille: 'affiche', taille: 27, couleur: '#ffffff' }, ENCRE, 6));
}

/** Une ligne de résultat : le texte validé, puis sa barre et rien de plus honnête. */
function resultat(f: Feuille, texte: string, i: number, x: number, y: number, l: number, h: number): void {
  const part = Number(/(\d+)/.exec(texte)?.[1] ?? 0) / 100;
  const encre: Encre = { famille: 'grasse', taille: 17, graisse: 800, couleur: ENCRE, interligne: 23 };
  titrer(f, texte, encre, { x, y, l });
  rectangle(f.ctx, { x, y: y + 24, l, h: h - 34 }, '#eadfce', 4);
  rectangle(f.ctx, { x, y: y + 24, l: Math.max(l * part, 5), h: h - 34 }, COULEURS[i] ?? ENCRE, 4);
}

export function sondage(f: Feuille, site: Site, variante: VarianteSite): void {
  fond(f, CREME);
  entete(f, site);
  const large = variante === 2;
  const l = (large ? 250 : f.l) - 2 * MARGE;
  let y = 66;
  if (variante === 0) {
    duel(f, { x: 0, y: 54, l: f.l, h: 146 });
    y = 210;
  }
  if (large) duel(f, { x: 250, y: 54, l: f.l - 250, h: 186 });
  const taille = variante === 1 ? 36 : 25;
  y = titrer(f, site.titre, { famille: 'grasse', taille, graisse: 800, couleur: ROUGE, interligne: taille * 1.25 }, { x: MARGE, y, l }) + 4;
  const h = variante === 1 ? 62 : 48;
  site.lignes.forEach((ligne, i) => resultat(f, ligne, i, MARGE, y + i * h, l, h));
  y += site.lignes.length * h + 2;
  const petit: Encre = { famille: 'arial', taille: 13, couleur: '#6a5f52', interligne: 17 };
  if (large) {
    ecrireDans(f, SONDAGE.votants, petit, { x: MARGE, y, l });
    ecrireDans(f, SONDAGE.marge, petit, { x: MARGE, y: y + 18, l });
    etiqueter(f, { x: 268, y: 254, l: 194, h: 40 }, SONDAGE.bouton, { famille: 'grasse', taille: 18, graisse: 800, couleur: '#ffffff' }, ENCRE, 6);
    titrer(f, SONDAGE.deja, petit, { x: 262, y: 302, l: 206, aligne: 'centre' });
    return;
  }
  if (variante === 1) {
    etiqueter(f, { x: MARGE, y: y + 2, l, h: 42 }, SONDAGE.bouton, { famille: 'grasse', taille: 18, graisse: 800, couleur: '#ffffff' }, ENCRE, 6);
    y = titrer(f, SONDAGE.deja, petit, { x: MARGE, y: y + 50, l, aligne: 'centre' });
    titrer(f, SONDAGE.demain, { ...petit, graisse: 700 }, { x: MARGE, y: y + 2, l, aligne: 'centre' });
    return;
  }
  y = ecrireDans(f, SONDAGE.final, { ...petit, graisse: 700 }, { x: MARGE, y, l });
  y = ecrireDans(f, SONDAGE.votants, petit, { x: MARGE, y, l });
  ecrireDans(f, SONDAGE.marge, petit, { x: MARGE, y, l });
}
