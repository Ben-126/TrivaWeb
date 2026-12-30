/** « Infos Plus Plus » : la chaîne d'info en continu, son direct sans fin et son bandeau qui défile. */
import type { Site } from '../../contenu';
import { disque, rectangle, type Rect } from '../commun';
import type { VarianteSite } from '../pagesSites';
import { boutonLecture, dansLeCadre, ecrireDans, etiqueter, fond, largeurDe, pastille, photographier, titrer, trait, type Encre, type Feuille } from './feuille';
import { INFOS } from './textes';

const ORANGE = '#ff6a00';
const ROUGE = '#d3001c';
const NUIT = '#17181c';
const MARGE = 14;
const HAUT_ENTETE = 46;

function entete(f: Feuille, site: Site): void {
  rectangle(f.ctx, { x: 0, y: 0, l: f.l, h: HAUT_ENTETE }, NUIT);
  rectangle(f.ctx, { x: 0, y: 0, l: 9, h: HAUT_ENTETE }, ORANGE);
  titrer(f, site.nom, { famille: 'etroite', taille: 27, graisse: 800, italique: true, couleur: '#ffffff', interligne: HAUT_ENTETE }, { x: 20, y: 0, l: f.l - 120 });
  etiqueter(f, { x: f.l - 88, y: 12, l: 76, h: 22 }, INFOS.direct, { famille: 'etroite', taille: 14, graisse: 700, couleur: '#ffffff' }, ROUGE, 3);
}

/** Le bandeau du bas : il déborde des deux côtés, comme s'il passait. */
function defilant(f: Feuille, r: Rect): void {
  const encre: Encre = { famille: 'etroite', taille: 13, graisse: 700, couleur: NUIT, interligne: r.h };
  rectangle(f.ctx, r, '#ffd400');
  dansLeCadre(f, r, 0, () => {
    // Coupé exprès par le bord : on ne le note pas comme un texte à lire en entier.
    ecrireDans({ ...f, journal: [] }, INFOS.defilant, encre, { x: r.x - 18, y: r.y, l: largeurDe(f, INFOS.defilant, encre) + 10 });
  });
}

/** L'antenne : un ciel, rien d'autre, filmé avec beaucoup de sérieux. */
function antenne(f: Feuille, r: Rect): void {
  photographier(f, 'nuages', r, { v: 0.35, zoom: 1.15 });
  const direct = pastille(f, r.x + 10, r.y + 10, 20, INFOS.direct, { famille: 'etroite', taille: 12, graisse: 700, couleur: '#ffffff' }, ROUGE, 2);
  disque(f.ctx, direct.x + direct.l + 10, direct.y + 10, 4, ROUGE);
  etiqueter(f, { x: r.x + r.l - 56, y: r.y + 10, l: 46, h: 20 }, INFOS.heure, { famille: 'etroite', taille: 14, graisse: 700, couleur: '#ffffff' }, NUIT, 2);
  const bas = r.y + r.h - 22;
  rectangle(f.ctx, { x: r.x, y: bas - 24, l: r.l, h: 24 }, 'rgba(23, 24, 28, 0.88)');
  rectangle(f.ctx, { x: r.x, y: bas - 24, l: 6, h: 24 }, ORANGE);
  titrer(f, INFOS.edition, { famille: 'etroite', taille: 14, graisse: 700, couleur: '#ffffff', interligne: 24 }, { x: r.x + 14, y: bas - 24, l: r.l - 20 });
  boutonLecture(f, r.x + r.l / 2, r.y + r.h * 0.42, 24);
  defilant(f, { x: r.x, y: bas, l: r.l, h: 22 });
}

function depeches(f: Feuille, x: number, y: number, l: number): void {
  rectangle(f.ctx, { x, y, l, h: 22 }, ORANGE);
  titrer(f, INFOS.fil, { famille: 'etroite', taille: 14, graisse: 700, couleur: '#ffffff', interligne: 22 }, { x: x + 8, y, l: l - 16 });
  let bas = y + 29;
  for (const [heure, texte] of INFOS.depeches) {
    ecrireDans(f, heure, { famille: 'etroite', taille: 14, graisse: 700, couleur: ROUGE, interligne: 17 }, { x, y: bas, l: 40 });
    bas = ecrireDans(f, texte, { famille: 'arial', taille: 13, couleur: NUIT, interligne: 17 }, { x: x + 42, y: bas, l: l - 42 }) + 5;
    trait(f, x, bas, x + l, bas, '#dcdce0');
    bas += 6;
  }
}

function article(f: Feuille, site: Site, x: number, y: number, l: number, taille: number): number {
  let bas = titrer(f, site.titre, { famille: 'etroite', taille, graisse: 800, couleur: NUIT, interligne: taille * 1.06 }, { x, y, l }, 2) + 6;
  for (const ligne of site.lignes) bas = ecrireDans(f, ligne, { famille: 'arial', taille: 14, couleur: '#3b3c42', interligne: 18 }, { x, y: bas, l }) + 3;
  return bas + 6;
}

export function infos(f: Feuille, site: Site, variante: VarianteSite): void {
  fond(f, '#ffffff');
  entete(f, site);
  const l = f.l - 2 * MARGE;
  if (variante === 2) {
    antenne(f, { x: 216, y: HAUT_ENTETE, l: f.l - 216, h: 162 });
    ecrireDans(f, INFOS.credit, { famille: 'arial', taille: 11, couleur: '#77787e', interligne: 16 }, { x: 226, y: 212, l: 240 });
    const y = article(f, site, MARGE, HAUT_ENTETE + 12, 190, 29);
    ecrireDans(f, INFOS.expert, { famille: 'arial', taille: 14, graisse: 700, couleur: ROUGE, interligne: 18 }, { x: MARGE, y, l: 190 });
    depeches(f, 226, 234, 240);
    return;
  }
  if (variante === 1) {
    defilant(f, { x: 0, y: HAUT_ENTETE, l: f.l, h: 24 });
    const y = article(f, site, MARGE, HAUT_ENTETE + 36, l, 35);
    depeches(f, MARGE, y + 2, l);
    titrer(f, INFOS.expert, { famille: 'arial', taille: 14, graisse: 700, couleur: ROUGE, interligne: 18 }, { x: MARGE, y: f.h - 32, l });
    return;
  }
  antenne(f, { x: 0, y: HAUT_ENTETE, l: f.l, h: 196 });
  const y = article(f, site, MARGE, HAUT_ENTETE + 206, l, 32);
  depeches(f, MARGE, y, l);
}
