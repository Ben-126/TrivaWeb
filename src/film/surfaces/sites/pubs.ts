/** Les cinq pubs du bazar : cinq façons différentes d'être agaçant. */
import { PUBS, type Pub } from '../../contenu';
import { contour, disque, rectangle, type Rect, type Taille } from '../commun';
import { croix, dansLeCadre, ecrireDans, eclater, etiqueter, fond, pencher, photographier, titrer, trait, type Encre, type Feuille } from './feuille';
import { EN_LIGNE_DE_PUB as TEXTES } from './textes';

export const TAILLE_PUB: Taille = { largeur: 300, hauteur: 220 };

type Dessin = (f: Feuille, pub: Pub) => Rect;

function mention(f: Feuille, encre: string, voile: string): void {
  rectangle(f.ctx, { x: f.l - 66, y: 0, l: 66, h: 14 }, voile);
  titrer(f, TEXTES.annonce, { famille: 'arial', taille: 9, couleur: encre, interligne: 14 }, { x: f.l - 62, y: 0, l: 44 });
  croix(f, f.l - 8, 7, 3, encre, 1.2);
}

/** Les roues de la photo, en points de la pub. */
const ROUES = [{ x: 75, y: 128 }, { x: 231, y: 128 }] as const;
const RAYON_ROUE = 49;

/** Un beau vélo rouge, dont les roues ont été retirées avec soin. */
const velo: Dessin = (f, pub) => {
  const { ctx } = f;
  fond(f, '#ffd400');
  photographier(f, 'velo', { x: 0, y: 40, l: f.l, h: 144 }, { v: 0.63 });
  for (const { x, y } of ROUES) {
    disque(ctx, x, y, RAYON_ROUE, '#ffd400');
    ctx.setLineDash([6, 5]);
    ctx.strokeStyle = '#d3001c';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, RAYON_ROUE - 4, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ecrireDans(f, TEXTES.velo.roue, { famille: 'arial', taille: 12, graisse: 700, couleur: '#d3001c', interligne: 14 }, { x: x - 38, y: y - 21, l: 76, aligne: 'centre' });
  }
  titrer(f, pub.titre, { famille: 'grasse', taille: 27, graisse: 800, couleur: '#d3001c', interligne: 40 }, { x: 10, y: 0, l: 222 });
  eclater(f, 154, 72, 33, 14, '#d3001c');
  pencher(f, 154, 72, -0.14, (p) =>
    ecrireDans(p, TEXTES.velo.eclat, { famille: 'affiche', taille: 16, couleur: '#ffffff', interligne: 17 }, { x: 130, y: 55, l: 48, aligne: 'centre' }));
  titrer(f, pub.ligne, { famille: 'arial', taille: 13, graisse: 700, couleur: '#1c1c1c', interligne: 18 }, { x: 10, y: 186, l: 176 });
  titrer(f, TEXTES.velo.petit, { famille: 'arial', taille: 9.5, couleur: '#1c1c1c', interligne: 12 }, { x: 10, y: 204, l: 176 });
  mention(f, '#1c1c1c', '#ffd400');
  const r = { x: 194, y: 187, l: 98, h: 28 };
  rectangle(ctx, { ...r, y: r.y + 3 }, '#7d0011', 5);
  return etiqueter(f, r, pub.bouton, { famille: 'grasse', taille: 16, graisse: 800, couleur: '#ffffff' }, '#d3001c', 5);
};

/** Les soldes permanents : tout est énorme, sauf la différence de prix. */
const promo: Dessin = (f, pub) => {
  fond(f, '#ff2d78');
  dansLeCadre(f, { x: 0, y: 0, l: f.l, h: f.h }, 0, () => pencher(f, 150, 110, -0.42, (p) => {
    for (let y = -120; y < 340; y += 44) rectangle(p.ctx, { x: -80, y, l: 460, h: 22 }, '#f5206c');
  }));
  titrer(f, pub.titre, { famille: 'affiche', taille: 66, couleur: '#ffffff', interligne: 62 }, { x: 14, y: 10, l: 272, aligne: 'centre' }, 2);
  titrer(f, pub.ligne, { famille: 'arial', taille: 15, graisse: 700, couleur: '#ffffff', interligne: 20 }, { x: 14, y: 138, l: 272, aligne: 'centre' });
  const prix: Encre = { famille: 'affiche', taille: 27, couleur: '#ffffff', interligne: 36 };
  titrer(f, TEXTES.promo.avant, { ...prix, taille: 20 }, { x: 14, y: 168, l: 44 });
  trait(f, 11, 192, 54, 180, '#fff200', 3);
  pencher(f, 94, 186, -0.07, (p) => etiqueter(p, { x: 64, y: 168, l: 60, h: 36 }, TEXTES.promo.apres, { ...prix, couleur: '#1c1c1c' }, '#fff200', 4));
  mention(f, '#ffffff', '#c9004b');
  const r = etiqueter(f, { x: 146, y: 164, l: 142, h: 34 }, pub.bouton, { famille: 'arial', taille: 17, graisse: 700, couleur: '#ff2d78' }, '#ffffff', 3);
  titrer(f, TEXTES.promo.fin, { famille: 'arial', taille: 10.5, couleur: '#ffffff', interligne: 14 }, { x: 146, y: 201, l: 142, aligne: 'centre' });
  return r;
};

/** L'objet connecté : photo noir et blanc, notification inutile. */
const parapluie: Dessin = (f, pub) => {
  fond(f, '#111111');
  photographier(f, 'parapluie', { x: 0, y: 0, l: f.l, h: 122 }, { v: 0.4 });
  const bulle = { x: 42, y: 34, l: 216, h: 46 };
  rectangle(f.ctx, bulle, '#f7f7f7', 13);
  rectangle(f.ctx, { x: 51, y: 43, l: 28, h: 28 }, '#1c1c1c', 7);
  f.ctx.fillStyle = '#ffffff';
  f.ctx.fill(new Path2D('M65 48q7 9 7 13a7 7 0 0 1 -14 0q0 -4 7 -13Z'));
  titrer(f, TEXTES.parapluie.alerte, { famille: 'systeme', taille: 14, graisse: 600, couleur: '#1c1c1c', interligne: 18 }, { x: 88, y: 40, l: 162 });
  titrer(f, TEXTES.parapluie.quand, { famille: 'systeme', taille: 12, couleur: '#77777b', interligne: 16 }, { x: 88, y: 58, l: 162 });
  titrer(f, pub.titre, { famille: 'systeme', taille: 25, graisse: 700, couleur: '#ffffff', interligne: 32 }, { x: 16, y: 128, l: 268 });
  titrer(f, pub.ligne, { famille: 'systeme', taille: 14, couleur: '#c4c4c8', interligne: 19 }, { x: 16, y: 159, l: 268 });
  titrer(f, TEXTES.parapluie.batterie, { famille: 'systeme', taille: 11, couleur: '#8d8d92', interligne: 28 }, { x: 134, y: 184, l: 150 });
  mention(f, '#ffffff', '#111111');
  return etiqueter(f, { x: 16, y: 184, l: 108, h: 28 }, pub.bouton, { famille: 'systeme', taille: 14, graisse: 600, couleur: '#111111' }, '#ffffff', 14);
};

/** L'organisme de formation : programme sérieux, métier d'avenir. */
const nuage: Dessin = (f, pub) => {
  photographier(f, 'nuages', { x: 0, y: 0, l: f.l, h: f.h }, { v: 0.6 });
  rectangle(f.ctx, { x: 0, y: 0, l: 182, h: f.h }, '#00694a');
  titrer(f, pub.titre, { famille: 'ronde', taille: 25, graisse: 700, couleur: '#ffffff', interligne: 28 }, { x: 14, y: 14, l: 156 }, 2);
  titrer(f, pub.ligne, { famille: 'ronde', taille: 14, couleur: '#ffe27a', interligne: 19 }, { x: 14, y: 76, l: 156 });
  TEXTES.nuage.jours.forEach((jour, i) => {
    const y = 102 + i * 20;
    f.ctx.strokeStyle = '#ffe27a';
    f.ctx.lineWidth = 2.2;
    f.ctx.stroke(new Path2D(`M15 ${y + 9}l4 5 8 -10`));
    titrer(f, jour, { famille: 'ronde', taille: 14, couleur: '#ffffff', interligne: 19 }, { x: 34, y, l: 140 });
  });
  etiqueter(f, { x: 190, y: 190, l: 102, h: 22 }, TEXTES.nuage.sigle, { famille: 'arial', taille: 11, graisse: 700, couleur: '#00694a' }, '#ffffff', 3);
  mention(f, '#00694a', '#ffffff');
  return etiqueter(f, { x: 14, y: 174, l: 136, h: 34 }, pub.bouton, { famille: 'ronde', taille: 17, graisse: 700, couleur: '#00402d' }, '#ffe27a', 5);
};

/** Les deux verres en cœur, en points de la photo (760 x 305) : gauche, droite. Le haut et la pointe sont communs. */
const VERRES = [[27, 341], [415, 723]] as const;
const LUNETTES = { largeur: 760, hauteur: 305, haut: 12, creux: 34, pointe: 268 } as const;

/** Les lunettes découpées dans leur photo : sans son fond gris, on voit le ciel derrière. */
function poserLunettes(f: Feuille, x: number, y: number, l: number): void {
  const { largeur, hauteur, haut, creux, pointe } = LUNETTES;
  const contours = new Path2D();
  for (const [g, d] of VERRES) {
    const [m, flanc] = [(g + d) / 2, 110];
    contours.addPath(new Path2D(`M${m} ${creux}C${m - 30} ${haut - 8} ${g} ${haut - 10} ${g} ${flanc}C${g + 6} 190 ${m - 60} 235 ${m} ${pointe}C${m + 60} 235 ${d - 6} 190 ${d} ${flanc}C${d} ${haut - 10} ${m + 30} ${haut - 8} ${m} ${creux}Z`));
  }
  f.ctx.save();
  f.ctx.translate(x, y);
  f.ctx.scale(l / largeur, l / largeur);
  f.ctx.strokeStyle = '#7c4a3a';
  f.ctx.lineWidth = 15;
  f.ctx.stroke(new Path2D('M330 84Q378 62 426 84'));
  f.ctx.clip(contours);
  photographier(f, 'lunettes', { x: 0, y: 0, l: largeur, h: hauteur });
  f.ctx.restore();
}

/** Le téléachat : la preuve par deux photos identiques. */
const lunettes: Dessin = (f, pub) => {
  fond(f, '#ff6a00');
  titrer(f, pub.titre, { famille: 'grasse', taille: 21, graisse: 800, couleur: '#ffffff', interligne: 26 }, { x: 12, y: 12, l: 212 }, 2);
  const [sans, avec] = [{ x: 12, y: 70, l: 134, h: 92 }, { x: 154, y: 70, l: 134, h: 92 }];
  for (const r of [sans, avec]) {
    photographier(f, 'ciel', r, { v: 0.42 });
    contour(f.ctx, r, '#ffffff', 0, 3);
  }
  poserLunettes(f, avec.x + 7, avec.y + 14, 120);
  const etiquette: Encre = { famille: 'arial', taille: 12, graisse: 700, couleur: '#1c1c1c' };
  etiqueter(f, { x: 18, y: 142, l: 44, h: 16 }, TEXTES.lunettes.sans, etiquette, '#ffffff');
  etiqueter(f, { x: 160, y: 142, l: 44, h: 16 }, TEXTES.lunettes.avec, etiquette, '#ffffff');
  mention(f, '#1c1c1c', '#ffb27d');
  eclater(f, 256, 46, 30, 12, '#fff200');
  pencher(f, 256, 46, 0.12, (p) =>
    titrer(p, TEXTES.lunettes.prix, { famille: 'affiche', taille: 22, couleur: '#d3001c', interligne: 28 }, { x: 232, y: 32, l: 48, aligne: 'centre' }));
  ecrireDans(f, pub.ligne, { famille: 'arial', taille: 15, graisse: 700, couleur: '#ffffff', interligne: 19 }, { x: 12, y: 172, l: 160 });
  return etiqueter(f, { x: 186, y: 173, l: 102, h: 36 }, pub.bouton, { famille: 'grasse', taille: 18, graisse: 800, couleur: '#ffffff' }, '#1c1c1c', 4);
};

const DESSINS: readonly Dessin[] = [velo, promo, parapluie, nuage, lunettes];

/** Dessine la pub et renvoie son bouton. */
export function dessinerPub(f: Feuille, index: number): Rect[] {
  const pub = PUBS[index];
  const dessiner = DESSINS[index];
  if (!pub || !dessiner) throw new RangeError(`Pub inconnue : ${index}`);
  return [dessiner(f, pub)];
}
