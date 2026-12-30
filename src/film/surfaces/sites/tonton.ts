/** « Le Blog de Tonton Météo » : la page perso de 2003, relief gris, liens violets et compteur de visites. */
import type { Site } from '../../contenu';
import { rectangle, type Rect } from '../commun';
import type { VarianteSite } from '../pagesSites';
import { biseauter, ecrireDans, fond, hachurer, largeurDe, photographier, titrer, trait, type Encre, type Feuille } from './feuille';
import { TONTON } from './textes';

const BRUN = '#8a5a2b';
const CREME = '#fff3d6';
const PIERRE = '#d8cdb8';
const LIEN = '#6a1b9a';
const TEXTE: Encre = { famille: 'ancienne', taille: 15, couleur: '#2a1a08', interligne: 19 };

/** Papier peint en damier : une petite image répétée, comme à l'époque. */
function papierPeint(f: Feuille): void {
  fond(f, '#c9a877');
  for (let y = 0; y < f.h; y += 12) {
    for (let x = (y / 12) % 2 ? 6 : 0; x < f.l; x += 12) rectangle(f.ctx, { x, y, l: 5, h: 5 }, '#bf9c69', 2.5);
  }
}

function entete(f: Feuille, site: Site): number {
  biseauter(f, { x: 8, y: 8, l: f.l - 16, h: 62 }, BRUN, false, 3);
  titrer(f, site.nom, { famille: 'ecole', taille: 25, graisse: 700, couleur: '#ffe27a', interligne: 34 }, { x: 18, y: 11, l: f.l - 36, aligne: 'centre' });
  titrer(f, TONTON.accueil, { famille: 'ancienne', taille: 15, graisse: 700, italique: true, couleur: '#ffffff', interligne: 20 }, { x: 18, y: 44, l: f.l - 36, aligne: 'centre' });
  return 76;
}

function menu(f: Feuille, x: number, y: number, l: number): number {
  TONTON.menu.forEach((texte, i) => {
    const r = { x, y: y + i * 25, l, h: 23 };
    biseauter(f, r, PIERRE);
    const encre: Encre = { famille: 'ancienne', taille: 13, couleur: LIEN };
    titrer(f, texte, { ...encre, interligne: 23 }, { x: x + 4, y: r.y, l: l - 8, aligne: 'centre' });
    const demi = Math.min(largeurDe(f, texte, encre), l - 8) / 2;
    trait(f, x + l / 2 - demi, r.y + 18.5, x + l / 2 + demi, r.y + 18.5, LIEN);
  });
  return y + TONTON.menu.length * 25;
}

function barometre(f: Feuille, r: Rect): void {
  biseauter(f, r, '#b89a62', false, 4);
  photographier(f, 'barometre', { x: r.x + 8, y: r.y + 8, l: r.l - 16, h: r.h - 16 }, { v: 0.62, zoom: 1.35 });
}

/** Le compteur à rouleaux, un chiffre par case. */
function compteur(f: Feuille, x: number, y: number, l: number): number {
  const bas = titrer(f, TONTON.visiteur, { ...TEXTE, taille: 13 }, { x, y, l, aligne: 'centre' });
  const chiffres = [...TONTON.compteur];
  const debut = x + l / 2 - (chiffres.length * 17) / 2;
  biseauter(f, { x: debut - 3, y: bas + 1, l: chiffres.length * 17 + 6, h: 27 }, '#111111', true);
  chiffres.forEach((chiffre, i) =>
    titrer(f, chiffre, { famille: 'machine', taille: 20, graisse: 700, couleur: '#ff5a2b', interligne: 23 }, { x: debut + i * 17, y: bas + 3, l: 17, aligne: 'centre' }));
  return titrer(f, TONTON.fidele, { ...TEXTE, taille: 12, italique: true }, { x, y: bas + 31, l, aligne: 'centre' });
}

function travaux(f: Feuille, y: number): void {
  hachurer(f, { x: 8, y, l: f.l - 16, h: 30 }, '#ffcc00', '#1d1d1d');
  rectangle(f.ctx, { x: 40, y: y + 6, l: f.l - 80, h: 18 }, '#ffcc00');
  titrer(f, TONTON.travaux, { famille: 'arial', taille: 12.5, graisse: 700, couleur: '#1d1d1d', interligne: 18 }, { x: 46, y: y + 6, l: f.l - 92, aligne: 'centre' });
}

function billet(f: Feuille, site: Site, x: number, y: number, l: number): number {
  let bas = titrer(f, site.titre, { famille: 'ancienne', taille: 24, graisse: 700, couleur: '#a3230b', interligne: 27 }, { x, y, l }, 2) + 4;
  for (const ligne of site.lignes) bas = ecrireDans(f, ligne, TEXTE, { x, y: bas, l }) + 3;
  return bas + 3;
}

export function tonton(f: Feuille, site: Site, variante: VarianteSite): void {
  papierPeint(f);
  const y = entete(f, site);
  const cadre = { x: 8, y, l: f.l - 16, h: f.h - y - 44 };
  biseauter(f, cadre, CREME, true);
  travaux(f, f.h - 38);
  const [x, l] = [cadre.x + 10, cadre.l - 20];
  if (variante === 1) {
    const bas = menu(f, x, y + 10, 104);
    billet(f, site, x + 116, y + 8, l - 116);
    trait(f, x, bas + 10, x + l, bas + 10, BRUN);
    const suite = ecrireDans(f, TONTON.previsions, TEXTE, { x, y: bas + 16, l }) + 6;
    compteur(f, x, suite, l);
    return;
  }
  if (variante === 2) {
    menu(f, x, y + 10, 104);
    billet(f, site, x + 116, y + 8, 196);
    barometre(f, { x: f.l - 142, y: y + 10, l: 124, h: cadre.h - 20 });
    ecrireDans(f, TONTON.legende, { ...TEXTE, taille: 13, italique: true, interligne: 16 }, { x: x + 116, y: y + 162, l: 196 });
    return;
  }
  barometre(f, { x, y: y + 10, l: 116, h: 168 });
  billet(f, site, x + 126, y + 8, l - 126);
  const bas = ecrireDans(f, TONTON.legende, { ...TEXTE, taille: 13, italique: true, interligne: 16 }, { x, y: y + 184, l });
  trait(f, x, bas + 6, x + l, bas + 6, BRUN);
  let suite = ecrireDans(f, TONTON.previsions, TEXTE, { x, y: bas + 12, l }) + 4;
  suite = ecrireDans(f, TONTON.message, TEXTE, { x, y: suite, l }) + 6;
  compteur(f, x, suite, l);
}
