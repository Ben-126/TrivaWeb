/**
 * Textes de la suite du site, copiés mot pour mot de IDEES.md (section 2 et « L'histoire »).
 * Espace insécable (U+00A0) avant « ? », « : » et dans les guillemets, comme dans film/contenu.ts.
 */
export type Moteur = 'apple' | 'local' | 'cle'

export interface TexteMoteur {
  readonly id: Moteur
  readonly nom: string
  readonly texte: string
  readonly precision?: string
  /** Ce que montre le petit trajet, pour les lecteurs d'écran. */
  readonly trajet: string
}

export const MOTEURS = {
  titre: 'Où va ta question\u00a0?',
  choix: [
    {
      id: 'apple',
      nom: 'Apple Intelligence',
      texte: "L'IA d'Apple répond sur ton iPhone, ou dans son cloud privé d'Apple pour les questions plus difficiles.",
      precision: "Le cloud privé d'Apple arrivera avec la sortie de Triva.",
      trajet: "L'IA est dans l'iPhone. La recherche sort vers le web.",
    },
    {
      id: 'local',
      nom: 'Modèle local',
      texte: "L'IA tourne dans ton iPhone. Tes questions ne partent chez aucune IA. Seule la recherche passe par le web.",
      trajet: "L'IA est dans l'iPhone. La recherche sort vers le web.",
    },
    {
      id: 'cle',
      nom: 'Ta propre clé',
      texte: "Tu choisis ton IA, et ta question part directement chez elle. Ta clé n'ouvre qu'une porte\u00a0: la sienne.",
      trajet: "L'IA est en dehors de l'iPhone. La recherche sort vers le web, la question sort vers l'IA choisie.",
    },
  ] as const satisfies readonly TexteMoteur[],
  /** Mots du schéma : le premier vient du storyboard 2, les deux autres sont à valider par Ben. */
  schema: { recherche: 'la recherche', question: 'ta question', ia: 'IA' },
} as const

export const VOYAGE = {
  titre: 'La même conversation, partout.', // storyboard 2, image 15
  precision: 'La synchronisation iCloud arrivera avec la sortie de Triva.',
  description: "Une clé bleue sort de l'iPhone, ouvre l'iPad, puis le Mac. Les trois écrans affichent la même conversation.",
} as const

export const HISTOIRE = {
  question: 'Pourquoi Triva existe\u00a0?',
  paragraphes: [
    "Parce que j'en avais marre.",
    "Marre d'envoyer mes données chez OpenAI, Google ou bien d'autres, sans savoir ce qu'ils allaient en faire.",
    "Je suis un jeune dev passionné, alors j'ai fait l'app que je voulais utiliser. Elle cherche, elle lit, elle trie, elle répond, et elle montre ses sources. Pas de compte, pas de pub, pas de serveur au milieu. Et si tu veux quand même une grande IA, c'est toi qui le décides.",
    'Triva arrive plus tard\u00a0: il reste quelques fonctions à brancher. En attendant, tu peux regarder comment elle est faite, tout le code est public.',
    'Et non, pas de cookies à accepter.',
  ],
  signature: 'Écrit par Ben, pas par une IA.',
} as const

export const FIN = {
  revoir: 'Revoir le film',
  auteur: 'Fait par Ben',
  liens: [
    { nom: 'Le code', adresse: 'https://github.com/Ben-126/Triva' },
    { nom: 'Aide', adresse: 'https://ben-126.github.io/Triva/assistance' },
    { nom: 'Confidentialité', adresse: 'https://ben-126.github.io/Triva/confidentialite' },
    { nom: 'Mentions légales', adresse: 'https://ben-126.github.io/Triva/mentions-legales' },
  ],
} as const

/** Textes de l'app elle-même (TrivaApp), les mêmes que dans film/surfaces, qui ne les exporte pas. */
export const APP = {
  badge: "Apple Intelligence · Sur l'appareil",
  legende: 'Aucune IA cloud utilisée',
  changer: 'Changer de moteur',
  avertissement:
    'Réponse générée par IA. Elle peut contenir des erreurs\u00a0: vérifie les sources. Pas un avis médical, juridique ou financier.',
  sources: 'Sources',
  licence: { avant: 'Wikipédia · ', lien: 'CC BY-SA 4.0' },
  invite: 'Pose ta question…',
  mode: 'Approfondie',
  images: 'Rechercher des images',
  videos: 'Rechercher des vidéos',
  onglets: [
    { nom: 'Recherche', icone: 'loupe' },
    { nom: 'Découvrir', icone: 'journal' },
    { nom: 'Bibliothèque', icone: 'horloge' },
    { nom: 'Favoris', icone: 'etoile' },
    { nom: 'Réglages', icone: 'engrenage' },
  ],
} as const
