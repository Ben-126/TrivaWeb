/**
 * Textes de la suite du site, copiés mot pour mot de IDEES.md (section 2 et « L'histoire »).
 * Espace insécable (U+00A0) avant « ? », « : » et dans les guillemets, comme dans film/contenu.ts.
 */
/** Le titre que Triva donne à la conversation du film : elle réécrit la question, que la bulle garde telle que tapée. */
export const TITRE_CONVERSATION = 'Pourquoi le ciel est-il bleu\u00a0?'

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
      texte: "L'IA d'Apple répond sur ton iPhone ou, si tu le choisis, dans le cloud privé d'Apple.",
      precision: "Le cloud privé d'Apple arrivera avec la sortie de Triva.",
      trajet: "L'IA est dans l'iPhone ou, si tu le choisis, dans le cloud privé d'Apple. La recherche sort vers le web.",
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
  /** Mots de la scène : « la recherche » vient du storyboard 2, « cloud privé d'Apple » du texte de Ben. */
  schema: { recherche: 'la recherche', question: 'ta question', ia: 'IA', cloud: "cloud privé d'Apple" },
  /** Le badge que l'app affiche vraiment pour chaque moteur (TrivaApp, AIEngineOption+PrivacyBadge.swift). */
  badges: {
    apple: { texte: "Apple Intelligence · Sur l'appareil", legende: 'Aucune IA cloud utilisée' },
    local: { texte: "Modèle local (MLX) · Sur l'appareil", legende: 'Aucune IA cloud utilisée' },
    cle: { texte: 'Clé API personnelle', legende: 'Envoyé directement à ton fournisseur — jamais à un serveur Triva' },
  } satisfies Record<Moteur, { readonly texte: string; readonly legende: string }>,
} as const

export const VOYAGE = {
  titre: 'La même conversation, sur tous tes appareils.', // décision de Ben, 2026-12-31
  precision: 'La synchronisation iCloud arrivera avec la sortie de Triva.',
  description: "Une clé bleue sort de l'iPhone, ouvre l'iPad, puis le Mac. Les trois écrans affichent la même conversation.",
} as const

/** L'écran verrouillé, comme celui du film (film/surfaces/ecransIphone.ts, qui ne les exporte pas). */
export const VERROU = { heure: '09:41', date: 'mercredi 9 septembre', dateBarre: 'mer. 9 sept.' } as const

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
  auteur: 'Fait par Ben Podrojsky',
  liens: [
    { nom: 'Le code', adresse: 'https://github.com/Ben-126/Triva' },
    { nom: 'Aide', adresse: 'https://ben-126.github.io/Triva/assistance' },
    { nom: 'Confidentialité', adresse: './confidentialite/' },
    { nom: 'Mentions légales', adresse: './mentions-legales/' },
    { nom: 'Crédits', adresse: './credits/' },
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
  nouvelle: 'Nouvelle recherche',
  mode: 'Approfondie',
  images: 'Rechercher des images',
  videos: 'Rechercher des vidéos',
  creuser: 'À creuser',
  suggestions: ["Qu'est-ce qui cause la couleur de la lumière du Soleil\u00a0?", "Pourquoi la lumière change-t-elle de direction dans l'atmosphère\u00a0?"],
  onglets: [
    { nom: 'Recherche', icone: 'loupe' },
    { nom: 'Découvrir', icone: 'journal' },
    { nom: 'Bibliothèque', icone: 'horloge' },
    { nom: 'Favoris', icone: 'etoile' },
    { nom: 'Réglages', icone: 'engrenage' },
  ],
} as const
