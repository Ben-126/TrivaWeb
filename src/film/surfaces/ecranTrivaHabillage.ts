/** Ce qui n'apparaît que dans l'iPhone : barre d'état, en-tête, barre de saisie, onglets. */
import { ecrire, mesurer, police, rectangle, type Contexte, type Rect, type TexteDessine } from './commun';
import { cadenas, icone, temoinsDEtat, type Icone } from './icones';

export const ACCENT = '#0a84ff';
export const VERRE = '#202020';
/** Le verre du système accroche la lumière en haut et en bas, presque pas sur les côtés : part de blanc, tiers de point par tiers de point. */
const LISERE = [0.32, 0.21, 0.14, 0.06] as const;
const PAS_DU_LISERE = 1 / 3;
const LEGENDE = 'rgba(255, 255, 255, 0.8)';
const BADGE = '#1a3040';
const HEURE = '09:41';
const BADGE_TEXTE = "Apple Intelligence · Sur l'appareil";
const BADGE_LEGENDE = 'Aucune IA cloud utilisée';
const BOUTON_MOTEUR = 'Changer de moteur';
const INVITE = 'Pose ta question…';
const FORT = { fonte: police(17, 600), couleur: '#fff', interligne: 22 } as const;

const ONGLETS: readonly { readonly nom: string; readonly icone: Icone; readonly x: number }[] = [
  { nom: 'Recherche', icone: 'loupe', x: 69.6 },
  { nom: 'Découvrir', icone: 'journal', x: 136.3 },
  { nom: 'Bibliothèque', icone: 'horloge', x: 208.3 },
  { nom: 'Favoris', icone: 'etoile', x: 276.8 },
  { nom: 'Réglages', icone: 'engrenage', x: 336.4 },
];

/** Éclaircit une couleur « #rrggbb ». */
function eclaircir(couleur: string, part: number): string {
  const canaux = [1, 3, 5].map((i) => Number.parseInt(couleur.slice(i, i + 2), 16));
  return `rgb(${canaux.map((c) => Math.round(c + (255 - c) * part)).join(' ')})`;
}

/** La même forme, de moins en moins haute : le liseré suit les bords du haut et du bas, et s'éteint sur les côtés. */
export function verre(ctx: Contexte, r: Rect, rayon: number, fond = VERRE): void {
  [...LISERE, 0].forEach((part, i) => {
    const retrait = i * PAS_DU_LISERE;
    rectangle(ctx, { ...r, y: r.y + retrait, h: r.h - 2 * retrait }, eclaircir(fond, part), rayon);
  });
}

/** L'heure et les témoins, en haut de l'accueil et de l'app. */
export function barreDEtat(ctx: Contexte, journal: TexteDessine[], fond?: string): void {
  ecrire(ctx, journal, HEURE, FORT, { x: 81.4, y: 22, largeurMax: 90, aligne: 'centre' });
  temoinsDEtat(ctx, 358, 32, fond);
}

export function enTete(ctx: Contexte, journal: TexteDessine[], nouvelleActive = true): void {
  barreDEtat(ctx, journal);
  ecrire(ctx, journal, 'Recherche', FORT, { x: 201, y: 74.3, largeurMax: 200, aligne: 'centre' });
  verre(ctx, { x: 342, y: 62, l: 44, h: 44 }, 22);
  icone(ctx, 'compose', { x: 364.5, y: 83.8 }, 23, nouvelleActive ? '#fff' : '#6b6b6b');

  const badge = police(13, 500);
  const largeurBadge = mesurer(ctx, BADGE_TEXTE, badge) + 45;
  verre(ctx, { x: 20, y: 140, l: largeurBadge, h: 27.7 }, 14, BADGE);
  cadenas(ctx, 31.7, 147.1, 13, ACCENT);
  ecrire(ctx, journal, BADGE_TEXTE, { fonte: badge, couleur: ACCENT, interligne: 18 }, { x: 52.4, y: 145.2, largeurMax: 320 });
  ecrire(ctx, journal, BADGE_LEGENDE, { fonte: police(12), couleur: LEGENDE, interligne: 16 }, { x: 24, y: 173.2, largeurMax: 300 });
  const largeurBouton = mesurer(ctx, BOUTON_MOTEUR, police(17)) + 24;
  verre(ctx, { x: 20, y: 200, l: largeurBouton, h: 34.3 }, 17.2);
  ecrire(ctx, journal, BOUTON_MOTEUR, { fonte: police(17), couleur: '#fff', interligne: 22 }, { x: 32, y: 207, largeurMax: 200 });
}

function barreDeSaisie(ctx: Contexte, journal: TexteDessine[]): void {
  const milieu = 754.1;
  verre(ctx, { x: 20, y: 736.3, l: 43.7, h: 35.7 }, 18);
  icone(ctx, 'trombone', { x: 41.85, y: milieu }, 20, '#fff');
  verre(ctx, { x: 75.7, y: 737.3, l: 44.3, h: 33.4 }, 18);
  icone(ctx, 'loupeTexte', { x: 97.85, y: milieu }, 20, '#fff');
  verre(ctx, { x: 132, y: 729, l: 196.6, h: 50 }, 20);
  ecrire(ctx, journal, INVITE, { fonte: police(17), couleur: '#5c5c5c', interligne: 22 }, { x: 148, y: 743.5, largeurMax: 170 });
  verre(ctx, { x: 340.7, y: 736.7, l: 41.3, h: 34.3 }, 18, ACCENT);
  icone(ctx, 'micro', { x: 361.35, y: milieu }, 20, '#fff');
}

export function barresDuBas(ctx: Contexte, journal: TexteDessine[]): void {
  barreDeSaisie(ctx, journal);
  verre(ctx, { x: 21, y: 791, l: 360, h: 62 }, 31);
  rectangle(ctx, { x: 25, y: 795, l: 89, h: 54 }, '#0a0a0a', 27);
  ONGLETS.forEach((onglet, i) => {
    const couleur = i === 0 ? ACCENT : '#f9f9f9';
    icone(ctx, onglet.icone, { x: onglet.x, y: 815.1 }, 24, couleur, true);
    const style = { fonte: police(10, i === 0 ? 600 : 500), couleur, interligne: 13 };
    ecrire(ctx, journal, onglet.nom, style, { x: onglet.x, y: 830.1, largeurMax: 68, aligne: 'centre' });
  });
}
