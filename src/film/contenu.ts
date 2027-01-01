/**
 * Textes du film : données pures, en lecture seule.
 *
 * Sources : IDEES.md (sections 1, 3 et 9) et visuels/storyboard-2 (questions flottantes).
 * Les textes du bazar (gros titres, faux textes, lignes de pub, boutons) sont nouveaux :
 * à valider par Ben.
 *
 * Typographie : apostrophe droite comme dans IDEES.md et dans l'app ; espace
 * insécable (U+00A0) avant « ? », « ! », « : », « % » et dans les guillemets.
 */

export type Qualite = 'bonne' | 'mauvaise';

export interface Site {
  readonly nom: string;
  readonly titre: string;
  readonly lignes: readonly string[];
  /** Couleur du bandeau. Jamais de bleu : il est réservé à la clé, aux fils et aux citations. */
  readonly bandeau: string;
  readonly qualite: Qualite;
}

export interface Pub {
  readonly titre: string;
  readonly ligne: string;
  readonly bouton: string;
}

export interface PopUp {
  readonly titre: string;
  readonly boutons: readonly string[];
}

export interface PageSansNom {
  readonly phrase: string;
  readonly qualite: 'bonne';
}

export interface Source {
  readonly numero: 1 | 2 | 3;
  /** Nom affiché en texte seulement, sans logo. */
  readonly nom: string;
  readonly titre: string;
  readonly domaine: string;
}

export const QUESTION = 'Pourquoi le ciel est bleu\u00a0?';

/** Les questions qui flottent autour de la question principale (storyboard 2, image 1). */
export const QUESTIONS_FLOTTANTES = [
  'Est-ce que les poissons dorment\u00a0?',
  'Qui a inventé les frites\u00a0?',
  'Quel vélo pour 300\u00a0€\u00a0?',
  'Pourquoi on bâille\u00a0?',
  'Combien pèse un nuage\u00a0?',
  'Comment naît un volcan\u00a0?',
  'Les chats voient-ils la nuit\u00a0?',
  'C\'est loin, Mars\u00a0?',
] as const satisfies readonly string[];

export const MOTS = {
  chercher: 'Chercher.',
  trier: 'Trier.',
  repondre: 'Répondre.',
} as const;

/** Les autres phrases du film, copiées de IDEES.md. */
export const PHRASES_DU_FILM = {
  cle: 'C\'est toi qui as la clé.',
  deverrouiller: 'Glisse vers le haut pour déverrouiller',
  nom: 'Triva',
  revelation: 'Tout ce que tu viens de voir, Triva le fait gratuitement, et en quelques secondes.',
  passer: 'Passer le film',
  creditVideo: 'Vidéo\u00a0: Courtesy NASA/JPL-Caltech',
} as const;

/** Les dix sites inventés du bazar, tous à jeter. */
export const SITES = [
  {
    nom: 'Ce qu\'on vous cache',
    titre: 'LE CIEL SERAIT VERT\u00a0!',
    lignes: ['Ils ne veulent pas que vous leviez la tête.', 'Nos preuves\u00a0: une photo de salade.'],
    bandeau: '#e4002b',
    qualite: 'mauvaise',
  },
  {
    nom: 'Top 10 des bleus',
    titre: 'Le n°\u00a07 est presque turquoise',
    lignes: ['10. Bleu.', '9. Un autre bleu.', '8. Le bleu d\'avant, en plus grand.'],
    bandeau: '#7a00d6',
    qualite: 'mauvaise',
  },
  {
    nom: 'Infos Plus Plus',
    titre: 'ALERTE\u00a0: le ciel toujours en haut',
    lignes: ['Notre envoyé spécial confirme.', 'Plus d\'informations dès que nous en aurons.'],
    bandeau: '#ff6a00',
    qualite: 'mauvaise',
  },
  {
    nom: 'Science facile',
    titre: 'Le ciel expliqué en 1 mot',
    lignes: ['Le mot est\u00a0: «\u00a0parce que\u00a0».', 'Merci d\'avoir suivi ce cours.'],
    bandeau: '#00875a',
    qualite: 'mauvaise',
  },
  {
    nom: 'Le Blog de Tonton Météo',
    titre: 'Mon genou annonce du bleu',
    lignes: ['Quand il gratte, c\'est ciel dégagé.', 'Quand il ne gratte pas, aussi.', 'Bisous à toute la famille.'],
    bandeau: '#8a5a2b',
    qualite: 'mauvaise',
  },
  {
    nom: 'CielMonAvis',
    titre: 'Ciel du jour\u00a0: 2 étoiles sur 5',
    lignes: ['«\u00a0Trop bleu à mon goût.\u00a0»', '«\u00a0Livré avec un nuage en moins.\u00a0»'],
    bandeau: '#c2185b',
    qualite: 'mauvaise',
  },
  {
    nom: 'Forum des gens sûrs d\'eux',
    titre: 'RE\u00a0: RE\u00a0: RE\u00a0: c\'est la mer, point',
    lignes: ['«\u00a0Je le sais, c\'est tout.\u00a0»', '«\u00a0Moi aussi je le sais, mais l\'inverse.\u00a0»', 'Sujet fermé à la page 312.'],
    bandeau: '#455a64',
    qualite: 'mauvaise',
  },
  {
    nom: 'Bleu ou pas bleu\u00a0?',
    titre: 'Votez maintenant',
    lignes: ['Bleu\u00a0: 51\u00a0%.', 'Pas bleu\u00a0: 48\u00a0%.', 'Sans les yeux\u00a0: 1\u00a0%.'],
    bandeau: '#d81b1b',
    qualite: 'mauvaise',
  },
  {
    nom: 'MaVoisineLaDit',
    titre: 'C\'est quelqu\'un qui repeint la nuit',
    lignes: ['Elle l\'a vu depuis sa fenêtre.', 'Enfin, elle a vu une échelle.'],
    bandeau: '#e91e8c',
    qualite: 'mauvaise',
  },
  {
    nom: '27 photos de ciel (la 14 va vous étonner)',
    titre: 'Photo 1 sur 27',
    lignes: ['Voici un ciel.', 'Cliquez sur «\u00a0Suivant\u00a0» pour voir le même.'],
    bandeau: '#f2b600',
    qualite: 'mauvaise',
  },
] as const satisfies readonly Site[];

export const PUBS = [
  { titre: 'Gagnez un vélo\u00a0!!', ligne: 'Roues vendues séparément.', bouton: 'Je joue' },
  { titre: '-70\u00a0% aujourd\'hui', ligne: 'Demain aussi. Hier aussi.', bouton: 'J\'en profite' },
  { titre: 'Parapluie connecté', ligne: 'Il vous prévient que vous êtes mouillé.', bouton: 'Commander' },
  { titre: 'Devenez nuage en 3 jours', ligne: 'Aucun diplôme demandé.', bouton: 'Je m\'inscris' },
  { titre: 'Lunettes pour voir le bleu', ligne: 'Ça marche aussi sans.', bouton: 'Voir' },
] as const satisfies readonly Pub[];

export const POP_UP_COOKIES = 'Accepter les 847 cookies\u00a0?';

export const POP_UPS = [
  { titre: POP_UP_COOKIES, boutons: ['Tout accepter', 'Plus tard'] },
  { titre: 'Activer les notifications\u00a0?', boutons: ['Oui', 'Bien sûr'] },
  { titre: 'Abonnez-vous pour lire la suite', boutons: ['S\'abonner', 'Ne pas lire la suite'] },
  { titre: 'Vous partez déjà\u00a0?', boutons: ['Rester', 'Rester encore'] },
  { titre: 'Votre avis sur cette fenêtre', boutons: ['J\'adore', 'J\'aime beaucoup'] },
] as const satisfies readonly PopUp[];

/** Le gag : les boutons de la fenêtre des cookies à chacun de ses quatre retours. */
export const RETOURS_DES_COOKIES = [
  ['Tout accepter', 'Plus tard'],
  ['Accepter', 'Accepter aussi'],
  ['OUI', 'OUI\u00a0!'],
  ['Allez…', 'S\'il te plaît'],
] as const satisfies readonly (readonly string[])[];

// Trois vraies phrases de Triva, mot pour mot (sans le point final ni la citation).
const PHRASE_1 =
  'La couleur du ciel résulte de l\'interaction entre la lumière du Soleil et les molécules et particules de l\'atmosphère terrestre';
const PHRASE_2 =
  'Le ciel nous apparaît bleu car les particules qui le composent diffusent majoritairement les longueurs d\'onde bleues';
const PHRASE_3 = 'Le Soleil émet plus de longueurs d\'onde bleues que de longueurs d\'onde violettes';

/** Les trois pages gardées au tri : sans nom, chacune avec sa phrase. */
export const BONNES_PAGES = [
  { phrase: `${PHRASE_1}.`, qualite: 'bonne' },
  { phrase: `${PHRASE_2}.`, qualite: 'bonne' },
  { phrase: `${PHRASE_3}.`, qualite: 'bonne' },
] as const satisfies readonly PageSansNom[];

export const REPONSE = {
  question: QUESTION,
  phrases: [`${PHRASE_1} [1].`, `${PHRASE_2} [2].`, `${PHRASE_3} [3].`],
  sources: [
    { numero: 1, nom: 'Wikipédia', titre: 'Couleur du ciel', domaine: 'fr.wikipedia.org' },
    { numero: 2, nom: 'Météo-France', titre: 'Pourquoi le ciel est-il bleu\u00a0?', domaine: 'meteofrance.com' },
    // Titre sans espace avant « ? » : c'est le titre exact de la page.
    {
      numero: 3,
      nom: 'Centre des sciences de Montréal',
      titre: 'Pourquoi le ciel est-il bleu?',
      domaine: 'centredessciencesdemontreal.com',
    },
  ],
} as const satisfies {
  readonly question: string;
  readonly phrases: readonly [string, string, string];
  readonly sources: readonly [Source, Source, Source];
};
