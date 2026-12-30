/** « MaVoisineLaDit » : les ragots du quartier, façon magazine de salle d'attente. */
import type { Site } from '../../contenu';
import { disque, rectangle, type Rect } from '../commun';
import type { VarianteSite } from '../pagesSites';
import { ecrireDans, eclater, etiqueter, fond, pencher, photographier, titrer, trait, type Feuille } from './feuille';
import { VOISINE } from './textes';

const ROSE = '#e91e8c';
const JAUNE = '#fff200';
const PRUNE = '#3a0f2a';
const MARGE = 16;
const HAUT_ENTETE = 64;

function entete(f: Feuille, site: Site): void {
  rectangle(f.ctx, { x: 0, y: 0, l: f.l, h: HAUT_ENTETE }, ROSE);
  titrer(f, site.nom, { famille: 'livre', taille: 33, graisse: 700, italique: true, couleur: '#ffffff', interligne: 42 }, { x: MARGE, y: 2, l: f.l - 2 * MARGE });
  titrer(f, VOISINE.devise, { famille: 'ronde', taille: 13, couleur: JAUNE, interligne: 17 }, { x: MARGE, y: 42, l: f.l - 2 * MARGE });
}

/** La photo volée : l'échelle dans son rond jaune, et l'éclat « exclu ». */
function photoVolee(f: Feuille, r: Rect, eclat: { x: number; y: number }): void {
  photographier(f, 'echelle', r, { u: 0.55, v: 0.6 });
  const rayon = Math.min(r.l, r.h) * 0.36;
  f.ctx.strokeStyle = JAUNE;
  f.ctx.lineWidth = 5;
  f.ctx.beginPath();
  f.ctx.ellipse(r.x + r.l * 0.56, r.y + r.h * 0.5, rayon * 0.8, rayon * 1.15, 0.1, 0, Math.PI * 2);
  f.ctx.stroke();
  eclater(f, eclat.x, eclat.y, 42, 14, JAUNE);
  pencher(f, eclat.x, eclat.y, -0.16, (p) =>
    titrer(p, VOISINE.exclu, { famille: 'affiche', taille: 22, couleur: ROSE, interligne: 28 }, { x: eclat.x - 33, y: eclat.y - 14, l: 66, aligne: 'centre' }));
}

function article(f: Feuille, site: Site, y: number, l: number, taille: number, lignesMax: number): number {
  let bas = titrer(f, site.titre, { famille: 'livre', taille, graisse: 700, couleur: PRUNE, interligne: taille * 1.12 }, { x: MARGE, y, l }, lignesMax) + 6;
  for (const ligne of site.lignes) bas = ecrireDans(f, ligne, { famille: 'livre', taille: 15, couleur: '#4d3344', interligne: 20 }, { x: MARGE, y: bas, l }) + 1;
  return bas + 8;
}

function potins(f: Feuille, y: number, l: number): number {
  let bas = etiqueter(f, { x: MARGE, y, l: 148, h: 23 }, VOISINE.rubrique, { famille: 'livre', taille: 14, graisse: 700, italique: true, couleur: '#ffffff' }, ROSE).y + 30;
  for (const potin of VOISINE.potins) {
    disque(f.ctx, MARGE + 4, bas + 9, 3.5, ROSE);
    bas = ecrireDans(f, potin, { famille: 'livre', taille: 14, couleur: PRUNE, interligne: 18 }, { x: MARGE + 16, y: bas, l: l - 16 }) + 4;
  }
  return bas + 2;
}

export function voisine(f: Feuille, site: Site, variante: VarianteSite): void {
  fond(f, '#fff5fa');
  const l = f.l - 2 * MARGE;
  if (variante === 2) {
    photoVolee(f, { x: 296, y: HAUT_ENTETE, l: f.l - 296, h: f.h - HAUT_ENTETE }, { x: 306, y: 296 });
    entete(f, site);
    const y = article(f, site, HAUT_ENTETE + 14, 264, 29, 3);
    ecrireDans(f, VOISINE.fiable, { famille: 'livre', taille: 15, graisse: 700, couleur: ROSE, interligne: 20 }, { x: MARGE, y: y + 2, l: 230 });
    return;
  }
  if (variante === 1) {
    entete(f, site);
    let y = article(f, site, HAUT_ENTETE + 14, l, 31, 2);
    trait(f, MARGE, y - 2, MARGE + l, y - 2, '#f0bcd8');
    y = potins(f, y + 8, l);
    y = ecrireDans(f, VOISINE.fiable, { famille: 'livre', taille: 14, graisse: 700, couleur: ROSE, interligne: 20 }, { x: MARGE, y, l }) + 6;
    rectangle(f.ctx, { x: MARGE, y, l, h: 34 }, JAUNE, 17);
    titrer(f, VOISINE.secret, { famille: 'ronde', taille: 13, graisse: 700, couleur: PRUNE, interligne: 34 }, { x: MARGE + 12, y, l: l - 24, aligne: 'centre' });
    return;
  }
  photoVolee(f, { x: 0, y: HAUT_ENTETE, l: f.l, h: 178 }, { x: 52, y: HAUT_ENTETE + 132 });
  entete(f, site);
  const y = ecrireDans(f, VOISINE.legende, { famille: 'livre', taille: 12, italique: true, couleur: '#86667a', interligne: 17 }, { x: MARGE, y: HAUT_ENTETE + 183, l });
  potins(f, article(f, site, y + 5, l, 25, 2), l);
}
