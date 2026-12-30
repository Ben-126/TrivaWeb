import { REPONSE } from '../../film/contenu'
import { ACCENT } from '../../film/surfaces/ecranTrivaHabillage'
import { MEDIAS } from '../../film/surfaces/medias'
import { creer, creerIcone } from '../dom'
import { APP } from '../textes'
import { creerTrace, creerVignette } from './icones'
import { ACCUEIL, BOUTONS, DECOUVRIR, HORS, MEDIAS_TEXTE, MODES, type Article, type Mode } from './textes'
import { creerTouche } from './touche'

/** Ce que l'écran demande quand on le touche. */
export interface Gestes {
  montrerImages(): void
  ouvrirSource(numero: number): void
  agrandirSchema(): void
  choisirMode(mode: Mode): void
}

const GRIS_ACTIONS = '#6d6d6d'

const section = (texte: string): HTMLElement => creer('div', { classe: 'x-section', texte })
const legende = (texte: string): HTMLElement => creer('p', { classe: 'x-legende', texte })
const bulle = (): HTMLElement => creer('p', { classe: 'x-bulle' }, creer('span', { texte: REPONSE.question }))

/** Le haut de « Recherche » : quel moteur répond, et s'il est coupé du web. */
function moteur(etat?: string): HTMLElement {
  const lignes = [
    creer('p', { classe: 'x-badge' }, creerIcone('cadenas', ACCENT), creer('span', { texte: APP.badge })),
    creer('p', { classe: 'x-legende', texte: APP.legende }),
    creer('span', { classe: 'x-pilule x-moteur-bouton' }, creer('span', { texte: APP.changer })),
  ]
  if (etat) lignes.push(creer('p', { classe: 'x-etat-reseau' }, creerTrace('sansWifi'), etat))
  return creer('div', { classe: 'x-moteur' }, ...lignes)
}

function actions(): HTMLElement {
  const noms = ['copier', 'partager', 'ecouter', 'etoile'] as const
  return creer('div', { classe: 'x-actions', attributs: { 'aria-hidden': 'true' } }, ...noms.map((nom) => creerIcone(nom, GRIS_ACTIONS)))
}

function phrases(gestes: Gestes): (Node | string)[] {
  return REPONSE.phrases.flatMap((phrase, i) => {
    const numero = i + 1
    const [avant = ''] = phrase.split(` [${numero}]`)
    const citation = creerTouche('x-citation', () => gestes.ouvrirSource(numero), creer('span', { texte: `[${numero}]` }))
    citation.setAttribute('aria-label', `[${numero}] ${BOUTONS.source(numero)}`)
    // Le dernier mot, la citation et le point ne se séparent jamais.
    const coupe = avant.lastIndexOf(' ') + 1
    return [avant.slice(0, coupe), creer('span', { classe: 'x-insecable' }, `${avant.slice(coupe)}\u00a0`, citation, '.'), ' ']
  })
}

function sources(gestes: Gestes): HTMLElement[] {
  return REPONSE.sources.map(({ numero, titre, domaine }) => {
    const detail = creer('span', {}, creer('b', { texte: titre }), creer('span', { classe: 'x-legende', texte: domaine }))
    if (numero === 1) {
      detail.append(creer('span', { classe: 'x-legende' }, APP.licence.avant, creer('em', { texte: APP.licence.lien })))
    }
    return creerTouche('x-source', () => gestes.ouvrirSource(numero), creer('em', { texte: String(numero) }), detail)
  })
}

function medias(gestes: Gestes): HTMLElement {
  const { schema, video } = MEDIAS_TEXTE
  const image = (media: { url: string; largeur: number; hauteur: number }, alt: string): HTMLImageElement =>
    creer('img', { attributs: { src: media.url, width: String(media.largeur), height: String(media.hauteur), alt, loading: 'lazy', decoding: 'async' } })
  const tuile = creerTouche('x-tuile', () => gestes.agrandirSchema(), image(MEDIAS.schema, schema.description))
  // Elle ne se lance pas ici : l'image dit que c'est une vidéo, la toucher ouvre sa page.
  const film = creer('a', { classe: 'x-touche x-video', attributs: { href: video.adresse, target: '_blank', rel: 'noopener noreferrer' } },
    creer('span', { classe: 'x-video-image' }, image(MEDIAS.video, ''),
      creer('span', { classe: 'x-duree' }, creerTrace('lecture'), creer('time', { texte: video.duree, attributs: { datetime: video.dureeISO } }))),
    creer('span', {}, creer('b', { texte: video.titre, attributs: { lang: 'en' } }), creer('span', { classe: 'x-legende', texte: video.domaine })))
  return creer('div', { classe: 'x-medias' },
    section(MEDIAS_TEXTE.images), tuile, creer('p', { classe: 'x-legende', texte: schema.domaine }),
    section(MEDIAS_TEXTE.videos), film)
}

export interface Vue {
  readonly element: HTMLElement
  /** La zone qui défile. */
  readonly fil: HTMLElement
}

export interface VueConversation extends Vue {
  readonly boutons: HTMLElement
  readonly medias: HTMLElement
  readonly citation: HTMLElement
}

/** La réponse du film ; plus bas, les images et la vidéo mises de côté pendant le tri. */
export function vueConversation(gestes: Gestes): VueConversation {
  const texte = creer('p', { classe: 'x-reponse' }, ...phrases(gestes))
  const carte = creer('div', { classe: 'x-carte' }, texte, legende(APP.avertissement),
    creer('div', { classe: 'x-liste-sources' }, section(APP.sources), ...sources(gestes)), actions())
  const boutons = creer('div', { classe: 'x-chercher' },
    creerTouche('x-pilule', () => gestes.montrerImages(), APP.images), creerTouche('x-pilule', () => gestes.montrerImages(), APP.videos))
  const resultats = medias(gestes)
  const fil = creer('div', { classe: 'x-fil' }, bulle(), carte, boutons, resultats)
  const citation = texte.querySelector<HTMLElement>('.x-citation')
  if (!citation) throw new Error('Aucune citation dans la réponse.')
  return { element: creer('div', { classe: 'x-vue' }, moteur(), fil), fil, boutons, medias: resultats, citation }
}

export function vueHors(): Vue {
  const carte = creer('div', { classe: 'x-carte' }, creer('p', { classe: 'x-reponse', texte: HORS.reponse }),
    legende(HORS.mention), legende(APP.avertissement), actions())
  const fil = creer('div', { classe: 'x-fil' }, bulle(), carte)
  return { fil, element: creer('div', { classe: 'x-vue' }, creer('p', { classe: 'pour-lecteurs', texte: HORS.avion }), moteur(HORS.etat), fil) }
}

export interface VueModes {
  readonly element: HTMLElement
  /** Le choix du mode, posé au-dessus de son bouton. */
  readonly choix: HTMLElement
  cocher(mode: Mode): void
}

/** L'accueil de l'app, avec le choix du mode ouvert au-dessus de son bouton. */
export function vueModes(gestes: Gestes): VueModes {
  const lignes = MODES.map(({ id, nom, texte }) => ({
    id,
    touche: creerTouche('x-mode', () => gestes.choisirMode(id), creerTrace(id, 'x-bleu'),
      creer('span', {}, creer('b', { texte: nom }), creer('span', { texte })), creerTrace('coche', 'x-bleu x-coche')),
  }))
  const accueil = creer('div', { classe: 'x-fil x-accueil' }, creer('p', { classe: 'x-grand', texte: ACCUEIL.titre }),
    section(ACCUEIL.section), ...ACCUEIL.exemples.map((texte) => creer('span', { classe: 'x-pilule', texte })))
  const choix = creer('div', { classe: 'x-choix', attributs: { role: 'group', 'aria-label': BOUTONS.mode } }, ...lignes.map(({ touche }) => touche))
  return {
    element: creer('div', { classe: 'x-vue x-vue-modes' }, moteur(), accueil, choix),
    choix,
    cocher(mode: Mode): void {
      for (const { id, touche } of lignes) touche.setAttribute('aria-pressed', String(id === mode))
    },
  }
}

function ligne({ age, titre, extrait, vignette }: Article): HTMLElement {
  const texte = creer('div', {}, creer('p', { classe: 'x-legende' }, creer('span', { texte: DECOUVRIR.source }), ` · ${age}`), creer('b', { texte: titre }))
  if (extrait) texte.append(creer('p', { classe: 'x-extrait', texte: extrait }))
  return creer('div', { classe: 'x-article' }, texte, ...(vignette ? [creerVignette(vignette)] : []))
}

export function vueDecouvrir(): HTMLElement {
  const rubriques = DECOUVRIR.rubriques.map(({ nom, articles }) => ({
    nom, bloc: creer('div', { classe: 'x-rubrique' }, section(nom), ...articles.map(ligne)),
  }))
  const noms = [DECOUVRIR.tout, ...rubriques.map(({ nom }) => nom)]
  const puces = noms.map((nom) => creerTouche('x-pilule x-puce', () => filtrer(nom), nom))
  function filtrer(choisi: string): void {
    puces.forEach((puce, i) => puce.setAttribute('aria-pressed', String(noms[i] === choisi)))
    for (const { nom, bloc } of rubriques) bloc.hidden = choisi !== DECOUVRIR.tout && nom !== choisi
  }
  filtrer(DECOUVRIR.tout)
  return creer('div', { classe: 'x-vue x-decouvrir' },
    creer('div', { classe: 'x-puces', attributs: { role: 'group', 'aria-label': DECOUVRIR.sujets } }, ...puces),
    ...rubriques.map(({ bloc }) => bloc))
}
