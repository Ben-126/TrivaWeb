/** « Partout chez elle. » en calculs purs : tout dépend du défilement, donc tout se rejoue à l'envers. */
import { borner } from '../trajet'

/** Durée de chaque moment, en hauteurs d'écran défilées. */
export const DUREES = { ile: 1.8, siri: 1.05, widget: 0.9, spotlight: 0.75, handoff: 1.8, mac: 1.6 } as const
export type Moment = keyof typeof DUREES
export const MOMENTS = ['ile', 'siri', 'widget', 'spotlight', 'handoff', 'mac'] as const satisfies readonly Moment[]
export const TOTAL = MOMENTS.reduce((somme, moment) => somme + DUREES[moment], 0)

export const parMoment = <T>(valeur: (moment: Moment) => T): Record<Moment, T> =>
  Object.fromEntries(MOMENTS.map((moment) => [moment, valeur(moment)])) as Record<Moment, T>

/** Où commence un moment, en hauteurs d'écran. */
export const debutDe = (moment: Moment): number =>
  MOMENTS.slice(0, MOMENTS.indexOf(moment)).reduce((somme, avant) => somme + DUREES[avant], 0)

/** Un état bien lisible de chaque moment : celui des six images de la version calme. */
export const IMAGE_FIXE = { ile: 0.6, siri: 0.6, widget: 0.46, spotlight: 0.8, handoff: 0.9, mac: 0.38 } as const satisfies Record<Moment, number>

type Passage = readonly [debut: number, fin: number]

const doux = (v: number): number => v * v * (3 - 2 * v)
const part = (t: number, [debut, fin]: Passage): number => doux(borner((t - debut) / (fin - debut)))
/** Arrive, reste, repart. */
const entre = (t: number, arrive: Passage, repart: Passage): number => part(t, arrive) * (1 - part(t, repart))

/** Étape d'une recherche : le rang dans ETAPES (textes.ts). */
export type Etape = 0 | 1 | 2 | 3 | 4

export interface EtatIphone {
  /** Triva ouverte sur la recherche en cours ; à 0, elle est rentrée dans l'île. */
  readonly recherche: number
  readonly etape: Etape
  readonly ileCompacte: number
  readonly ileDeployee: number
  readonly siri: number
  /** Les quatre répliques avec Siri. */
  readonly repliques: readonly [number, number, number, number]
  readonly raccourcis: number
  readonly widget: number
  readonly bouton: number
  /** Le nom du bouton, à côté de l'iPhone. */
  readonly repere: number
  readonly ecoute: number
  readonly spotlight: number
  /** Lettres tapées dans Spotlight. */
  readonly lettres: number
  readonly resultat: number
  readonly conversation: number
}

export interface EtatOrdinateur {
  /** L'icône de Triva dans le Dock, pour Handoff. */
  readonly icone: number
  readonly conversation: number
  readonly symbole: number
  readonly panneau: number
  readonly notes: number
  readonly selection: number
  readonly menu: number
  readonly services: number
  /** La question dans le champ, pas encore envoyée. */
  readonly brouillon: number
  /** Trajet du pointeur : 0 au repos, 1 sur le Dock, 2 sur la barre des menus, 3 sur le texte, 4 sur le service. */
  readonly pointeur: number
  readonly pointeurVisible: number
}

export interface EtatTablette {
  readonly icone: number
  readonly conversation: number
}

/** Où sont les appareils. rang : de sa grande place (0) à sa place dans la rangée (1). */
export interface EtatScene {
  readonly iphone: { readonly present: number; readonly rang: number }
  readonly ipad: { readonly present: number }
  readonly mac: { readonly present: number; readonly rang: number }
}

export interface EtatPartout {
  readonly moment: Moment
  readonly phrases: Readonly<Record<Moment, number>>
  readonly scene: EtatScene
  readonly iphone: EtatIphone
  readonly ipad: EtatTablette
  readonly mac: EtatOrdinateur
}

/** Avancement d'un moment, de 0 (pas commencé) à 1 (passé). */
const avancement = (ecrans: number, moment: Moment): number => borner((ecrans - debutDe(moment)) / DUREES[moment])

const SORTIE_PHRASE = 0.07 // écrans : l'ancienne phrase s'efface avant la fin de son moment
const ENTREE_PHRASE = 0.09
const ATTENTE_HANDOFF = 0.24 // l'iPhone libère d'abord le haut de l'écran

function phrase(ecrans: number, moment: Moment): number {
  const debut = debutDe(moment)
  const fin = debut + DUREES[moment]
  const entree = debut + (moment === 'handoff' ? ATTENTE_HANDOFF : 0)
  const arrivee = moment === 'ile' ? 1 : part(ecrans, [entree, entree + ENTREE_PHRASE])
  const depart = moment === 'mac' ? 0 : part(ecrans, [fin - SORTIE_PHRASE, fin])
  return arrivee * (1 - depart)
}

/** Quand chaque étape remplace la précédente, dans le moment 1. */
const DEBUTS_ETAPES = [0.07, 0.36, 0.62, 0.77] as const

function etapeDe(t: number): Etape {
  return DEBUTS_ETAPES.filter((debut) => t >= debut).length as Etape
}

const LETTRES: Passage = [0.26, 0.48]
const NOMBRE_DE_LETTRES = 4

function iphone(l: Readonly<Record<Moment, number>>): EtatIphone {
  const { ile, siri, widget, spotlight, handoff } = l
  return {
    recherche: 1 - part(ile, [0.14, 0.25]),
    etape: etapeDe(ile),
    ileCompacte: part(ile, [0.2, 0.28]) * (1 - part(siri, [0, 0.07])),
    ileDeployee: entre(ile, [0.45, 0.53], [0.9, 0.97]),
    siri: entre(siri, [0.03, 0.12], [0.68, 0.76]),
    repliques: [part(siri, [0.09, 0.15]), part(siri, [0.19, 0.25]), part(siri, [0.31, 0.37]), part(siri, [0.43, 0.51])],
    raccourcis: part(siri, [0.66, 0.75]) * (1 - part(widget, [0, 0.1])),
    widget: part(widget, [0.08, 0.2]) * (1 - part(spotlight, [0.1, 0.2])),
    bouton: entre(widget, [0.48, 0.53], [0.57, 0.63]),
    repere: entre(widget, [0.36, 0.44], [0.86, 0.94]),
    ecoute: part(widget, [0.55, 0.66]) * (1 - part(spotlight, [0, 0.12])),
    spotlight: part(spotlight, [0.1, 0.22]) * (1 - part(handoff, [0.05, 0.1])),
    lettres: Math.round(borner((spotlight - LETTRES[0]) / (LETTRES[1] - LETTRES[0])) * NOMBRE_DE_LETTRES),
    resultat: part(spotlight, [0.46, 0.58]),
    conversation: part(handoff, [0, 0.07]),
  }
}

interface Appareils {
  readonly scene: EtatScene
  readonly ipad: EtatTablette
  readonly handoffMac: Pick<EtatOrdinateur, 'icone' | 'conversation' | 'pointeur' | 'pointeurVisible'>
}

/** Handoff côte à côte : iPhone, iPad et Mac dans la même rangée. */
function coteACote(t: number, mac: number): Appareils {
  const reste = 1 - part(mac, [0, 0.1])
  return {
    scene: {
      iphone: { present: reste, rang: part(t, [0.05, 0.2]) },
      ipad: { present: part(t, [0.16, 0.28]) * reste },
      mac: { present: part(t, [0.2, 0.32]), rang: 1 - part(mac, [0.02, 0.15]) },
    },
    ipad: { icone: part(t, [0.38, 0.45]), conversation: part(t, [0.6, 0.71]) },
    handoffMac: {
      icone: part(t, [0.38, 0.45]), conversation: part(t, [0.6, 0.71]),
      pointeur: part(t, [0.48, 0.58]), pointeurVisible: part(t, [0.42, 0.48]),
    },
  }
}

/** Handoff sur un téléphone : un appareil à la fois, au milieu. Ils se croisent : jamais d'écran vide entre deux. */
function unParUn(t: number): Appareils {
  return {
    scene: {
      iphone: { present: 1 - part(t, [0.2, 0.28]), rang: 0 },
      ipad: { present: entre(t, [0.23, 0.31], [0.59, 0.67]) },
      mac: { present: part(t, [0.62, 0.7]), rang: 0 },
    },
    ipad: { icone: part(t, [0.34, 0.39]), conversation: part(t, [0.44, 0.51]) },
    handoffMac: {
      icone: part(t, [0.73, 0.77]), conversation: part(t, [0.84, 0.9]),
      pointeur: part(t, [0.77, 0.83]), pointeurVisible: part(t, [0.74, 0.77]),
    },
  }
}

function ordinateur(t: number, handoff: Appareils['handoffMac']): EtatOrdinateur {
  const versMenus = part(t, [0.15, 0.23])
  const versTexte = part(t, [0.47, 0.55])
  const versService = part(t, [0.68, 0.76])
  return {
    icone: handoff.icone * (1 - part(t, [0.06, 0.12])),
    conversation: handoff.conversation * (1 - part(t, [0.03, 0.11])),
    symbole: part(t, [0.1, 0.16]),
    panneau: entre(t, [0.24, 0.29], [0.44, 0.48]),
    notes: part(t, [0.45, 0.52]),
    selection: part(t, [0.55, 0.6]),
    menu: entre(t, [0.61, 0.65], [0.82, 0.85]),
    services: entre(t, [0.7, 0.74], [0.82, 0.85]),
    brouillon: part(t, [0.84, 0.91]),
    pointeur: handoff.pointeur + versMenus + versTexte + versService,
    pointeurVisible: handoff.pointeurVisible * (1 - part(t, [0.84, 0.88])),
  }
}

/** Toute la partie à un point du défilement. ecrans : hauteurs d'écran parcourues. etroit : un appareil à la fois. */
export function etatPartout(ecrans: number, etroit: boolean): EtatPartout {
  const local = parMoment((moment) => avancement(ecrans, moment))
  const appareils = etroit ? unParUn(local.handoff) : coteACote(local.handoff, local.mac)
  return {
    moment: MOMENTS.findLast((moment) => ecrans >= debutDe(moment)) ?? 'ile',
    phrases: parMoment((moment) => phrase(ecrans, moment)),
    scene: appareils.scene,
    iphone: iphone(local),
    ipad: appareils.ipad,
    mac: ordinateur(local.mac, appareils.handoffMac),
  }
}
