/**
 * Textes de la partie A. Mots et phrases : IDEES.md, section 2, mot pour mot. Textes de l'app : TrivaApp.
 * Espace insécable (U+00A0) avant « ? » et « : », comme dans film/contenu.ts.
 */
export const ECRANS = ['sources', 'images', 'modes', 'hors', 'decouvrir'] as const
export type Ecran = (typeof ECRANS)[number]

export const TITRE = "L'app en vrai"
export const NOM_ECRAN = "Triva sur l'iPhone"

export const MOTS: Readonly<Record<Ecran, { readonly mot: string; readonly phrase: string }>> = {
  sources: { mot: 'Sources', phrase: 'Chaque phrase a sa source.' },
  images: { mot: 'Images', phrase: 'Des images aussi, quand tu veux.' },
  modes: { mot: 'Modes', phrase: 'Rapide, Approfondie ou Fiable.' },
  hors: { mot: 'Hors connexion', phrase: 'Même sans Internet, elle répond.' },
  decouvrir: { mot: 'Découvrir', phrase: 'Pas de question\u00a0? Découvre.' },
}

export type Mode = 'rapide' | 'approfondie' | 'fiable'

/** Core/Search/ResponseMode.swift */
export const MODES: readonly { readonly id: Mode; readonly nom: string; readonly texte: string }[] = [
  { id: 'rapide', nom: 'Rapide', texte: 'Réponse directe, sans détour, pour une question simple.' },
  { id: 'approfondie', nom: 'Approfondie', texte: 'Recherche plus large et réponse structurée en plusieurs parties.' },
  { id: 'fiable', nom: 'Fiable', texte: 'Se limite aux sources les plus vérifiables disponibles.' },
]

export const ACCUEIL = {
  titre: 'Que veux-tu savoir\u00a0?',
  section: 'Essaie',
  exemples: ['Pourquoi la tour Eiffel a-t-elle été construite\u00a0?', 'Comment se forme un trou noir\u00a0?'],
} as const

export const HORS = {
  etat: 'Hors connexion\u00a0: le modèle répond sans recherche, donc sans source.',
  mention: 'Hors connexion, sans source',
  // Vraie réponse de Triva ; sa troisième phrase, fautive, n'est pas montrée.
  reponse: 'La couleur bleue du ciel provient de la diffusion de la lumière du soleil. La lumière est composée de différentes couleurs, mais la lumière bleue est la plus dispersée.',
  avion: 'Mode Avion',
} as const

export const MEDIAS_TEXTE = {
  images: 'Images',
  videos: 'Vidéos',
  /** Notre schéma : le site d'où il vient, c'est celui-ci. */
  schema: {
    domaine: 'trivaweb.vercel.app',
    description: "Schéma\u00a0: la lumière du Soleil traverse l'air. Le rouge passe presque tout droit, le bleu rebondit dans tous les sens et nous arrive de partout.",
  },
  video: {
    titre: 'Why Is the Sky Blue?', domaine: 'spaceplace.nasa.gov', adresse: 'https://spaceplace.nasa.gov/blue-sky/en/',
    duree: '0:16', dureeISO: 'PT16S', // nos deux extraits (VIDEOS_NASA)
  },
} as const

/** Commandes du lecteur, lues par les lecteurs d'écran ; seule la panne se voit. */
export const LECTEUR = {
  jouer: 'Lire',
  pause: 'Pause',
  avancement: 'Avancement de la vidéo',
  description: "Vidéo sans son\u00a0: un prisme sépare la lumière blanche en couleurs, puis le bleu rebondit sur l'air.",
  panne: 'La vidéo ne peut pas être lue ici.',
} as const

export const BOUTONS = {
  fermer: 'Fermer',
  ouvrir: 'Ouvrir la source',
  mode: 'Mode de réponse',
  source: (numero: number): string => `Source ${numero}`,
} as const

export type Vignette = 'batterie' | 'wifi' | 'maison' | 'affiches' | 'terrain' | 'serie'

export interface Article {
  readonly age: string
  readonly titre: string
  readonly extrait?: string
  readonly vignette?: Vignette
}

/** Articles inventés, repris des aperçus de TrivaApp (DiscoverPreviewData) : aucun vrai média. */
export const DECOUVRIR = {
  titre: 'Découvrir',
  tout: 'Tout',
  sujets: 'Sujets',
  source: 'Journal Exemple',
  rubriques: [
    { nom: 'Tech', articles: [
      { age: 'il y a 2 heures', titre: 'Les batteries solides passent le cap de la production en série', extrait: "Plusieurs constructeurs annoncent leurs premiers modèles équipés pour l'an prochain.", vignette: 'batterie' },
      { age: 'il y a 9 heures', titre: 'Un nouveau standard Wi-Fi promet des débits doublés à la maison', vignette: 'wifi' },
    ] },
    { nom: 'Finance', articles: [
      { age: 'il y a 2 heures', titre: "Les taux d'emprunt baissent pour le troisième mois consécutif", extrait: 'Les courtiers observent un retour progressif des primo-accédants.', vignette: 'maison' },
      { age: 'il y a 9 heures', titre: "Les PME misent sur l'export face à un marché intérieur atone" },
    ] },
    { nom: 'Art & Culture', articles: [
      { age: 'il y a 2 heures', titre: "Une exposition retrace un siècle d'affiches de cinéma", extrait: 'Plus de deux cents pièces originales, dont certaines jamais montrées.', vignette: 'affiches' },
    ] },
    { nom: 'Sport', articles: [
      { age: 'il y a 2 heures', titre: 'Le club local décroche sa place en demi-finale', extrait: 'Une victoire arrachée dans les dernières minutes, devant un stade comble.', vignette: 'terrain' },
    ] },
    { nom: 'Divertissement', articles: [
      { age: 'il y a 2 heures', titre: "La série phare de l'automne annonce une deuxième saison", vignette: 'serie' },
    ] },
  ] satisfies readonly { readonly nom: string; readonly articles: readonly Article[] }[],
} as const
