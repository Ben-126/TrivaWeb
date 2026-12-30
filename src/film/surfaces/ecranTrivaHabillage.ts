/** Ce qui n'apparaît que dans l'iPhone : barre d'état, en-tête, barre de saisie, onglets. */
import { contour, ecrire, mesurer, police, rectangle, type Contexte, type Rect, type TexteDessine } from './commun';
import { cadenas, icone, temoinsDEtat, type Icone } from './icones';

export const ACCENT = '#0a84ff';
export const VERRE = '#202020';
export const LISERE = 'rgba(255, 255, 255, 0.1)';
const LEGENDE = 'rgba(255, 255, 255, 0.8)';
const BADGE = '#1a3040';
const HEURE = '09:41';
const BADGE_TEXTE = "Apple Intelligence · Sur l'appareil";
const BADGE_LEGENDE = 'Aucune IA cloud utilisée';
const BOUTON_MOTEUR = 'Changer de moteur';
const INVITE = 'Pose ta question…';

const ONGLETS: readonly { readonly nom: string; readonly icone: Icone; readonly x: number }[] = [
  { nom: 'Recherche', icone: 'loupe', x: 68 },
  { nom: 'Découvrir', icone: 'journal', x: 134 },
  { nom: 'Bibliothèque', icone: 'horloge', x: 204 },
  { nom: 'Favoris', icone: 'etoile', x: 272 },
  { nom: 'Réglages', icone: 'engrenage', x: 331 },
];

export function verre(ctx: Contexte, r: Rect, rayon: number, fond = VERRE): void {
  rectangle(ctx, r, fond, rayon);
  contour(ctx, { x: r.x + 0.5, y: r.y + 0.5, l: r.l - 1, h: r.h - 1 }, LISERE, rayon);
}

export function enTete(ctx: Contexte, journal: TexteDessine[], nouvelleActive = true): void {
  const fort = { fonte: police(17, 600), couleur: '#fff', interligne: 22 };
  ecrire(ctx, journal, HEURE, fort, { x: 80, y: 21, largeurMax: 90, aligne: 'centre' });
  temoinsDEtat(ctx, 358, 32);
  ecrire(ctx, journal, 'Recherche', fort, { x: 197, y: 72, largeurMax: 200, aligne: 'centre' });
  verre(ctx, { x: 335, y: 60, l: 44, h: 44 }, 22);
  icone(ctx, 'compose', { x: 357, y: 82 }, 23, nouvelleActive ? '#fff' : '#6b6b6b');

  const badge = police(13, 500);
  const largeurBadge = mesurer(ctx, BADGE_TEXTE, badge) + 42;
  rectangle(ctx, { x: 20, y: 138, l: largeurBadge, h: 27 }, BADGE, 14);
  cadenas(ctx, 33, 144.5, 13, ACCENT);
  ecrire(ctx, journal, BADGE_TEXTE, { fonte: badge, couleur: ACCENT, interligne: 18 }, { x: 52, y: 142.5, largeurMax: 320 });
  ecrire(ctx, journal, BADGE_LEGENDE, { fonte: police(12), couleur: LEGENDE, interligne: 16 }, { x: 24, y: 170, largeurMax: 300 });
  const largeurBouton = mesurer(ctx, BOUTON_MOTEUR, police(17)) + 24;
  verre(ctx, { x: 20, y: 197, l: largeurBouton, h: 34 }, 17);
  ecrire(ctx, journal, BOUTON_MOTEUR, { fonte: police(17), couleur: '#fff', interligne: 22 }, { x: 32, y: 203, largeurMax: 200 });
}

function barreDeSaisie(ctx: Contexte, journal: TexteDessine[]): void {
  verre(ctx, { x: 20, y: 723, l: 43, h: 35 }, 18);
  icone(ctx, 'trombone', { x: 41.5, y: 740.5 }, 20, '#fff');
  verre(ctx, { x: 75, y: 723, l: 43, h: 35 }, 18);
  icone(ctx, 'loupeTexte', { x: 96.5, y: 740.5 }, 20, '#fff');
  verre(ctx, { x: 130, y: 716, l: 193, h: 49 }, 20);
  ecrire(ctx, journal, INVITE, { fonte: police(17), couleur: '#6b6b6b', interligne: 22 }, { x: 146, y: 730, largeurMax: 170 });
  rectangle(ctx, { x: 335, y: 723, l: 41, h: 35 }, ACCENT, 18);
  icone(ctx, 'micro', { x: 355.5, y: 740.5 }, 20, '#fff');
}

export function barresDuBas(ctx: Contexte, journal: TexteDessine[]): void {
  barreDeSaisie(ctx, journal);
  verre(ctx, { x: 21, y: 778, l: 360, h: 61 }, 31, '#232323');
  rectangle(ctx, { x: 25, y: 782, l: 87, h: 53 }, '#0d0d0d', 27);
  ONGLETS.forEach((onglet, i) => {
    const couleur = i === 0 ? ACCENT : '#fff';
    const plein = onglet.icone === 'etoile' || onglet.icone === 'engrenage';
    icone(ctx, onglet.icone, { x: onglet.x, y: 800 }, 24, couleur, plein);
    const style = { fonte: police(10, i === 0 ? 600 : 500), couleur, interligne: 13 };
    ecrire(ctx, journal, onglet.nom, style, { x: onglet.x, y: 816, largeurMax: 68, aligne: 'centre' });
  });
}
