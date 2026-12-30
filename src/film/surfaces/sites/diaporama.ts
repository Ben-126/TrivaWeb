/** « 27 photos de ciel » : le diaporama sans fin, écran noir, vignettes toutes pareilles. */
import type { Site } from '../../contenu';
import { contour, disque, rectangle, type Rect } from '../commun';
import type { VarianteSite } from '../pagesSites';
import { ecrireDans, etiqueter, fleche, fond, photographier, titrer, type Encre, type Feuille } from './feuille';
import { DIAPORAMA } from './textes';

const OR = '#f2b600';
const SALLE = '#161616';
const MARGE = 14;
const HAUT_ENTETE = 54;
const CIEL = { u: 0.5, v: 0.36 } as const;

function entete(f: Feuille, site: Site): void {
  rectangle(f.ctx, { x: 0, y: 0, l: f.l, h: HAUT_ENTETE }, OR);
  titrer(f, site.nom, { famille: 'ronde', taille: 18, graisse: 700, couleur: '#161616', interligne: 21 }, { x: MARGE, y: 6, l: f.l - 2 * MARGE }, 2);
}

/** La grande photo, ses deux flèches et son compteur. */
function ecran(f: Feuille, r: Rect): void {
  photographier(f, 'ciel', r, CIEL);
  for (const sens of [-1, 1] as const) {
    const x = sens > 0 ? r.x + r.l - 24 : r.x + 24;
    disque(f.ctx, x, r.y + r.h / 2, 16, 'rgba(0, 0, 0, 0.6)');
    fleche(f, x, r.y + r.h / 2, 7, '#ffffff', sens);
  }
  etiqueter(f, { x: r.x + r.l - 54, y: r.y + 10, l: 44, h: 22 }, DIAPORAMA.compteur, { famille: 'arial', taille: 12, graisse: 700, couleur: '#ffffff' }, 'rgba(0, 0, 0, 0.6)', 11);
}

/** Les vignettes : le même ciel, encore. */
function vignettes(f: Feuille, x: number, y: number, l: number, cote: number, choisie = 0): number {
  const nombre = Math.floor((l + 6) / (cote + 6));
  for (let i = 0; i < nombre; i++) {
    const r = { x: x + i * (cote + 6), y, l: cote, h: cote * 0.75 };
    photographier(f, 'ciel', r, CIEL);
    if (i === choisie) contour(f.ctx, r, OR, 0, 3);
  }
  return y + cote * 0.75 + 12;
}

function bouton(f: Feuille, x: number, y: number, l: number): number {
  rectangle(f.ctx, { x, y, l, h: 46 }, OR, 4);
  titrer(f, DIAPORAMA.suivant, { famille: 'ronde', taille: 22, graisse: 700, couleur: '#161616', interligne: 46 }, { x: x + 10, y, l: l - 46, aligne: 'centre' });
  fleche(f, x + l - 24, y + 23, 10, '#161616');
  return y + 56;
}

function textes(f: Feuille, site: Site, x: number, y: number, l: number): number {
  let bas = titrer(f, site.titre, { famille: 'ronde', taille: 24, graisse: 700, couleur: '#ffffff', interligne: 30 }, { x, y, l }) + 3;
  for (const ligne of site.lignes) bas = ecrireDans(f, ligne, { famille: 'arial', taille: 14, couleur: '#dcdcdc', interligne: 19 }, { x, y: bas, l }) + 2;
  return bas + 9;
}

export function diaporama(f: Feuille, site: Site, variante: VarianteSite): void {
  fond(f, SALLE);
  const l = f.l - 2 * MARGE;
  const petit: Encre = { famille: 'arial', taille: 13, couleur: '#a8a8a8', interligne: 18 };
  if (variante === 1) {
    entete(f, site);
    let y = bouton(f, MARGE, textes(f, site, MARGE, HAUT_ENTETE + 14, l), l);
    for (const texte of [DIAPORAMA.reste, DIAPORAMA.bientot, DIAPORAMA.gache]) y = ecrireDans(f, texte, petit, { x: MARGE, y, l }) + 3;
    y = vignettes(f, MARGE, y + 8, l, 78);
    vignettes(f, MARGE, y - 6, l, 78, -1);
    return;
  }
  if (variante === 2) {
    ecran(f, { x: 0, y: HAUT_ENTETE, l: 292, h: 224 });
    entete(f, site);
    vignettes(f, MARGE, HAUT_ENTETE + 234, 278, 50);
    const [x, large] = [308, f.l - 308 - MARGE];
    const bas = bouton(f, x, textes(f, site, x, HAUT_ENTETE + 14, large) + 4, large);
    ecrireDans(f, DIAPORAMA.reste, petit, { x, y: bas + 2, l: large });
    return;
  }
  ecran(f, { x: 0, y: HAUT_ENTETE, l: f.l, h: 206 });
  entete(f, site);
  let y = vignettes(f, MARGE, HAUT_ENTETE + 214, l, 50);
  y = textes(f, site, MARGE, y - 2, l);
  bouton(f, MARGE, y, l);
}
