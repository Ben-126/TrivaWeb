import { QUESTION, QUESTIONS_FLOTTANTES, REPONSE } from '../../film/contenu'
import { TITRE_CONVERSATION } from '../textes'
import type { Moment } from './progression'

/**
 * Textes de « Partout chez elle. » : les phrases viennent de IDEES.md (« C bis »), les textes des écrans du code de
 * TrivaApp (fichier Swift noté à côté). Espace insécable (U+00A0) avant « ? », « : » et dans les guillemets.
 */
export interface TexteMoment {
  /** Le mot à toucher pour revoir le moment, une fois la partie finie. */
  readonly mot: string
  readonly phrase: string
  readonly precision?: string
  /** Pour les lecteurs d'écran : ce que les appareils dessinés montrent. */
  readonly description: string
}

export const PARTOUT = {
  titre: 'Partout chez elle.',
  sousTitre: "Triva s'intègre à ton iPhone, ton iPad et ton Mac.",
  /** Si l'essai sur un vrai iPhone échoue : « Quitte l'app, garde un œil dessus. » (décision de Ben). */
  moments: {
    ile: {
      mot: 'Dynamic Island',
      phrase: 'Tu peux partir. Elle continue.',
      description: "Dynamic Island\u00a0: la recherche continue hors de Triva, puis l'écran verrouillé affiche «\u00a0Réponse prête\u00a0».",
    },
    siri: {
      mot: 'Siri', phrase: "Demande, sans ouvrir l'app.", precision: 'Quelques améliorations arriveront avec la sortie de Triva.',
      description: 'Siri pose ta question à Triva et lit la réponse. Dans Raccourcis, cinq actions de Triva.',
    },
    widget: {
      mot: 'Widget', phrase: 'Une question\u00a0? Un geste.', precision: 'Le bouton Action se règle dans les Réglages.',
      description: "Le widget ouvre une nouvelle question. Le bouton Action ouvre Triva, prête à t'écouter.",
    },
    spotlight: { mot: 'Spotlight', phrase: 'Retrouve ce que tu as déjà demandé.', description: 'Dans Spotlight, le mot «\u00a0ciel\u00a0» retrouve la conversation.' },
    handoff: {
      mot: 'Handoff',
      phrase: 'Commence ici, finis là.', precision: "Handoff passe la conversation d'un appareil à l'autre, directement.",
      description: "Avec Handoff, la conversation de l'iPhone s'ouvre sur l'iPad, puis sur le Mac.",
    },
    mac: {
      mot: 'Mac', phrase: 'Toujours en haut de ton écran.', precision: 'À activer dans les Réglages.',
      description: "Sur le Mac, Triva s'ouvre depuis la barre des menus, ou depuis un texte sélectionné, par le menu Services.",
    },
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

/** Relevé dans Raccourcis sur la vraie app, dans son ordre : la liste des actions de Triva. */
export const RACCOURCIS = {
  app: 'Triva',
  actions: ["Chercher dans l'historique", 'Choisir le mode de réponse', 'Ouvrir une conversation', 'Ouvrir une nouvelle recherche', 'Poser une question à Triva'],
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
