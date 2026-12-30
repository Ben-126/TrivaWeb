/**
 * Les petits textes qui remplissent les faux sites, les pubs et les fenêtres.
 * Nouveaux, dans le ton de Ben : à valider. Les noms, titres, lignes et boutons déjà validés sont dans contenu.ts.
 */

const ESPACE = '\u00a0';

/** Pose les espaces insécables de la typographie française. */
function composer<T>(textes: T): T {
  if (typeof textes === 'string') {
    return textes.replace(/ ([?!:;%€»])/g, `${ESPACE}$1`).replace(/« /g, `«${ESPACE}`).replace(/n° /g, `n°${ESPACE}`).replace(/(\d) (\d{3})/g, `$1${ESPACE}$2`) as T;
  }
  if (Array.isArray(textes)) return textes.map(composer) as T;
  if (textes && typeof textes === 'object') {
    return Object.fromEntries(Object.entries(textes).map(([cle, valeur]) => [cle, composer(valeur)])) as T;
  }
  return textes;
}

export const COMPLOT = composer({
  devise: 'Fondé hier. Censuré demain.',
  tampon: 'PREUVE N° 1',
  legende: 'Cette salade est verte. Le ciel aussi. Coïncidence ?',
  paragraphes: [
    'Qui paie la peinture ? On pose juste la question, très fort.',
    'Un pigeon nous a tout raconté. Depuis, il s\'est envolé.',
    'Mon beau-frère a appelé le ciel. Personne n\'a décroché.',
  ],
  alerte: 'Partagez avant qu\'ils effacent cette page !',
  aveu: 'Elle a déjà été effacée deux fois. C\'était nous.',
  compteur: 'Personnes réveillées : 14',
  aussi: 'À lire avant qu\'il soit trop tard',
  liens: ['La Lune nous suit en voiture', 'On a compté les nuages : il en manque un', 'La pluie tombe toujours vers le bas. Pourquoi ?'],
});

export const TOP = composer({
  auteur: 'Par la rédaction, qui n\'a pas dormi',
  suite: ['7. Celui-là, presque turquoise.', '6. Le 7, mais assis.', '5. Bleu, vu de dos.'],
  bouton: 'Voir le n° 6',
  sousBouton: 'après 3 publicités',
  partages: '12 partages, dont 11 par erreur',
});

export const INFOS = composer({
  direct: 'EN DIRECT',
  heure: '14:07',
  edition: 'Édition spéciale, jour 4',
  fil: 'En continu',
  depeches: [
    ['14:06', 'Le ciel n\'a pas bougé'],
    ['14:03', 'Un pigeon passe, la rédaction s\'emballe'],
    ['13:58', 'Le sol, lui, est resté en bas'],
    ['13:41', 'On nous signale un deuxième bout de ciel'],
    ['13:12', 'Fin du suspense : il fait jour'],
  ],
  defilant: 'URGENT : rien à signaler     MÉTÉO : du ciel partout     BOURSE : les nuages en baisse',
  expert: 'Notre expert : « Il est haut. Très haut. »',
  credit: 'Image : notre fenêtre',
});

export const ECOLE = composer({
  lecon: 'Leçon 1 sur 1',
  tableau: 'parce que',
  retenir: 'À retenir : parce que.',
  exercice: 'Exercice. Pourquoi ?',
  choix: ['Parce que', 'Parce que, mais plus fort', 'Les deux'],
  note: '20/20',
  duree: 'Durée du cours : 4 secondes, récré comprise.',
  prochain: 'Prochain cours : la mer, en 2 mots.',
  eleves: 'Déjà 3 élèves, dont une chaise.',
});

export const TONTON = composer({
  accueil: 'Bienvenue sur mon blog !!!',
  menu: ['Accueil', 'Mon genou', 'Mon autre genou', 'Mes photos (1)', 'Livre d\'or (1)'],
  legende: 'Mon baromètre. Il est jaloux du genou.',
  previsions: 'Demain : soleil à gauche du genou, on verra pour la droite.',
  visiteur: 'Vous êtes le visiteur n°',
  compteur: '0000014',
  fidele: 'Les 13 autres, c\'est moi.',
  travaux: 'SITE EN TRAVAUX DEPUIS 2003',
  message: '« Super blog. » Signé : Tonton',
});

export const AVIS = composer({
  produit: 'Le ciel, modèle de jour',
  vendeur: 'Vendu par : inconnu. Livré : partout.',
  note: '2,0',
  nombre: '2 841 avis',
  auteurs: ['Josiane, a regardé une fois', 'Marc, habite dessous', 'Un nuage anonyme'],
  autres: ['« Trop haut, impossible à essayer. »', '« Reçu gris. Je garde quand même. »'],
  reponse: 'Réponse du vendeur : « … »',
  verifie: 'Regard vérifié',
  bouton: 'Donner mon avis',
});

export const FORUM = composer({
  chemin: 'Accueil > Le ciel > Disputes',
  membres: [
    { pseudo: 'JeSaisTout', rang: 'A toujours raison', messages: 'Messages : 48 212' },
    { pseudo: 'NainDeJardin', rang: 'Vit dehors', messages: 'Messages : 7' },
    { pseudo: 'Lampadaire', rang: 'Éclairé', messages: 'Messages : 0,5' },
  ],
  citation: 'JeSaisTout a écrit :',
  signature: 'Je me suis trompé une fois. En pensant m\'être trompé.',
  question: 'Quelqu\'un a lu la question ?',
  dates: ['Hier, 23:58', 'Hier, 23:59', 'Aujourd\'hui, 00:00'],
  pages: ['1', '2', '3', '…', '311', '312'],
  bilan: '312 pages, 0 réponse.',
});

export const SONDAGE = composer({
  camps: ['BLEU', 'PAS BLEU'],
  votants: '100 votants, dont mon chat',
  deja: 'Vous avez déjà voté. Revotez.',
  marge: 'Marge d\'erreur : oui.',
  demain: 'Demain : le vert, pour ou contre ?',
  bouton: 'Voter encore',
  final: 'Résultats définitifs jusqu\'à ce soir',
});

export const VOISINE = composer({
  devise: 'Tout ce qui se dit rue des Lilas',
  exclu: 'EXCLU !',
  legende: 'L\'échelle, en pleine nuit, vers 14 h.',
  rubrique: 'Elle a dit aussi',
  potins: ['Le 12 a changé de rideaux. Encore.', 'Le chat du 8 mène une double vie.', 'Le facteur siffle faux, et il le sait.'],
  fiable: 'Fiabilité : elle est formelle.',
  secret: 'Un secret ? Dites-le-lui, ça ira plus vite.',
});

export const DIAPORAMA = composer({
  suivant: 'Suivant',
  compteur: '1/27',
  reste: 'Encore 26 photos. Courage.',
  bientot: 'Photo 2 : le même, de plus près.',
  gache: 'La 14 est floue. Voilà.',
});

export const EN_LIGNE_DE_PUB = composer({
  annonce: 'Publicité',
  velo: { eclat: '100 % cadre', roue: 'roue vendue séparément', petit: 'Jeu gratuit, roues payantes.' },
  promo: { avant: '99 €', apres: '99 €', fin: 'Fin de l\'offre : jamais' },
  parapluie: { alerte: 'Vous êtes mouillé.', quand: 'maintenant', batterie: 'Autonomie : une averse' },
  nuage: { jours: ['Jour 1 : flotter', 'Jour 2 : gonfler', 'Jour 3 : pleuvoir'], sigle: 'Cours en altitude' },
  lunettes: { sans: 'Sans', avec: 'Avec', prix: '49 €' },
});

export const FENETRES = composer({
  site: 'Un site que vous ne connaissez pas',
  notifications: 'Pour vous prévenir que le ciel est encore là.',
  abonnement: { prix: '1 €', detail: 'le premier mois. Ensuite, c\'est une surprise.', article: 'Le ciel est bleu parce qu\'il' },
  depart: 'On commençait à peine à vous déranger.',
  avis: 'Note minimale : 5 étoiles.',
  cookies: [
    'Nous et nos 846 amis tenons beaucoup à votre vie privée.',
    'On vous repose la question, au cas où.',
    'Le bouton « Non » est en vacances.',
    'Ils sortent du four. Ils ont froid. Ils ont fait 847 kilomètres.',
  ],
  reglages: ['Nécessaires', 'Pas nécessaires', 'Au chocolat'],
});

export const BONNES = composer([
  {
    titre: 'La couleur du ciel',
    avant: ['Par temps clair, le ciel paraît bleu en plein jour, puis orangé ou rouge quand le Soleil se couche.'],
    sousTitre: 'La diffusion de la lumière',
    apres: [
      'La lumière du Soleil semble blanche, mais elle contient toutes les couleurs. Dans l\'air, elle rencontre des molécules bien plus petites que sa longueur d\'onde.',
      'Ces molécules dévient beaucoup plus le bleu que le rouge. Ce phénomène s\'appelle la diffusion de Rayleigh.',
    ],
  },
  {
    titre: 'Comprendre le ciel',
    avant: [],
    sousTitre: 'Et le soir ?',
    apres: [
      'Au coucher du Soleil, la lumière traverse une couche d\'air bien plus épaisse. Le bleu s\'est dispersé en chemin : il reste surtout l\'orange et le rouge.',
      'Les gouttes des nuages, plus grosses, dispersent toutes les couleurs de la même façon. Voilà pourquoi ils sont blancs.',
    ],
  },
  {
    titre: 'Pourquoi pas violet ?',
    avant: ['Le violet est pourtant encore plus dévié que le bleu.'],
    sousTitre: 'Deux autres raisons',
    apres: [
      'Une partie du violet est absorbée très haut dans l\'atmosphère.',
      'Nos yeux voient bien mieux le bleu que le violet.',
    ],
  },
] as const);
