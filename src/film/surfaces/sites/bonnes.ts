/** Les trois bonnes pages, sans nom : calmes, bien écrites, chacune à sa façon. */
import { BONNES_PAGES } from '../../contenu';
import { disque, paragraphe, police, rectangle, type Rect, type Taille, type TexteDessine } from '../commun';
import { ecrireDans, etiqueter, fond, photographier, titrer, trait, type Encre, type Feuille, type Place } from './feuille';
import { BONNES } from './textes';

export const TAILLE_BONNE: Taille = { largeur: 360, hauteur: 480 };
/** Haut de la phrase utile : la loupe passe exactement dessus (voir bazar/partition.ts). */
const HAUT_DE_PHRASE = [152, 186, 118] as const;
const MARGE = 24;
const LARGEUR = TAILLE_BONNE.largeur - 2 * MARGE;
const GRIS = '#4a4a4d';

type TextesBonne = (typeof BONNES)[number];
type Habillage = (f: Feuille, textes: TextesBonne, bas: number) => void;

const suite = (f: Feuille, textes: readonly string[], encre: Encre, place: Place, ecart: number): number =>
  textes.reduce((y, texte) => ecrireDans(f, texte, encre, { ...place, y }) + ecart, place.y);

/** Une encyclopédie : titre à empattements, filets fins. */
const encyclopedie: Habillage = (f, { titre, avant, sousTitre, apres }, bas) => {
  const titres: Encre = { famille: 'livre', taille: 28, couleur: '#1d1d1f', interligne: 36 };
  const texte: Encre = { famille: 'arial', taille: 13.5, couleur: GRIS, interligne: 20 };
  const place = { x: MARGE, l: LARGEUR };
  const y = titrer(f, titre, titres, { ...place, y: 30 });
  trait(f, MARGE, y + 6, MARGE + LARGEUR, y + 6, '#c9c9cd');
  suite(f, avant, texte, { ...place, y: y + 16 }, 0);
  const haut = titrer(f, sousTitre, { ...titres, taille: 20, interligne: 28 }, { ...place, y: bas + 18 });
  trait(f, MARGE, haut + 2, MARGE + LARGEUR, haut + 2, '#dedee2');
  suite(f, apres, texte, { ...place, y: haut + 10 }, 8);
};

/** Un service météo : la photo en grand, le titre posé dessous. */
const meteo: Habillage = (f, { titre, sousTitre, apres }, bas) => {
  photographier(f, 'nuages', { x: 0, y: 0, l: f.l, h: 124 }, { v: 0.62 });
  const titres: Encre = { famille: 'systeme', taille: 27, graisse: 700, couleur: '#1d1d1f', interligne: 34 };
  titrer(f, titre, titres, { x: MARGE, y: 138, l: LARGEUR });
  const haut = titrer(f, sousTitre, { ...titres, taille: 17, interligne: 24 }, { x: MARGE, y: bas + 14, l: LARGEUR }) + 4;
  suite(f, apres, { famille: 'systeme', taille: 13.5, couleur: GRIS, interligne: 19 }, { x: MARGE, y: haut, l: LARGEUR }, 7);
};

/** Un musée : une question, une réponse, ses raisons numérotées. */
const musee: Habillage = (f, { titre, avant, sousTitre, apres }, bas) => {
  const VERT = '#1f6b52';
  rectangle(f.ctx, { x: 0, y: 0, l: f.l, h: 8 }, VERT);
  const titres: Encre = { famille: 'ronde', taille: 27, graisse: 700, couleur: VERT, interligne: 36 };
  const texte: Encre = { famille: 'ronde', taille: 14.5, couleur: GRIS, interligne: 20 };
  titrer(f, titre, titres, { x: MARGE, y: 28, l: LARGEUR });
  suite(f, avant, { ...texte, taille: 13 }, { x: MARGE, y: 74, l: LARGEUR }, 0);
  const cadre = { x: MARGE - 8, y: bas + 22, l: LARGEUR + 16, h: 160 };
  rectangle(f.ctx, cadre, '#eef5f1', 12);
  let y = titrer(f, sousTitre, { ...titres, taille: 19, interligne: 26 }, { x: MARGE + 6, y: cadre.y + 14, l: LARGEUR - 12 }) + 10;
  apres.forEach((raison, i) => {
    disque(f.ctx, MARGE + 18, y + 13, 13, VERT);
    etiqueter(f, { x: MARGE + 5, y, l: 26, h: 26 }, String(i + 1), { famille: 'ronde', taille: 14, graisse: 700, couleur: '#ffffff' });
    y = Math.max(ecrireDans(f, raison, texte, { x: MARGE + 42, y: y + 3, l: LARGEUR - 54 }), y + 30) + 12;
  });
};

const HABILLAGES: readonly Habillage[] = [encyclopedie, meteo, musee];

export interface ZonesBonnePage {
  /** Un rectangle par ligne de la phrase utile. */
  readonly lignes: readonly Rect[];
  /** Les autres textes de la page. À part : le tri lit les lignes de la phrase dans les textes de la page. */
  readonly autour: readonly TexteDessine[];
}

/**
 * Page sans nom. Avec `seulePhrase`, il ne reste que la phrase, en bleu sur noir opaque,
 * aux mêmes places : on peut passer d'une texture à l'autre sans rien déplacer.
 */
export function dessinerBonnePage(f: Feuille, index: number, seulePhrase: boolean): ZonesBonnePage {
  const page = BONNES_PAGES[index];
  const haut = HAUT_DE_PHRASE[index];
  const textes = BONNES[index];
  const habiller = HABILLAGES[index];
  if (!page || haut === undefined || !textes || !habiller) throw new RangeError(`Bonne page inconnue : ${index}`);
  fond(f, seulePhrase ? '#000000' : '#ffffff');
  const style = { fonte: police(19, 600), couleur: seulePhrase ? '#0a84ff' : '#111111', interligne: 27 };
  const lignes = paragraphe(f.ctx, f.journal, page.phrase, style, { x: MARGE, y: haut, largeurMax: LARGEUR });
  const autour: TexteDessine[] = [];
  const derniere = lignes.at(-1);
  if (!seulePhrase && derniere) habiller({ ...f, journal: autour }, textes, derniere.y + derniere.h);
  return { lignes, autour };
}
