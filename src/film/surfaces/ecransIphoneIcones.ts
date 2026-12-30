/**
 * Les apps qui entourent Triva sur l'accueil : des pictogrammes à nous, blancs sur tuile sombre, sans marque ni logo.
 * Chaque dessin tient dans un carré de 24 x 24.
 */
import { ecrire, police, type Contexte, type Rect, type TexteDessine } from './commun';
import { verre } from './ecranTrivaHabillage';
import { dessiner } from './icones';

type Dessin = Parameters<typeof dessiner>[1];

export interface App {
  readonly nom: string;
  readonly dessin: Dessin;
}

const TUILE = '#1c1c1e';
const BLANC = '#f2f2f4';
const PART_DU_DESSIN = 0.62; // du côté de la tuile
const RAYON = 14;

const ROND = (x: number, y: number, r: number): string => `M${x + r} ${y}a${r} ${r} 0 1 1 ${-2 * r} 0a${r} ${r} 0 1 1 ${2 * r} 0z`;

const CALENDRIER: Dessin = {
  aplat: `M6 4.5h12a3 3 0 0 1 3 3v10.500a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V7.500a3 3 0 0 1 3-3zM4.8 9.800V17.600a1.2 1.2 0 0 0 1.2 1.200h12a1.2 1.2 0 0 0 1.2-1.200V9.800z${ROND(8, 12.8, 1.1)}${ROND(12, 12.8, 1.1)}${ROND(16, 12.8, 1.1)}${ROND(8, 16.2, 1.1)}${ROND(12, 16.2, 1.1)}`,
  trait: 'M8 3v2.500M16 3v2.5', epaisseur: 1.7,
};
const PHOTOS: Dessin = {
  aplat: `M5 18.500l5-5.800a1 1 0 0 1 1.5 0l2.5 2.9 1.5-1.600a1 1 0 0 1 1.5 0l3.5 4v.5a1.5 1.5 0 0 1-1.5 1.500H5.500A1.5 1.5 0 0 1 4 18.500z${ROND(15.8, 9, 1.7)}`,
  trait: 'M5.5 4.500h13a2.5 2.5 0 0 1 2.5 2.500v10a2.5 2.5 0 0 1-2.5 2.500h-13A2.5 2.5 0 0 1 3 17V7a2.5 2.5 0 0 1 2.5-2.500z', epaisseur: 1.6,
};
const CAMERA: Dessin = {
  aplat: `M9.3 4.500h5.400a1.5 1.5 0 0 1 1.3.7l.9 1.500h2.300A2.6 2.6 0 0 1 21.8 9.300v7.800a2.6 2.6 0 0 1-2.6 2.600H4.800a2.6 2.6 0 0 1-2.6-2.600V9.300a2.6 2.6 0 0 1 2.6-2.600h2.300l.9-1.500a1.5 1.5 0 0 1 1.3-.7z${ROND(12, 13, 4.3)}${ROND(12, 13, 2.8)}`,
};
const HORLOGE: Dessin = { trait: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0zM12 6.800V12l3.5 2.2', epaisseur: 1.8 };
const METEO: Dessin = {
  aplat: 'M7.2 20a4.2 4.2 0 0 1-.5-8.370 5.6 5.6 0 0 1 10.7-1.030A4.750 4.750 0 0 1 17.5 20z',
  trait: 'M16.7 3.200v1.300M21.1 5.200l-.9.900M22.6 9.800h-1.2', epaisseur: 1.6,
};
const NOTES: Dessin = {
  aplat: 'M7 3h7.500L19.5 8v10.500A2.5 2.5 0 0 1 17 21H7a2.5 2.5 0 0 1-2.5-2.500v-13A2.5 2.5 0 0 1 7 3zM8.2 11.200a.7.7 0 0 0 0 1.400h7.600a.7.7 0 0 0 0-1.400zM8.2 15a.7.7 0 0 0 0 1.400h5a.7.7 0 0 0 0-1.400zM13.7 4.800V8a.8.8 0 0 0 .8.8h3.200z',
};
const TACHES: Dessin = { trait: 'M3.5 6.300l1.5 1.5 2.5-3M3.5 12.500L5 14l2.5-3M3.5 18.700l1.5 1.5 2.5-3M11 6.500h9.500M11 12.700h9.500M11 18.900h9.5', epaisseur: 1.8 };
const LIVRES: Dessin = {
  aplat: 'M11.3 6.300C9.3 4.9 6.5 4.3 3.5 4.500a1 1 0 0 0-1 1v11.700a1 1 0 0 0 1.1 1c2.9-.2 5.6.3 7.7 1.700zM12.7 6.300c2-1.4 4.8-2 7.8-1.800a1 1 0 0 1 1 1v11.700a1 1 0 0 1-1.1 1c-2.9-.2-5.6.3-7.7 1.700z',
};
const SANTE: Dessin = { aplat: 'M12 20.300C9 18.2 3 14.2 3 9.300A4.7 4.7 0 0 1 12 7a4.7 4.7 0 0 1 9 2.300c0 4.9-6 8.9-9 11z' };
const CALCULETTE: Dessin = {
  aplat: `M7.5 2.800h9A2.7 2.7 0 0 1 19.2 5.500v13a2.7 2.7 0 0 1-2.7 2.700h-9a2.7 2.7 0 0 1-2.7-2.700v-13a2.7 2.7 0 0 1 2.7-2.700zM8 5.300a.8.8 0 0 0-.8.8v2.200a.8.8 0 0 0 .8.8h8a.8.8 0 0 0 .8-.8V6.100a.8.8 0 0 0-.8-.8z${[8.3, 12, 15.7].flatMap((x) => [12.6, 16.8].map((y) => ROND(x, y, 1.25))).join('')}`,
};
const FICHIERS: Dessin = {
  aplat: 'M4.7 4.800h4.500a2 2 0 0 1 1.4.6l1.2 1.200h7.500a2.3 2.3 0 0 1 2.3 2.300v.4H2.400V7.100a2.3 2.3 0 0 1 2.3-2.300zM2.4 10.800h19.200v6.300a2.3 2.3 0 0 1-2.3 2.300H4.700a2.3 2.3 0 0 1-2.3-2.300z',
};
const CARTES: Dessin = { aplat: `M12 21.700C9.2 19 5 14.6 5 10a7 7 0 0 1 14 0c0 4.6-4.2 9-7 11.700z${ROND(12, 9.8, 2.6)}` };
const VOIX: Dessin = { trait: 'M3 10.500v3M6 7.500v9M9 4.500v15M12 8.500v7M15 6v12M18 9v6M21 10.800v2.4', epaisseur: 1.7 };
const JEUX: Dessin = {
  aplat: `M7.2 6.500h9.600c3 0 5 4.5 5.2 8.6.1 2.9-2.8 3.8-4.5 1.700L16 15H8l-1.5 1.800C4.8 18.9 1.9 18 2 15.1 2.2 11 4.2 6.5 7.2 6.500zM7.4 8.700v1.400H6v1.400h1.400v1.400h1.400v-1.400h1.400v-1.400H8.800V8.700z${ROND(15.2, 12, 0.95)}${ROND(17.3, 9.7, 0.95)}`,
};
const REGLAGES: Dessin = { trait: 'M3 7h9.500M17.5 7H21M3 17h3.500M11.5 17H21M17.5 7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0zM11.5 17a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0z', epaisseur: 1.8 };
const TELEPHONE: Dessin = { aplat: 'M7.1 3.100l1.5-.1a1.3 1.3 0 0 1 1.3.8l1.3 3.200a1.3 1.3 0 0 1-.4 1.500L9.1 9.900a12.5 12.5 0 0 0 5 5l1.4-1.700a1.3 1.3 0 0 1 1.5-.4l3.2 1.300a1.3 1.3 0 0 1 .8 1.300l-.1 1.500a4 4 0 0 1-4.3 3.900C9.5 20.2 3.8 14.5 3.2 7.400A4 4 0 0 1 7.1 3.100z' };
const MESSAGES: Dessin = { aplat: 'M12 3.800c5.3 0 9.5 3.4 9.5 7.700s-4.2 7.7-9.5 7.700a11.6 11.6 0 0 1-2.7-.3c-1.1.9-2.7 1.5-4.5 1.600a.4.4 0 0 1-.3-.7c.8-.8 1.3-1.7 1.4-2.6-2.1-1.4-3.4-3.5-3.4-5.7 0-4.3 4.2-7.7 9.5-7.700z' };
const NAVIGATEUR: Dessin = { trait: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0zM3 12h18M12 3c5 5 5 13 0 18M12 3c-5 5-5 13 0 18', epaisseur: 1.6 };
const MUSIQUE: Dessin = { aplat: 'M20 3.600v12.300a2.9 2.5 0 1 1-1.7-2.300V7.300L10 9v9.400a2.9 2.5 0 1 1-1.7-2.300V6.200a1 1 0 0 1 .8-1l9.7-2.400a1 1 0 0 1 1.2.8z' };

/** Rangée par rangée ; null : la place de Triva. */
export const APPS: readonly (readonly (App | null)[])[] = [
  [{ nom: 'Calendrier', dessin: CALENDRIER }, { nom: 'Photos', dessin: PHOTOS }, { nom: 'Caméra', dessin: CAMERA }, { nom: 'Horloge', dessin: HORLOGE }],
  [{ nom: 'Météo', dessin: METEO }, null, { nom: 'Notes', dessin: NOTES }, { nom: 'Tâches', dessin: TACHES }],
  [{ nom: 'Livres', dessin: LIVRES }, { nom: 'Santé', dessin: SANTE }, { nom: 'Calculette', dessin: CALCULETTE }, { nom: 'Fichiers', dessin: FICHIERS }],
  [{ nom: 'Cartes', dessin: CARTES }, { nom: 'Voix', dessin: VOIX }, { nom: 'Jeux', dessin: JEUX }, { nom: 'Réglages', dessin: REGLAGES }],
];
/** Dans le dock, les apps n'ont pas de nom, comme sur un iPhone. */
export const DOCK: readonly Dessin[] = [TELEPHONE, NAVIGATEUR, MESSAGES, MUSIQUE];

export const LAMPE: Dessin = { aplat: `M7.3 2.500h9.400v1.900H7.300zM7.3 5.900h9.400c0 2.4-2.1 3.2-2.1 5.300v8.800a1.5 1.5 0 0 1-1.5 1.500h-2.200a1.5 1.5 0 0 1-1.5-1.500v-8.800c0-2.1-2.1-2.9-2.1-5.300z${ROND(12, 13, 1.1)}` };
export const APPAREIL_PHOTO = CAMERA;

export function dessinerTuile(ctx: Contexte, r: Rect, dessin: Dessin): void {
  verre(ctx, r, RAYON, TUILE);
  dessiner(ctx, dessin, { x: r.x + r.l / 2, y: r.y + r.h / 2 }, r.l * PART_DU_DESSIN, BLANC);
}

export function ecrireNom(ctx: Contexte, journal: TexteDessine[], nom: string, r: Rect, largeurMax: number): void {
  ecrire(ctx, journal, nom, { fonte: police(12, 500), couleur: '#fff', interligne: 16 }, { x: r.x + r.l / 2, y: r.y + r.h + 6, largeurMax, aligne: 'centre' });
}
