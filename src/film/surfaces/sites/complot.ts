/** « Ce qu'on vous cache » : fond noir, titres d'affiche, preuves entourées au feutre rouge. */
import type { Site } from '../../contenu';
import { disque, rectangle } from '../commun';
import type { VarianteSite } from '../pagesSites';
import { ecrireDans, etiqueter, fleche, fond, pencher, photographier, titrer, type Feuille, type Place } from './feuille';
import { COMPLOT } from './textes';

const NOIR = '#0c0c0c';
const ROUGE = '#e4002b';
const JAUNE = '#ffe600';
const MARGE = 14;
const BAS_ENTETE = 74;

/** L'œil qui voit tout, sauf l'essentiel. */
function oeil(f: Feuille, x: number, y: number, demi: number): void {
  f.ctx.fillStyle = '#ffffff';
  f.ctx.fill(new Path2D(`M${x - demi} ${y}Q${x} ${y - demi * 1.15} ${x + demi} ${y}Q${x} ${y + demi * 1.15} ${x - demi} ${y}Z`));
  disque(f.ctx, x, y, demi * 0.42, NOIR);
  disque(f.ctx, x + demi * 0.12, y - demi * 0.14, demi * 0.13, '#ffffff');
}

function entete(f: Feuille, site: Site): void {
  rectangle(f.ctx, { x: 0, y: 0, l: f.l, h: 52 }, ROUGE);
  oeil(f, 32, 26, 19);
  titrer(f, site.nom, { famille: 'affiche', taille: 31, couleur: '#ffffff', interligne: 52 }, { x: 60, y: 1, l: f.l - 60 - MARGE });
  rectangle(f.ctx, { x: 0, y: 52, l: f.l, h: 22 }, JAUNE);
  titrer(f, COMPLOT.devise, { famille: 'machine', taille: 13, graisse: 700, couleur: NOIR, interligne: 22 }, { x: MARGE, y: 52, l: f.l - 2 * MARGE });
}

/** La salade, entourée à la main, avec sa flèche et son tampon. */
function preuve(f: Feuille, r: { x: number; y: number; l: number; h: number }): void {
  photographier(f, 'salade', r, { v: 0.45 });
  const [cx, cy] = [r.x + r.l * 0.56, r.y + r.h * 0.46];
  const { ctx } = f;
  ctx.strokeStyle = ROUGE;
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.stroke(new Path2D(`M${cx - 34} ${cy - 30}C${cx + 30} ${cy - 56} ${cx + 74} ${cy - 6} ${cx + 38} ${cy + 26}C${cx + 2} ${cy + 56} ${cx - 72} ${cy + 34} ${cx - 60} ${cy - 8}C${cx - 54} ${cy - 30} ${cx - 20} ${cy - 44} ${cx + 6} ${cy - 40}`));
  const bout = { x: cx - 66, y: cy + 18 };
  ctx.stroke(new Path2D(`M${r.x + 18} ${r.y + r.h - 22}Q${r.x + 40} ${bout.y + 34} ${bout.x - 8} ${bout.y + 4}`));
  pencher(f, bout.x, bout.y, -0.45, () => fleche(f, bout.x, bout.y, 10, ROUGE));
  pencher(f, r.x + r.l - 62, r.y + 20, 0.09, (p) =>
    etiqueter(p, { x: r.x + r.l - 116, y: r.y + 8, l: 108, h: 24 }, COMPLOT.tampon, { famille: 'affiche', taille: 17, couleur: '#ffffff' }, ROUGE));
}

function accroche(f: Feuille, site: Site, place: Place, taille: number, lignesMax: number): number {
  let y = titrer(f, site.titre, { famille: 'affiche', taille, couleur: JAUNE, interligne: taille * 1.12 }, place, lignesMax) + 7;
  for (const ligne of site.lignes) {
    y = ecrireDans(f, ligne, { famille: 'arial', taille: 15, graisse: 700, couleur: '#ffffff', interligne: 20 }, { ...place, y }) + 3;
  }
  return y + 5;
}

function enquete(f: Feuille, place: Place, textes: readonly string[]): number {
  return textes.reduce(
    (y, texte) => ecrireDans(f, texte, { famille: 'machine', taille: 13, couleur: '#d6d6d6', interligne: 17 }, { ...place, y }) + 7,
    place.y,
  );
}

function alerte(f: Feuille, y: number): number {
  rectangle(f.ctx, { x: 0, y, l: f.l, h: 48 }, JAUNE);
  const place = { x: MARGE, l: f.l - 2 * MARGE, aligne: 'centre' } as const;
  titrer(f, COMPLOT.alerte, { famille: 'affiche', taille: 18, couleur: ROUGE, interligne: 24 }, { ...place, y: y + 3 });
  titrer(f, COMPLOT.aveu, { famille: 'machine', taille: 11.5, graisse: 700, couleur: NOIR, interligne: 16 }, { ...place, y: y + 27 });
  return y + 58;
}

function aLire(f: Feuille, y: number): void {
  const l = f.l - 2 * MARGE;
  let bas = titrer(f, COMPLOT.aussi, { famille: 'affiche', taille: 17, couleur: '#ffffff', interligne: 24 }, { x: MARGE, y, l }) + 2;
  for (const lien of COMPLOT.liens) {
    fleche(f, MARGE + 5, bas + 9, 5, ROUGE);
    bas = ecrireDans(f, lien, { famille: 'arial', taille: 13, graisse: 700, couleur: JAUNE, interligne: 18 }, { x: MARGE + 18, y: bas, l: l - 18 }) + 3;
  }
}

export function complot(f: Feuille, site: Site, variante: VarianteSite): void {
  fond(f, NOIR);
  entete(f, site);
  const l = f.l - 2 * MARGE;
  if (variante === 2) {
    preuve(f, { x: 292, y: BAS_ENTETE, l: f.l - 292, h: 186 });
    ecrireDans(f, COMPLOT.legende, { famille: 'machine', taille: 12, couleur: '#ffffff', interligne: 15 }, { x: 302, y: 268, l: 168 });
    const y = accroche(f, site, { x: MARGE, y: 88, l: 264 }, 46, 2);
    enquete(f, { x: MARGE, y, l: 264 }, COMPLOT.paragraphes);
    return;
  }
  if (variante === 1) {
    const y = accroche(f, site, { x: MARGE, y: 86, l }, 74, 2);
    const bas = enquete(f, { x: MARGE, y, l }, COMPLOT.paragraphes.slice(0, 1));
    aLire(f, alerte(f, bas + 2));
    return;
  }
  // La loupe s'arrête sur le titre puis sur la photo : ils gardent leur hauteur (voir bazar/partition.ts).
  preuve(f, { x: 0, y: BAS_ENTETE, l: f.l, h: 162 });
  const y = accroche(f, site, { x: MARGE, y: 244, l }, 39, 1);
  const bas = enquete(f, { x: MARGE, y, l }, [COMPLOT.legende]);
  alerte(f, bas + 2);
  ecrireDans(f, COMPLOT.compteur, { famille: 'machine', taille: 13, graisse: 700, couleur: '#39d353', interligne: 18 }, { x: MARGE, y: bas + 58, l });
}
