/** Boîte à outils des faux sites : une feuille, des polices de toutes les époques, du texte, des photos. */
import {
  couper, disque, ecrire, mesurer, rectangle,
  type Contexte, type Graisse, type Rect, type TexteDessine,
} from '../commun';
import type { NomPhoto, Photos } from '../photos';

/** Une page en train d'être dessinée, en points, depuis son coin haut gauche. */
export interface Feuille {
  readonly ctx: Contexte;
  readonly journal: TexteDessine[];
  readonly photos: Photos;
  /** Les photos demandées qui n'étaient pas encore là. */
  readonly manquantes: Set<NomPhoto>;
  readonly l: number;
  readonly h: number;
}

/** Polices présentes sur presque tous les appareils ; chacune a sa solution de repli. */
export const POLICES = {
  systeme: 'system-ui, -apple-system, sans-serif',
  arial: 'Arial, Helvetica, sans-serif',
  grasse: "'Arial Black', 'Avenir Next', Arial, sans-serif",
  affiche: "Impact, 'Avenir Next Condensed', 'Arial Narrow', sans-serif",
  etroite: "'Avenir Next Condensed', 'Arial Narrow', 'Roboto Condensed', Arial, sans-serif",
  machine: "'Courier New', Courier, monospace",
  livre: "Georgia, 'Times New Roman', serif",
  ancienne: "'Times New Roman', Times, serif",
  forum: "Verdana, Geneva, 'DejaVu Sans', sans-serif",
  ronde: "'Trebuchet MS', 'Avenir Next', sans-serif",
  ecole: "'Comic Sans MS', 'Chalkboard SE', casual, cursive",
  craie: "Chalkduster, 'Chalkboard SE', 'Comic Sans MS', casual, cursive",
  feutre: "'Marker Felt', 'Chalkboard SE', 'Comic Sans MS', casual, cursive",
} as const;

export interface Encre {
  readonly famille: keyof typeof POLICES;
  readonly taille: number;
  readonly couleur: string;
  readonly graisse?: Graisse;
  readonly italique?: boolean;
  readonly interligne?: number;
}

export interface Place {
  readonly x: number;
  readonly y: number;
  readonly l: number;
  readonly aligne?: 'gauche' | 'centre' | 'droite';
}

const INTERLIGNE = 1.32;
const TAILLE_MINIMALE = 9;

const fonte = ({ famille, taille, graisse = 400, italique = false }: Encre): string =>
  `${italique ? 'italic ' : ''}${graisse} ${taille}px ${POLICES[famille]}`;

export const largeurDe = (f: Feuille, texte: string, encre: Encre): number => mesurer(f.ctx, texte, fonte(encre));

/** Le bord de la zone réservée, selon l'alignement. */
const ancre = ({ x, l, aligne }: Place): number => (aligne === 'centre' ? x + l / 2 : aligne === 'droite' ? x + l : x);

/**
 * Écrit un paragraphe dans une zone et renvoie son bas. Comme sur un vrai site, le bas de la page coupe
 * la lecture : une ligne qui passe sous le pli est dessinée, mais n'est pas notée comme lisible.
 */
export function ecrireDans(f: Feuille, texte: string, encre: Encre, place: Place): number {
  const interligne = encre.interligne ?? Math.round(encre.taille * INTERLIGNE);
  const style = { fonte: fonte(encre), couleur: encre.couleur, interligne };
  const lignes = couper(f.ctx, texte, style.fonte, place.l);
  lignes.forEach((ligne, i) => {
    const y = place.y + i * interligne;
    if (y >= f.h) return;
    const journal = y + interligne > f.h ? [] : f.journal;
    ecrire(f.ctx, journal, ligne, style, { x: ancre(place), y, largeurMax: place.l, aligne: place.aligne });
  });
  return place.y + lignes.length * interligne;
}

/** Comme « ecrireDans », en réduisant la taille jusqu'à tenir en `lignesMax` lignes : les polices changent d'un appareil à l'autre. */
export function titrer(f: Feuille, texte: string, encre: Encre, place: Place, lignesMax = 1): number {
  const tient = (taille: number): boolean => {
    const police = fonte({ ...encre, taille });
    const lignes = couper(f.ctx, texte, police, place.l);
    return lignes.length <= lignesMax && lignes.every((ligne) => mesurer(f.ctx, ligne, police) <= place.l);
  };
  let taille = encre.taille;
  while (taille > TAILLE_MINIMALE && !tient(taille)) taille -= 0.5;
  const interligne = encre.interligne === undefined ? undefined : (encre.interligne * taille) / encre.taille;
  return ecrireDans(f, texte, { ...encre, taille, interligne }, place);
}

/** Un texte d'une ligne au milieu d'un cadre : bouton, étiquette, pastille. */
export function etiqueter(f: Feuille, r: Rect, texte: string, encre: Encre, fond?: string, rayon = 0): Rect {
  if (fond) rectangle(f.ctx, r, fond, rayon);
  titrer(f, texte, { ...encre, interligne: r.h }, { x: r.x + 4, y: r.y, l: r.l - 8, aligne: 'centre' });
  return r;
}

/** Une étiquette aussi large que son texte ; renvoie son cadre. */
export function pastille(f: Feuille, x: number, y: number, h: number, texte: string, encre: Encre, fond: string, rayon = 0): Rect {
  const r = { x, y, l: Math.ceil(largeurDe(f, texte, encre)) + 16, h };
  return etiqueter(f, r, texte, encre, fond, rayon);
}

export const fond = (f: Feuille, couleur: string): void => rectangle(f.ctx, { x: 0, y: 0, l: f.l, h: f.h }, couleur);

export function trait(f: Feuille, x1: number, y1: number, x2: number, y2: number, couleur: string, epaisseur = 1): void {
  f.ctx.beginPath();
  f.ctx.moveTo(x1, y1);
  f.ctx.lineTo(x2, y2);
  f.ctx.strokeStyle = couleur;
  f.ctx.lineWidth = epaisseur;
  f.ctx.lineCap = 'butt';
  f.ctx.stroke();
}

export function dansLeCadre(f: Feuille, r: Rect, rayon: number, dessiner: () => void): void {
  f.ctx.save();
  f.ctx.beginPath();
  f.ctx.roundRect(r.x, r.y, r.l, r.h, rayon);
  f.ctx.clip();
  dessiner();
  f.ctx.restore();
}

export interface Cadrage {
  /** Centre de ce qu'on montre, en part de la photo. */
  readonly u?: number;
  readonly v?: number;
  /** 1 : la photo remplit juste le cadre. */
  readonly zoom?: number;
  readonly rayon?: number;
  readonly miroir?: boolean;
}

const SANS_PHOTO = '#a9a9ad';

/** Une photo qui remplit son cadre. Pas encore chargée : un aplat gris, remplacé dès qu'elle arrive. */
export function photographier(f: Feuille, nom: NomPhoto, r: Rect, { u = 0.5, v = 0.5, zoom = 1, rayon = 0, miroir = false }: Cadrage = {}): void {
  const image = f.photos[nom];
  if (!image) {
    f.manquantes.add(nom);
    rectangle(f.ctx, r, SANS_PHOTO, rayon);
    return;
  }
  const echelle = Math.max(r.l / image.naturalWidth, r.h / image.naturalHeight) * zoom;
  const [l, h] = [r.l / echelle, r.h / echelle];
  const x = Math.min(Math.max(u * image.naturalWidth - l / 2, 0), image.naturalWidth - l);
  const y = Math.min(Math.max(v * image.naturalHeight - h / 2, 0), image.naturalHeight - h);
  dansLeCadre(f, r, rayon, () => {
    if (miroir) {
      f.ctx.translate(2 * r.x + r.l, 0);
      f.ctx.scale(-1, 1);
    }
    f.ctx.drawImage(image, x, y, l, h, r.x, r.y, r.l, r.h);
  });
}

/** Dessine penché autour d'un point. Les textes sont notés à leur vraie place, dans le rectangle droit qui les contient. */
export function pencher(f: Feuille, x: number, y: number, angle: number, dessiner: (penchee: Feuille) => void): void {
  const journal: TexteDessine[] = [];
  f.ctx.save();
  f.ctx.translate(x, y);
  f.ctx.rotate(angle);
  f.ctx.translate(-x, -y);
  dessiner({ ...f, journal });
  f.ctx.restore();
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
  for (const { texte, rect, coupe } of journal) {
    const [dx, dy] = [rect.x + rect.l / 2 - x, rect.y + rect.h / 2 - y];
    const l = Math.abs(rect.l * cos) + Math.abs(rect.h * sin);
    const h = Math.abs(rect.l * sin) + Math.abs(rect.h * cos);
    f.journal.push({ texte, coupe, penche: Math.max(0, h - rect.h), rect: { x: x + dx * cos - dy * sin - l / 2, y: y + dx * sin + dy * cos - h / 2, l, h } });
  }
}

/** Relief des vieux logiciels : clair en haut à gauche, sombre en bas à droite. */
export function biseauter(f: Feuille, r: Rect, couleur: string, creux = false, epaisseur = 2): void {
  const [clair, sombre] = creux ? ['#7d7466', '#ffffff'] : ['#ffffff', '#7d7466'];
  rectangle(f.ctx, r, sombre);
  rectangle(f.ctx, { x: r.x, y: r.y, l: r.l - epaisseur, h: r.h - epaisseur }, clair);
  rectangle(f.ctx, { x: r.x + epaisseur, y: r.y + epaisseur, l: r.l - 2 * epaisseur, h: r.h - 2 * epaisseur }, couleur);
}

/** Bandes de chantier. */
export function hachurer(f: Feuille, r: Rect, clair: string, sombre: string, pas = 12): void {
  dansLeCadre(f, r, 0, () => {
    rectangle(f.ctx, r, clair);
    for (let x = r.x - r.h; x < r.x + r.l; x += pas * 2) {
      f.ctx.fillStyle = sombre;
      f.ctx.fill(new Path2D(`M${x} ${r.y + r.h}L${x + r.h} ${r.y}h${pas}L${x + pas} ${r.y + r.h}Z`));
    }
  });
}

/** Éclat d'étiquette promotionnelle. */
export function eclater(f: Feuille, x: number, y: number, rayon: number, pointes: number, couleur: string): void {
  f.ctx.beginPath();
  for (let i = 0; i < pointes * 2; i++) {
    const [r, angle] = [i % 2 ? rayon * 0.82 : rayon, (i * Math.PI) / pointes];
    f.ctx.lineTo(x + Math.cos(angle) * r, y + Math.sin(angle) * r);
  }
  f.ctx.closePath();
  f.ctx.fillStyle = couleur;
  f.ctx.fill();
}

const BRANCHES = 5;
const CREUX = 0.42;

/** Une rangée d'étoiles, dont `pleines` (même à moitié) en couleur. */
export function etoiles(f: Feuille, x: number, y: number, taille: number, pleines: number, couleur: string, vide = '#d9d6d2', nombre = 5): void {
  const pas = taille * 1.12;
  const tracer = (teinte: string): void => {
    f.ctx.beginPath();
    for (let n = 0; n < nombre; n++) {
      for (let i = 0; i < BRANCHES * 2; i++) {
        const rayon = (taille / 2) * (i % 2 ? CREUX : 1);
        const angle = (i * Math.PI) / BRANCHES - Math.PI / 2;
        const point = [x + n * pas + taille / 2 + Math.cos(angle) * rayon, y + taille / 2 + Math.sin(angle) * rayon] as const;
        if (i === 0) f.ctx.moveTo(...point);
        else f.ctx.lineTo(...point);
      }
      f.ctx.closePath();
    }
    f.ctx.fillStyle = teinte;
    f.ctx.fill();
  };
  tracer(vide);
  dansLeCadre(f, { x, y, l: pleines * pas, h: taille }, 0, () => tracer(couleur));
}

export function croix(f: Feuille, x: number, y: number, demi: number, couleur: string, epaisseur = 1.5): void {
  trait(f, x - demi, y - demi, x + demi, y + demi, couleur, epaisseur);
  trait(f, x - demi, y + demi, x + demi, y - demi, couleur, epaisseur);
}

export function fleche(f: Feuille, x: number, y: number, demi: number, couleur: string, sens: 1 | -1 = 1): void {
  f.ctx.fillStyle = couleur;
  f.ctx.fill(new Path2D(`M${x - demi * 0.7 * sens} ${y - demi}L${x + demi * sens} ${y}L${x - demi * 0.7 * sens} ${y + demi}Z`));
}

export function boutonLecture(f: Feuille, x: number, y: number, rayon: number, fondBouton = 'rgba(0, 0, 0, 0.62)', encre = '#ffffff'): void {
  disque(f.ctx, x, y, rayon, fondBouton);
  fleche(f, x + rayon * 0.06, y, rayon * 0.44, encre);
}
