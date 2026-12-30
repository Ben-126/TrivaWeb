/** « CielMonAvis » : le site d'avis, note géante, barres et clients déçus. */
import type { Site } from '../../contenu';
import { contour, disque, rectangle } from '../commun';
import type { VarianteSite } from '../pagesSites';
import { ecrireDans, etiqueter, etoiles, fond, photographier, titrer, trait, type Feuille } from './feuille';
import { AVIS } from './textes';

const ROSE = '#c2185b';
const ENCRE = '#26202a';
const PALE = '#7d7482';
const ETOILE = '#f5a300';
const MARGE = 16;
const HAUT_ENTETE = 50;
const REPARTITION = [0.07, 0.05, 0.12, 0.2, 0.56] as const;
const TEINTES = ['#8e6bb0', '#c98a2e', '#6f7d76'] as const;

function entete(f: Feuille, site: Site): void {
  rectangle(f.ctx, { x: 0, y: 0, l: f.l, h: HAUT_ENTETE }, '#ffffff');
  disque(f.ctx, MARGE + 13, 25, 13, ROSE);
  etoiles(f, MARGE + 4.5, 16, 17, 1, '#ffffff', '#ffffff', 1);
  titrer(f, site.nom, { famille: 'ronde', taille: 22, graisse: 700, couleur: ROSE, interligne: HAUT_ENTETE }, { x: MARGE + 34, y: 0, l: 170 });
  etiqueter(f, { x: f.l - 126, y: 12, l: 112, h: 26 }, AVIS.bouton, { famille: 'arial', taille: 12, graisse: 700, couleur: '#ffffff' }, ROSE, 13);
  trait(f, 0, HAUT_ENTETE, f.l, HAUT_ENTETE, '#eadfe5');
}

/** La fiche du produit : sa photo, sa note, ses barres de répartition. */
function fiche(f: Feuille, x: number, y: number, l: number): number {
  const cote = Math.min(96, l * 0.26);
  photographier(f, 'nuages', { x, y, l: cote, h: 96 }, { v: 0.6, rayon: 8 });
  const [gauche, large] = [x + cote + 12, l - cote - 12];
  titrer(f, AVIS.note, { famille: 'ronde', taille: 38, graisse: 700, couleur: ENCRE, interligne: 40 }, { x: gauche, y: y - 2, l: 62 });
  etoiles(f, gauche + 66, y + 5, 15, 2, ETOILE);
  titrer(f, AVIS.nombre, { famille: 'arial', taille: 12, couleur: PALE, interligne: 16 }, { x: gauche + 66, y: y + 22, l: large - 66 });
  REPARTITION.forEach((part, i) => {
    const haut = y + 42 + i * 11;
    titrer(f, String(5 - i), { famille: 'arial', taille: 10, graisse: 700, couleur: PALE, interligne: 11 }, { x: gauche, y: haut, l: 10 });
    rectangle(f.ctx, { x: gauche + 14, y: haut + 2, l: large - 14, h: 7 }, '#f0eaed', 3.5);
    rectangle(f.ctx, { x: gauche + 14, y: haut + 2, l: (large - 14) * part, h: 7 }, ETOILE, 3.5);
  });
  return y + 106;
}

function commentaire(f: Feuille, texte: string, i: number, x: number, y: number, l: number): number {
  const auteur = AVIS.auteurs[i % AVIS.auteurs.length] ?? '';
  const teinte = TEINTES[i % TEINTES.length] ?? PALE;
  disque(f.ctx, x + 14, y + 15, 14, teinte);
  titrer(f, auteur.slice(0, 1), { famille: 'arial', taille: 15, graisse: 700, couleur: '#ffffff', interligne: 28 }, { x, y: y + 1, l: 28, aligne: 'centre' });
  titrer(f, auteur, { famille: 'arial', taille: 12, couleur: PALE, interligne: 15 }, { x: x + 38, y, l: l - 38 });
  etoiles(f, x + 38, y + 16, 13, i % 2 ? 1 : 2, ETOILE);
  titrer(f, AVIS.verifie, { famille: 'arial', taille: 11, couleur: '#3f7d4e', interligne: 14 }, { x: x + 118, y: y + 15, l: l - 118 });
  const bas = ecrireDans(f, texte, { famille: 'arial', taille: 15, couleur: ENCRE, interligne: 19 }, { x: x + 38, y: y + 32, l: l - 38 }) + 8;
  if (bas < f.h) trait(f, x, bas, x + l, bas, '#eadfe5');
  return bas + 9;
}

export function avis(f: Feuille, site: Site, variante: VarianteSite): void {
  fond(f, '#ffffff');
  entete(f, site);
  const large = variante === 2;
  const l = large ? 214 : f.l - 2 * MARGE;
  const encreTitre = { famille: 'ronde', taille: large ? 31 : 21, graisse: 700, couleur: ENCRE } as const;
  let y = titrer(f, site.titre, encreTitre, { x: MARGE, y: HAUT_ENTETE + 10, l }, large ? 2 : 1) + 2;
  y = titrer(f, AVIS.vendeur, { famille: 'arial', taille: 12, couleur: PALE, interligne: 16 }, { x: MARGE, y, l }) + 10;
  const [premier, second] = site.lignes;
  const textes = [premier, second, ...AVIS.autres].filter((texte): texte is string => texte !== undefined);
  if (large) {
    fiche(f, MARGE, y, l);
    contour(f.ctx, { x: MARGE, y: y + 116, l, h: 40 }, '#eadfe5', 8);
    titrer(f, AVIS.reponse, { famille: 'arial', taille: 13, couleur: PALE, interligne: 40 }, { x: MARGE + 10, y: y + 116, l: l - 20 });
    trait(f, 246, HAUT_ENTETE, 246, f.h, '#eadfe5');
    textes.reduce((haut, texte, i) => commentaire(f, texte, i, 262, haut, f.l - 262 - MARGE), HAUT_ENTETE + 14);
    return;
  }
  if (variante === 0) {
    photographier(f, 'nuages', { x: MARGE, y, l, h: 96 }, { v: 0.6, rayon: 8 });
    etiqueter(f, { x: MARGE + 8, y: y + 66, l: 156, h: 22 }, AVIS.produit, { famille: 'arial', taille: 12, graisse: 700, couleur: ENCRE }, '#ffffff', 4);
    y += 108;
  } else {
    y = fiche(f, MARGE, y, l) + 4;
  }
  textes.reduce((haut, texte, i) => commentaire(f, texte, i, MARGE, haut, l), y);
}
