/** « Forum des gens sûrs d'eux » : le vieux forum, avatars à gauche, citations encadrées, 312 pages. */
import type { Site } from '../../contenu';
import { contour, rectangle } from '../commun';
import type { NomPhoto } from '../photos';
import type { VarianteSite } from '../pagesSites';
import { ecrireDans, etiqueter, fond, photographier, titrer, trait, type Encre, type Feuille } from './feuille';
import { FORUM } from './textes';

const ARDOISE = '#455a64';
const FONCE = '#2c3a41';
const BORD = '#b9c0bd';
const PALE = '#eef0ec';
const LIEN = '#8a3b12';
const MARGE = 8;
const COLONNE = 106;
const AVATARS: readonly { photo: NomPhoto; v: number }[] = [
  { photo: 'chat', v: 0.45 }, { photo: 'nain', v: 0.36 }, { photo: 'lampe', v: 0.62 },
];
const CORPS: Encre = { famille: 'forum', taille: 13, couleur: '#20262a', interligne: 18 };
const PETIT: Encre = { famille: 'forum', taille: 10, couleur: '#5d686d', interligne: 13 };

function entete(f: Feuille, site: Site): number {
  rectangle(f.ctx, { x: 0, y: 0, l: f.l, h: 42 }, ARDOISE);
  titrer(f, site.nom, { famille: 'forum', taille: 18, graisse: 700, couleur: '#ffffff', interligne: 42 }, { x: MARGE + 4, y: 0, l: f.l - 2 * MARGE - 8 });
  titrer(f, FORUM.chemin, { ...PETIT, taille: 11, couleur: LIEN, interligne: 22 }, { x: MARGE + 4, y: 43, l: f.l - 2 * MARGE - 8 });
  return 66;
}

/** La barre du sujet, avec son cadenas. */
function sujet(f: Feuille, site: Site, y: number): number {
  rectangle(f.ctx, { x: MARGE, y, l: f.l - 2 * MARGE, h: 30 }, FONCE);
  const [x, haut] = [MARGE + 10, y + 13];
  f.ctx.strokeStyle = '#ffcf5c';
  f.ctx.lineWidth = 2;
  f.ctx.stroke(new Path2D(`M${x + 2} ${haut}v-3a3.5 3.5 0 0 1 7 0v3`));
  rectangle(f.ctx, { x, y: haut, l: 11, h: 9 }, '#ffcf5c', 1.5);
  titrer(f, site.titre, { famille: 'forum', taille: 14, graisse: 700, couleur: '#ffffff', interligne: 30 }, { x: MARGE + 28, y, l: f.l - 2 * MARGE - 36 });
  return y + 30;
}

interface Message {
  readonly membre: number;
  readonly texte: string;
  readonly cite?: string;
  readonly signature?: boolean;
}

function message(f: Feuille, m: Message, y: number, h: number): number {
  const membre = FORUM.membres[m.membre];
  const avatar = AVATARS[m.membre];
  if (!membre || !avatar) throw new RangeError(`Membre inconnu : ${m.membre}`);
  const l = f.l - 2 * MARGE;
  rectangle(f.ctx, { x: MARGE, y, l, h }, '#ffffff');
  rectangle(f.ctx, { x: MARGE, y, l: COLONNE, h }, PALE);
  contour(f.ctx, { x: MARGE, y, l, h }, BORD, 0);
  trait(f, MARGE + COLONNE, y, MARGE + COLONNE, y + h, BORD);
  const colonne = { x: MARGE + 5, l: COLONNE - 10 };
  titrer(f, membre.pseudo, { ...PETIT, taille: 11, graisse: 700, couleur: LIEN, interligne: 16 }, { ...colonne, y: y + 4 });
  photographier(f, avatar.photo, { x: MARGE + 6, y: y + 22, l: 48, h: 48 }, { v: avatar.v });
  titrer(f, membre.rang, { ...PETIT, italique: true }, { ...colonne, y: y + 71 });
  if (h >= 104) titrer(f, membre.messages, PETIT, { ...colonne, y: y + 85 });
  const [x, large] = [MARGE + COLONNE + 9, l - COLONNE - 18];
  let bas = titrer(f, FORUM.dates[m.membre] ?? '', PETIT, { x, y: y + 4, l: large }) + 5;
  if (m.cite) {
    rectangle(f.ctx, { x, y: bas, l: large, h: 38 }, '#f7f3e4');
    contour(f.ctx, { x, y: bas, l: large, h: 38 }, '#d9cfa8', 0);
    titrer(f, FORUM.citation, { ...PETIT, graisse: 700 }, { x: x + 6, y: bas + 4, l: large - 12 });
    titrer(f, m.cite, { ...PETIT, taille: 12, italique: true, interligne: 16 }, { x: x + 6, y: bas + 18, l: large - 12 });
    bas += 44;
  }
  bas = ecrireDans(f, m.texte, CORPS, { x, y: bas, l: large }) + 6;
  if (m.signature) {
    trait(f, x, bas, x + 90, bas, BORD);
    ecrireDans(f, FORUM.signature, PETIT, { x, y: bas + 4, l: large });
  }
  return y + h + 5;
}

function pagination(f: Feuille, site: Site, y: number): void {
  let x = MARGE;
  for (const numero of FORUM.pages) {
    const l = numero.length * 8 + 12;
    const actif = numero === FORUM.pages.at(-1);
    contour(f.ctx, { x, y, l, h: 20 }, BORD, 0);
    etiqueter(f, { x, y, l, h: 20 }, numero, { ...PETIT, taille: 11, graisse: actif ? 700 : 400, couleur: actif ? '#ffffff' : LIEN }, actif ? ARDOISE : '#ffffff');
    x += l + 4;
  }
  titrer(f, FORUM.bilan, { ...PETIT, taille: 11, interligne: 20 }, { x: x + 4, y, l: f.l - x - MARGE - 4, aligne: 'droite' });
  const fermeture = site.lignes[2];
  if (!fermeture) return;
  rectangle(f.ctx, { x: MARGE, y: y + 26, l: f.l - 2 * MARGE, h: 26 }, '#fbe3dc');
  titrer(f, fermeture, { ...CORPS, graisse: 700, couleur: '#a3230b', interligne: 26 }, { x: MARGE + 8, y: y + 26, l: f.l - 2 * MARGE - 16, aligne: 'centre' });
}

export function forum(f: Feuille, site: Site, variante: VarianteSite): void {
  fond(f, '#dfe3df');
  const [premier = '', second = ''] = site.lignes;
  let y = sujet(f, site, entete(f, site)) + 3;
  // Page de 480, 420 ou 340 points de haut : les messages se tassent pour laisser voir la fermeture du sujet.
  const hauteurs = ({ 0: [104, 112, 92], 1: [116, 128], 2: [88, 88] } as const)[variante];
  const messages: readonly Message[] = [
    { membre: 0, texte: premier, signature: variante !== 2 },
    { membre: 1, texte: second, cite: variante === 2 ? undefined : premier },
    { membre: 2, texte: FORUM.question },
  ];
  hauteurs.forEach((h, i) => {
    const suivant = messages[i];
    if (suivant) y = message(f, suivant, y, h);
  });
  pagination(f, site, y + 1);
}
