/** Les fenêtres qui surgissent : notifications, abonnement, départ, avis. Celle des cookies est dans cookies.ts. */
import { POP_UPS, type PopUp } from '../../contenu';
import { contour, disque, rectangle, type Rect, type Taille } from '../commun';
import { cookies, TAILLES_COOKIES } from './cookies';
import { croix, dansLeCadre, ecrireDans, etiqueter, etoiles, titrer, trait, type Encre, type Feuille } from './feuille';
import { FENETRES } from './textes';

const TAILLES: readonly Taille[] = [
  TAILLES_COOKIES[0], { largeur: 330, hauteur: 146 }, { largeur: 340, hauteur: 176 }, { largeur: 320, hauteur: 158 }, { largeur: 320, hauteur: 158 },
];
const ENCRE = '#1f1f21';
const GRIS = '#6d6d72';

type Dessin = (f: Feuille, fenetre: PopUp) => Rect[];

/** La demande du navigateur : petite, grise, polie, partout. */
const notifications: Dessin = (f, { titre, boutons }) => {
  const cadre = { x: 1, y: 1, l: f.l - 2, h: f.h - 2 };
  rectangle(f.ctx, cadre, '#ffffff', 10);
  contour(f.ctx, cadre, '#bdbdc2', 10, 1.5);
  titrer(f, FENETRES.site, { famille: 'systeme', taille: 12, couleur: GRIS, interligne: 18 }, { x: 18, y: 12, l: f.l - 60 });
  croix(f, f.l - 20, 21, 5, GRIS);
  disque(f.ctx, 35, 57, 17, '#efefF1');
  f.ctx.fillStyle = ENCRE;
  f.ctx.fill(new Path2D('M26 62c3 -3 2 -7 3 -10a6 6 0 0 1 12 0c1 3 0 7 3 10ZM32 64.500h6a3 3 0 0 1 -6 0Z'));
  titrer(f, titre, { famille: 'systeme', taille: 18, graisse: 600, couleur: ENCRE, interligne: 24 }, { x: 62, y: 38, l: f.l - 78 });
  titrer(f, FENETRES.notifications, { famille: 'systeme', taille: 13, couleur: GRIS, interligne: 18 }, { x: 62, y: 62, l: f.l - 78 });
  return boutons.map((texte, i) => {
    const r = { x: f.l - 16 - (2 - i) * 112 + 8, y: f.h - 48, l: 104, h: 34 };
    contour(f.ctx, r, '#bdbdc2', 7, 1.5);
    return etiqueter(f, r, texte, { famille: 'systeme', taille: 14, graisse: 600, couleur: ENCRE });
  });
};

/** Le mur payant d'un vieux journal : la phrase s'arrête au meilleur moment. */
const abonnement: Dessin = (f, { titre, boutons }) => {
  rectangle(f.ctx, { x: 0, y: 0, l: f.l, h: f.h }, '#fffdf7');
  dansLeCadre(f, { x: 0, y: 0, l: f.l, h: 30 }, 0, () => {
    titrer(f, FENETRES.abonnement.article, { famille: 'livre', taille: 17, couleur: '#8d8a82', interligne: 28 }, { x: 20, y: 2, l: f.l - 40 });
  });
  rectangle(f.ctx, { x: 0, y: 32, l: f.l, h: 4 }, ENCRE);
  titrer(f, titre, { famille: 'livre', taille: 22, graisse: 700, couleur: ENCRE, interligne: 30 }, { x: 16, y: 46, l: f.l - 32, aligne: 'centre' });
  titrer(f, FENETRES.abonnement.prix, { famille: 'livre', taille: 30, graisse: 700, couleur: '#9a6b00', interligne: 36 }, { x: 20, y: 79, l: 60 });
  ecrireDans(f, FENETRES.abonnement.detail, { famille: 'livre', taille: 13, italique: true, couleur: ENCRE, interligne: 17 }, { x: 78, y: 81, l: f.l - 96 });
  contour(f.ctx, { x: 1, y: 1, l: f.l - 2, h: f.h - 2 }, ENCRE, 0, 2);
  const [oui = '', non = ''] = boutons;
  const encre: Encre = { famille: 'livre', taille: 15, graisse: 700, couleur: '#ffffff' };
  const premier = etiqueter(f, { x: 16, y: f.h - 52, l: 130, h: 38 }, oui, encre, '#9a6b00');
  const second = etiqueter(f, { x: 156, y: f.h - 52, l: f.l - 172, h: 38 }, non, { ...encre, graisse: 400, taille: 14, couleur: ENCRE });
  trait(f, second.x + 14, second.y + 30, second.x + second.l - 14, second.y + 30, ENCRE);
  return [premier, second];
};

/** La fenêtre qui retient par la manche quand la souris s'éloigne. */
const depart: Dessin = (f, { titre, boutons }) => {
  rectangle(f.ctx, { x: 0, y: 0, l: f.l, h: f.h }, '#5b1f6e', 16);
  dansLeCadre(f, { x: 0, y: 0, l: f.l, h: f.h }, 16, () => {
    disque(f.ctx, f.l - 14, 8, 62, '#74308a');
    disque(f.ctx, 10, f.h, 48, '#74308a');
  });
  titrer(f, titre, { famille: 'ronde', taille: 27, graisse: 700, couleur: '#ffffff', interligne: 36 }, { x: 20, y: 18, l: f.l - 40, aligne: 'centre' });
  titrer(f, FENETRES.depart, { famille: 'ronde', taille: 14, couleur: '#f0d8f7', interligne: 19 }, { x: 20, y: 56, l: f.l - 40, aligne: 'centre' });
  const encre: Encre = { famille: 'ronde', taille: 17, graisse: 700, couleur: '#5b1f6e' };
  return boutons.map((texte, i) => etiqueter(f, { x: 18 + i * 146, y: f.h - 62, l: 138, h: 44 }, texte, encre, i ? '#ffd166' : '#ffffff', 22));
};

/** L'enquête de satisfaction sur l'enquête de satisfaction. */
const satisfaction: Dessin = (f, { titre, boutons }) => {
  const cadre = { x: 1, y: 1, l: f.l - 2, h: f.h - 2 };
  rectangle(f.ctx, cadre, '#f6fbf4', 6);
  rectangle(f.ctx, { x: 1, y: 1, l: f.l - 2, h: 34 }, '#3b7a2a', 6);
  titrer(f, titre, { famille: 'arial', taille: 16, graisse: 700, couleur: '#ffffff', interligne: 34 }, { x: 14, y: 1, l: f.l - 50 });
  croix(f, f.l - 20, 18, 5, '#ffffff', 2);
  etoiles(f, f.l / 2 - 89, 44, 32, 5, '#f5a300');
  titrer(f, FENETRES.avis, { famille: 'arial', taille: 12.5, couleur: '#3f4a3c', interligne: 17 }, { x: 14, y: 82, l: f.l - 28, aligne: 'centre' });
  contour(f.ctx, cadre, '#3b7a2a', 6, 2);
  return boutons.map((texte, i) => etiqueter(f, { x: 14 + i * 149, y: f.h - 50, l: 143, h: 36 }, texte, { famille: 'arial', taille: 15, graisse: 700, couleur: '#ffffff' }, '#3b7a2a', 4));
};

const DESSINS: readonly Dessin[] = [(f) => cookies(f, 0), notifications, abonnement, depart, satisfaction];

export function tailleDeFenetre(index: number): Taille {
  const taille = TAILLES[index];
  if (!taille) throw new RangeError(`Pop-up inconnue : ${index}`);
  return taille;
}

/** Dessine la fenêtre et renvoie ses boutons. */
export function dessinerFenetre(f: Feuille, index: number): Rect[] {
  const fenetre = POP_UPS[index];
  const dessiner = DESSINS[index];
  if (!fenetre || !dessiner) throw new RangeError(`Pop-up inconnue : ${index}`);
  return dessiner(f, fenetre);
}
