/** « Partout chez elle. » en calculs purs : chaque image ne dépend que d'une position, en « écrans ». Le temps est dans lecteur.ts. */
import { borner } from '../trajet'

/** Longueur de chaque moment, en écrans : l'unité dans laquelle les images sont réglées. */
export const DUREES = { ile: 1.8, siri: 1.2, widget: 1, spotlight: 0.8, handoff: 2, mac: 1.7 } as const
export type Moment = keyof typeof DUREES
export const MOMENTS = ['ile', 'siri', 'widget', 'spotlight', 'handoff', 'mac'] as const satisfies readonly Moment[]
export const TOTAL = MOMENTS.reduce((somme, moment) => somme + DUREES[moment], 0)

export const parMoment = <T>(valeur: (moment: Moment) => T): Record<Moment, T> =>
  Object.fromEntries(MOMENTS.map((moment) => [moment, valeur(moment)])) as Record<Moment, T>

/** Où commence un moment, en écrans. */
export const debutDe = (moment: Moment): number =>
  MOMENTS.slice(0, MOMENTS.indexOf(moment)).reduce((somme, avant) => somme + DUREES[avant], 0)

/** Un état bien lisible de chaque moment : celui des six images de la version calme. */
export const IMAGE_FIXE = { ile: 0.48, siri: 0.5, widget: 0.36, spotlight: 0.8, handoff: 0.95, mac: 0.3 } as const satisfies Record<Moment, number>

type Passage = readonly [debut: number, fin: number]

const doux = (v: number): number => v * v * (3 - 2 * v)
const part = (t: number, [debut, fin]: Passage): number => doux(borner((t - debut) / (fin - debut)))
/** Arrive, reste, repart. */
const entre = (t: number, arrive: Passage, repart: Passage): number => part(t, arrive) * (1 - part(t, repart))

const SORTIE_PHRASE = 0.07 // écrans : l'ancienne phrase s'efface avant la fin de son moment
const FIN_DU_MAC = 0.82 // part du moment : le Mac ne change plus, sa phrase reste

/** La dernière image du dernier moment, en écrans : la partie est finie. */
export const FINI = debutDe('mac') + DUREES.mac * FIN_DU_MAC

/** La dernière image lisible d'un moment, phrase encore affichée : là où il s'arrête. */
export const finDe = (moment: Moment): number => (moment === 'mac' ? FINI : debutDe(moment) + DUREES[moment] - SORTIE_PHRASE)

/** Étape d'une recherche en cours : le rang dans ETAPES (textes.ts). */
export type Etape = 0 | 1 | 2 | 3

export interface EtatIphone {
  /** Triva ouverte sur la recherche en cours ; à 0, elle est rentrée dans l'île. */
  readonly recherche: number
  readonly etape: Etape
  readonly ileCompacte: number
  readonly ileDeployee: number
  /** L'appui long sur l'île, qui l'ouvre. */
  readonly doigtIle: number
  /** L'écran verrouillé, avec l'activité en direct : « Réponse prête ». */
  readonly verrou: number
  /** Siri ouverte : le voile sur l'écran d'accueil. */
  readonly siri: number
  /** L'échange avec Siri descend hors de l'écran. */
  readonly siriPart: number
  /** Les quatre répliques avec Siri. */
  readonly repliques: readonly [number, number, number, number]
  readonly raccourcis: number
  /** Les icônes de l'écran d'accueil ; à 0, il ne reste que le fond, pour Spotlight. */
  readonly icones: number
  readonly widget: number
  /** De près, sur la tranche où se trouve le bouton Action. */
  readonly approche: number
  /** Le doigt, contre le bouton. */
  readonly appui: number
  readonly bouton: number
  /** Le nom du bouton, à côté de l'iPhone. */
  readonly repere: number
  readonly ecoute: number
  readonly spotlight: number
  /** Lettres tapées dans Spotlight. */
  readonly lettres: number
  readonly resultat: number
  /** Le doigt sur le résultat de Spotlight. */
  readonly doigt: number
  readonly conversation: number
}

export interface EtatOrdinateur {
  /** L'icône de Triva dans le Dock, pour Handoff. */
  readonly icone: number
  /** L'icône grossie par le Dock, sous le pointeur. */
  readonly grossie: number
  readonly conversation: number
  readonly symbole: number
  readonly panneau: number
  readonly notes: number
  readonly selection: number
  readonly menu: number
  readonly services: number
  /** La question dans le champ, pas encore envoyée. */
  readonly brouillon: number
  /** Le Mac vu de près : combien (0 à 1), et vers où, du bord gauche (0) au bord droit (1). */
  readonly loupe: number
  readonly loupeVers: number
  /** Trajet du pointeur : 0 au repos, 1 sur le Dock, 2 sur la barre des menus, 3 sur le texte, 4 sur le service. */
  readonly pointeur: number
  readonly pointeurVisible: number
}

export interface EtatTablette {
  readonly icone: number
  /** Le doigt sur l'icône du Dock. */
  readonly doigt: number
  readonly conversation: number
}

export interface EtatAppareil {
  /** De sa grande place (0) à sa place dans la rangée (1). */
  readonly rang: number
  /** Décalage de côté, en largeurs d'écran : 1, il attend à droite ; -1, il est parti à gauche. */
  readonly glisse: number
}

/** Où sont les appareils. La caméra s'approche de l'iPad ou du Mac sans jamais défaire la rangée. */
export interface EtatScene {
  readonly iphone: EtatAppareil
  readonly ipad: EtatAppareil
  readonly mac: EtatAppareil
  readonly camera: { readonly ipad: number; readonly mac: number }
}

export interface EtatPartout {
  readonly moment: Moment
  readonly phrases: Readonly<Record<Moment, number>>
  /** Les précisions qui ne valent que pour une part de leur moment : le bouton Action, la barre des menus. */
  readonly precisions: Readonly<Partial<Record<Moment, number>>>
  readonly scene: EtatScene
  readonly iphone: EtatIphone
  readonly ipad: EtatTablette
  readonly mac: EtatOrdinateur
}

/** Le moment en cours à une position. */
export const momentA = (ecrans: number): Moment => MOMENTS.findLast((moment) => ecrans >= debutDe(moment)) ?? 'ile'

/** Avancement d'un moment, de 0 (pas commencé) à 1 (passé). */
const avancement = (ecrans: number, moment: Moment): number => borner((ecrans - debutDe(moment)) / DUREES[moment])

const ENTREE_PHRASE = 0.09
const ATTENTE_HANDOFF = 0.34 // côte à côte, l'iPhone libère d'abord le haut de l'écran ; seul, il ne bouge pas

function phrase(ecrans: number, moment: Moment, etroit: boolean): number {
  const debut = debutDe(moment)
  const fin = debut + DUREES[moment]
  const entree = debut + (moment === 'handoff' && !etroit ? ATTENTE_HANDOFF : 0)
  // La première aussi : tant que la scène n'est pas collée, le titre de la partie est seul à se lire.
  const arrivee = part(ecrans, [entree, entree + ENTREE_PHRASE])
  const depart = moment === 'mac' ? 0 : part(ecrans, [fin - SORTIE_PHRASE, fin])
  return arrivee * (1 - depart)
}

/**
 * Quand chaque étape remplace la précédente, dans le moment 1 : toutes pendant que l'île est étendue.
 * La fin n'y est pas : hors de l'app, iOS retire l'île dès que la réponse est prête. Elle s'affiche sur l'écran verrouillé.
 */
const DEBUTS_ETAPES = [0.37, 0.44, 0.51] as const

function etapeDe(t: number): Etape {
  return DEBUTS_ETAPES.filter((debut) => t >= debut).length as Etape
}

const CONVERSATION_OUVERTE = 0.1
const LETTRES: Passage = [0.27, 0.42]
const NOMBRE_DE_LETTRES = 4

/** Tout ce qui nomme le bouton Action : absent tant qu'on regarde le widget. */
const boutonAction = (widget: number): number => entre(widget, [0.29, 0.35], [0.82, 0.89])

function iphone(l: Readonly<Record<Moment, number>>): EtatIphone {
  const { ile, siri, widget, spotlight, handoff } = l
  return {
    recherche: 1 - part(ile, [0.04, 0.11]),
    etape: etapeDe(ile),
    ileCompacte: entre(ile, [0.08, 0.14], [0.75, 0.78]),
    ileDeployee: entre(ile, [0.255, 0.305], [0.585, 0.63]),
    doigtIle: entre(ile, [0.2, 0.235], [0.31, 0.35]),
    verrou: part(ile, [0.785, 0.845]) * (1 - part(siri, [0, 0.08])),
    siri: entre(siri, [0.08, 0.13], [0.59, 0.65]),
    siriPart: part(siri, [0.57, 0.65]),
    repliques: [part(siri, [0.1, 0.14]), part(siri, [0.17, 0.21]), part(siri, [0.25, 0.29]), part(siri, [0.33, 0.4])],
    raccourcis: part(siri, [0.65, 0.73]) * (1 - part(widget, [0, 0.09])),
    icones: 1 - part(spotlight, [0.11, 0.17]),
    widget: part(widget, [0.1, 0.17]) * (1 - part(spotlight, [0.11, 0.17])),
    approche: entre(widget, [0.37, 0.45], [0.66, 0.75]),
    appui: entre(widget, [0.42, 0.48], [0.67, 0.71]),
    bouton: entre(widget, [0.5, 0.54], [0.63, 0.67]),
    repere: boutonAction(widget),
    ecoute: part(widget, [0.56, 0.65]) * (1 - part(spotlight, [0, 0.11])),
    spotlight: handoff < CONVERSATION_OUVERTE ? part(spotlight, [0.17, 0.25]) : 0,
    lettres: Math.round(borner((spotlight - LETTRES[0]) / (LETTRES[1] - LETTRES[0])) * NOMBRE_DE_LETTRES),
    resultat: part(spotlight, [0.44, 0.51]),
    doigt: entre(handoff, [0, 0.025], [0.035, 0.05]),
    conversation: part(handoff, [0.03, CONVERSATION_OUVERTE]),
  }
}

interface Appareils {
  readonly scene: EtatScene
  readonly ipad: EtatTablette
  readonly handoffMac: Pick<EtatOrdinateur, 'icone' | 'grossie' | 'conversation' | 'pointeur' | 'pointeurVisible'>
}

/** Handoff côte à côte : la rangée entière, puis l'iPad de près, puis le Mac, puis de nouveau les trois. */
function coteACote(t: number, mac: number): Appareils {
  const arrive = 1 - part(t, [0.12, 0.22])
  const depart = part(mac, [0, 0.12])
  const versMac = part(t, [0.56, 0.64])
  return {
    scene: {
      iphone: { rang: part(t, [0.1, 0.2]), glisse: -depart },
      ipad: { rang: 1, glisse: arrive - depart },
      mac: { rang: 1 - part(mac, [0.02, 0.14]), glisse: arrive },
      camera: { ipad: part(t, [0.32, 0.4]) * (1 - versMac), mac: versMac * (1 - part(t, [0.84, 0.92])) },
    },
    ipad: { icone: part(t, [0.23, 0.3]), doigt: entre(t, [0.4, 0.425], [0.435, 0.45]), conversation: part(t, [0.43, 0.5]) },
    handoffMac: {
      icone: part(t, [0.23, 0.3]), grossie: entre(t, [0.65, 0.69], [0.73, 0.78]), conversation: part(t, [0.71, 0.78]),
      pointeur: part(t, [0.61, 0.69]), pointeurVisible: part(t, [0.57, 0.61]),
    },
  }
}

/** Handoff sur un téléphone : un appareil à la fois, au milieu. Le suivant pousse le précédent. */
function unParUn(t: number): Appareils {
  const [versIpad, versMac] = [part(t, [0.2, 0.3]), part(t, [0.58, 0.68])]
  return {
    scene: {
      iphone: { rang: 0, glisse: -versIpad },
      ipad: { rang: 0, glisse: 1 - versIpad - versMac },
      mac: { rang: 0, glisse: 1 - versMac },
      camera: { ipad: 0, mac: 0 },
    },
    ipad: { icone: part(t, [0.31, 0.37]), doigt: entre(t, [0.38, 0.41], [0.425, 0.44]), conversation: part(t, [0.42, 0.49]) },
    handoffMac: {
      icone: part(t, [0.69, 0.75]), grossie: entre(t, [0.79, 0.82], [0.86, 0.91]), conversation: part(t, [0.84, 0.91]),
      pointeur: part(t, [0.75, 0.82]), pointeurVisible: part(t, [0.71, 0.75]),
    },
  }
}

const VERS_LES_NOTES = 0.3 // part de la largeur du Mac
const VERS_LES_SERVICES: Passage = [0.38, 0.42]

function ordinateur(t: number, handoff: Appareils['handoffMac']): EtatOrdinateur {
  const versMenus = part(t, [0.13, 0.2])
  const versTexte = part(t, [0.41, 0.47])
  const versService = part(t, [0.56, 0.62])
  return {
    icone: handoff.icone * (1 - part(t, [0.09, 0.13])),
    grossie: handoff.grossie,
    conversation: handoff.conversation * (1 - part(t, [0.02, 0.09])),
    symbole: part(t, [0.09, 0.14]),
    panneau: entre(t, [0.2, 0.235], VERS_LES_SERVICES),
    notes: part(t, [0.405, 0.455]),
    selection: part(t, [0.47, 0.515]),
    menu: entre(t, [0.525, 0.55], [0.74, 0.755]),
    services: entre(t, [0.58, 0.605], [0.74, 0.755]),
    brouillon: part(t, [0.755, 0.81]),
    loupe: entre(t, [0.13, 0.2], [0.74, 0.81]),
    loupeVers: 1 - (1 - VERS_LES_NOTES) * part(t, [0.38, 0.46]),
    pointeur: handoff.pointeur + versMenus + versTexte + versService,
    pointeurVisible: handoff.pointeurVisible * (1 - part(t, [0.75, 0.78])),
  }
}

/** Toute la partie à une position, en écrans. etroit : un appareil à la fois. */
export function etatPartout(ecrans: number, etroit: boolean): EtatPartout {
  const local = parMoment((moment) => avancement(ecrans, moment))
  const appareils = etroit ? unParUn(local.handoff) : coteACote(local.handoff, local.mac)
  return {
    moment: momentA(ecrans),
    phrases: parMoment((moment) => phrase(ecrans, moment, etroit)),
    precisions: { widget: boutonAction(local.widget), mac: 1 - part(local.mac, VERS_LES_SERVICES) },
    scene: appareils.scene,
    iphone: iphone(local),
    ipad: appareils.ipad,
    mac: ordinateur(local.mac, appareils.handoffMac),
  }
}
