import { QUESTION, QUESTIONS_FLOTTANTES, REPONSE } from '../../film/contenu'
import { TITRE_CONVERSATION } from '../textes'
import type { Moment } from './progression'

/**
 * Textes de « Partout chez elle. » : les phrases viennent de IDEES.md (« C bis »), les textes des écrans du code de
 * TrivaApp (fichier Swift noté à côté). Espace insécable (U+00A0) avant « ? », « : » et dans les guillemets.
 */
export interface TexteMoment {
  readonly phrase: string
  readonly precision?: string
}

export const PARTOUT = {
  titre: 'Partout chez elle.',
  sousTitre: "Triva s'intègre à ton iPhone, ton iPad et ton Mac.",
  /** Si l'essai sur un vrai iPhone échoue : « Quitte l'app, garde un œil dessus. » (décision de Ben). */
  moments: {
    ile: { phrase: 'Tu peux partir. Elle continue.' },
    siri: { phrase: "Demande, sans ouvrir l'app." },
    widget: { phrase: 'Une question\u00a0? Un geste.' },
    spotlight: { phrase: 'Retrouve ce que tu as déjà demandé.' },
    handoff: { phrase: 'Commence ici, finis là.', precision: "Handoff passe la conversation d'un appareil à l'autre, directement." },
    mac: { phrase: 'Toujours en haut de ton écran.', precision: 'À activer dans les Réglages.' },
  } satisfies Record<Moment, TexteMoment>,
} as const

/** SearchActivityStage.swift, dans l'ordre d'une recherche. La dernière étape ne se voit que sur l'écran verrouillé. */
export const ETAPES = ['Réflexion…', 'Recherche des sources…', 'Lecture de 3 sources', 'Rédaction…'] as const
export const REPONSE_PRETE = 'Réponse prête'
export const SOURCES_LUES = String(REPONSE.sources.length)

/** TrivaShortcuts.swift et AskTrivaIntent.swift. Siri lit la réponse sans les numéros de sources. */
export const SIRI = {
  demande: 'Demande à Triva',
  relance: 'Quelle est ta question\u00a0?',
  question: QUESTION,
  reponse: REPONSE.phrases[0].replace(/\s\[\d\]/, ''),
} as const

export const RACCOURCIS = {
  titre: 'Raccourcis',
  app: 'Triva',
  actions: [
    { nom: 'Poser une question', icone: 'bulle' },
    { nom: 'Nouvelle recherche', icone: 'ecrire' },
    { nom: 'Question à la voix', icone: 'micro' },
    { nom: "Chercher dans l'historique", icone: 'loupe' },
    { nom: 'Ouvrir une conversation', icone: 'horloge' },
  ],
} as const

/** QuickSearchWidgetViews.swift, vue neutre : aucune question montrée, comme par défaut dans l'app. */
export const WIDGET = { geste: 'Nouvelle question', app: 'Triva', bouton: 'Bouton Action' } as const

/** Écran de recherche vide de l'app, et DictationStatusLine.swift. */
export const ACCUEIL = {
  titre: 'Que veux-tu savoir\u00a0?',
  essaie: 'Essaie',
  suggestions: ['Pourquoi la tour Eiffel a-t-elle été construite\u00a0?', 'Comment se forme un trou noir\u00a0?'],
  ecoute: "Je t'écoute…",
  nouvelle: 'Nouvelle recherche',
} as const

/** Relevé dans Spotlight sur la vraie app : le nom de l'app, puis l'icône et le titre, sans date. */
export const SPOTLIGHT = { mot: 'ciel', app: 'Triva', titre: TITRE_CONVERSATION } as const

/** MenuBarSearchPanel.swift et Config/Triva-macOS-Info.plist. */
export const MAC = {
  bureau: 'Finder',
  app: 'Triva',
  champ: 'Pose ta question',
  recentes: 'Récentes',
  conversations: [TITRE_CONVERSATION, QUESTIONS_FLOTTANTES[4], QUESTIONS_FLOTTANTES[5]],
  ouvrir: 'Ouvrir Triva',
  notes: { app: 'Notes', titre: 'Questions en vrac', lignes: [QUESTIONS_FLOTTANTES[1], QUESTION, QUESTIONS_FLOTTANTES[3]] },
  menu: ['Couper', 'Copier', 'Coller'],
  services: 'Services',
  service: 'Rechercher avec Triva',
} as const
