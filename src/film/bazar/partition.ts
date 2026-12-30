import { ID_SCHEMA, ID_VIDEO, type Surface } from './surfaces'

/*
 * La partition du tri : qui passe devant la loupe, quand, et ce qu'il devient. GSAP n'y anime que des nombres.
 * Temps en unités de la timeline, depuis le début de la scène.
 */

/** Ce qui arrive à une page. */
export interface EtatPage {
  /** 0 dans la foule, 1 devant la loupe. */
  venir: number
  /** 1 : tombée hors de l'image. Avance régulière : c'est la chute elle-même qui accélère (voir chute.ts). */
  chute: number
  /** Bonnes pages : la page s'éteint autour de sa phrase, qui reste allumée. */
  efface: number
  /** Images : 1, mise de côté à sa place finale. */
  range: number
}

export interface EtatPhrase { bleu: number; vol: number; lignes: number; nuit: number }

export interface EtatCookies {
  /** Elle surgit. */
  surgit: number
  /** Elle est écartée, sur le côté puis vers le bas. */
  ecarte: number
}

export interface EtatLoupe {
  venir: number; frappe: number; repos: number
  /** Place sur la page examinée, en points depuis son centre, y vers le haut. */
  x: number; y: number
  /** Diamètre de l'anneau, en points de la page. */
  taille: number
  grossit: number
  penche: number; non: number; oui: number; sursaut: number; tac: number; hop: number
  /** Coup de clé : négatif, elle prend son élan ; 1, elle touche la fenêtre. */
  coup: number
}

export interface EtatTri {
  readonly scene: { chercher: number; trier: number; mot: number; recul: number; envol: number
    /** Le choc du coup de clé fait trembler tout ce qui est là. */
    choc: number }
  readonly loupe: EtatLoupe
  readonly pages: ReadonlyMap<string, EtatPage>
  readonly phrases: readonly EtatPhrase[]
  readonly cookies: readonly EtatCookies[]
}

const PREMIERE = 'site-0-0'
export const BONNES = ['bonne-0', 'bonne-1', 'bonne-2'] as const

interface Tac {
  readonly id: string
  /** Temps passé devant la loupe : de plus en plus court. */
  readonly pas: number
  /** Retour de la fenêtre des cookies par-dessus cette page. */
  readonly cookies?: number
  /** Bonne page : un souffle après elle, pour que sa phrase s'envole seule. */
  readonly souffle?: number
}

const estUneImage = (id: string): boolean => id === ID_SCHEMA || id === ID_VIDEO

const DEBUT_TACS = 10.1
/** Raccourcit tous les passages d'un coup : le reste du tri prend son temps, pas ceux-là. */
const VIVACITE = 0.8
const PASSAGES: readonly Tac[] = [
  { id: 'site-4-0', pas: 0.5 }, { id: 'pub-0', pas: 0.38 }, { id: ID_SCHEMA, pas: 0.55 }, { id: 'site-8-0', pas: 0.32 },
  { id: 'bonne-1', pas: 0.46, souffle: 0.6 }, { id: 'site-5-0', pas: 0.55, cookies: 2 }, { id: 'popup-3', pas: 0.2 }, { id: 'site-6-1', pas: 0.17 },
  { id: 'bonne-2', pas: 0.34, souffle: 0.6 }, { id: ID_VIDEO, pas: 0.45 }, { id: 'pub-1', pas: 0.13 }, { id: 'site-3-0', pas: 0.11 },
  { id: 'popup-2', pas: 0.09 }, { id: 'site-2-2', pas: 0.08 }, { id: 'pub-2', pas: 0.07 }, { id: 'site-1-2', pas: 0.06 },
]
const TACS: readonly Tac[] = PASSAGES.map((tac) => ({ ...tac, pas: tac.pas * VIVACITE }))
const FIN_TACS = DEBUT_TACS + TACS.reduce((somme, { pas, souffle = 0 }) => somme + pas + souffle, 0)
const DEBUT_GAG = FIN_TACS + 0.34
/** Tout est fini : à partir de là, plus rien ne bouge jusqu'à la scène suivante. */
export const ARRET_NET = DEBUT_GAG + 1.87
/** Les trois phrases seules dans le noir occupent ce qui reste : un peu plus d'une unité. */
export const DUREE_TRI = 18.36

/** Pages chassées d'un coup de tête, dans l'ordre : un coup à gauche, un coup à droite. */
const CHASSEES = TACS.filter(({ id, cookies }) => cookies === undefined && !estUneImage(id) && !BONNES.some((bonne) => bonne === id)).map(({ id }) => id)

/** De quel côté une page part en tombant : -1 à gauche, 1 à droite ; null si la loupe ne l'a pas touchée. */
export function coteDeChute(id: string): number | null {
  const coup = CHASSEES.indexOf(id)
  if (coup < 0) return null
  return coup % 2 === 0 ? -1 : 1
}

/** Pages dont la loupe s'occupe : à dessiner finement, et à garder même quand la qualité baisse. */
export const PAGES_TRIEES: ReadonlySet<string> = new Set([PREMIERE, BONNES[0], ...TACS.map(({ id }) => id)])

/** Rang de passage devant la loupe : une page qui arrive se glisse derrière celle qui tombe. */
export function rangDePassage(id: string): number {
  return TACS.findIndex((tac) => tac.id === id) + 2
}

export function creerEtat(foule: readonly Surface[], cookies: readonly Surface[]): EtatTri {
  return {
    scene: { chercher: 1, trier: 0, mot: 0, recul: 0, envol: 0, choc: 0 },
    loupe: { venir: 0, frappe: 0, repos: 0, x: -95, y: -24, taille: 150, grossit: 0, penche: 0, non: 0, oui: 0, sursaut: 0, tac: 0, hop: 0, coup: 0 },
    pages: new Map(foule.map(({ id }) => [id, { venir: 0, chute: 0, efface: 0, range: 0 }])),
    phrases: BONNES.map(() => ({ bleu: 0, vol: 0, lignes: 0, nuit: 0 })),
    cookies: cookies.map(() => ({ surgit: 0, ecarte: 0 })),
  }
}

function lirePage({ pages }: EtatTri, id: string): EtatPage {
  const page = pages.get(id)
  if (!page) throw new Error(`Page absente de la partition : ${id}`)
  return page
}

type Timeline = gsap.core.Timeline

function changerDeMot(t: Timeline, d: number, { scene }: EtatTri): void {
  t.to(scene, { chercher: 0, duration: 0.3, ease: 'power2.in' }, d)
    .to(scene, { recul: 1, duration: 0.9, ease: 'power2.inOut' }, d + 0.05)
    .to(scene, { trier: 1, duration: 0.35, ease: 'power3.out' }, d + 0.28)
    .to(scene, { mot: 1, duration: 0.6, ease: 'power3.inOut' }, d + 0.55)
}

/** Une page examinée avec soin : elle lit le titre, puis la preuve, et n'en croit pas un mot. */
function examinerLaMauvaise(t: Timeline, d: number, etat: EtatTri): void {
  const { loupe: l, cookies: [fenetre] } = etat
  const page = lirePage(etat, PREMIERE)
  t.to(page, { venir: 1, duration: 0.75, ease: 'power3.inOut' }, d + 0.8)
    .to(l, { venir: 1, duration: 0.7, ease: 'power2.inOut' }, d + 0.8)
    .to(l, { grossit: 1, duration: 0.5, ease: 'none' }, d + 0.95)
    .to(l, { x: 70, penche: -0.12, duration: 1.05, ease: 'sine.inOut' }, d + 1.55)
    .to(l, { x: 5, y: 82, penche: 0.1, duration: 0.45, ease: 'power2.inOut' }, d + 2.75)
    .to(fenetre, { surgit: 1, duration: 0.25, ease: 'back.out(2)' }, d + 3.75)
    .to(l, { sursaut: 1, duration: 0.45, ease: 'power2.out' }, d + 3.77)
    .to(l, { grossit: 0, duration: 0.2, ease: 'none' }, d + 3.77)
    .to(l, { non: 1, x: 20, y: 40, duration: 0.6, ease: 'none' }, d + 4.25)
    .to(page, { chute: 1, duration: 0.68, ease: 'none' }, d + 4.6)
    .to(fenetre, { ecarte: 1, duration: 0.65, ease: 'none' }, d + 4.68)
}

/** La deuxième est bonne : la phrase bleuit sous le verre, malgré la fenêtre qui revient. */
function examinerLaBonne(t: Timeline, d: number, etat: EtatTri): void {
  const { loupe: l, cookies: [, fenetre], phrases: [phrase] } = etat
  const page = lirePage(etat, BONNES[0])
  t.to(page, { venir: 1, duration: 0.6, ease: 'power3.out' }, d + 4.9)
    .to(l, { x: -105, y: 60, taille: 118, penche: 0, grossit: 1, duration: 0.45, ease: 'power2.inOut' }, d + 4.95)
    .to(l, { x: 100, duration: 0.85, ease: 'sine.inOut' }, d + 5.5)
    .to(phrase, { bleu: 0.5, duration: 0.85, ease: 'sine.inOut' }, d + 5.5)
    .to(l, { x: -95, y: 8, duration: 0.3, ease: 'power2.inOut' }, d + 6.38)
    .to(fenetre, { surgit: 1, duration: 0.22, ease: 'back.out(2.2)' }, d + 6.65)
    .to(l, { sursaut: 2, duration: 0.35, ease: 'power2.out' }, d + 6.67)
    .to(l, { x: -165, penche: 0.45, grossit: 0, duration: 0.2, ease: 'power2.out' }, d + 6.73)
    // Elle la pousse de l'épaule.
    .to(l, { x: 95, y: 20, penche: -0.35, duration: 0.3, ease: 'power2.in' }, d + 7.05)
    .to(fenetre, { ecarte: 1, duration: 0.6, ease: 'none' }, d + 7.12)
    .to(l, { x: -95, y: 6, penche: 0, grossit: 1, duration: 0.25, ease: 'power2.inOut' }, d + 7.37)
    .to(l, { x: 100, duration: 0.7, ease: 'sine.inOut' }, d + 7.65)
    .to(phrase, { bleu: 1, duration: 0.7, ease: 'sine.inOut' }, d + 7.65)
    // Elle s'écarte : la phrase, toute bleue, se lit en entier avant de partir.
    .to(l, { x: 128, y: -128, taille: 135, grossit: 0, duration: 0.45, ease: 'power2.inOut' }, d + 8.37)
    .to(l, { hop: 1, duration: 0.6, ease: 'none' }, d + 8.6)
  garderLaPhrase(t, d + 9.05, etat, 0, 0.95)
}

/** Part du temps où la page s'efface. La phrase ne part qu'ensuite : plus tôt, elle passerait derrière sa page. */
const EFFACEMENT = 0.42

/** Le reste de la page disparaît, la phrase va à sa place. */
function garderLaPhrase(t: Timeline, d: number, etat: EtatTri, index: number, duree: number): void {
  t.to(lirePage(etat, BONNES[index]), { efface: 1, duration: duree * EFFACEMENT, ease: 'none' }, d)
    .to(etat.phrases[index], { nuit: 1, duration: duree * 0.4, ease: 'none' }, d)
    .to(etat.phrases[index], { vol: 1, duration: duree * 0.7, ease: 'power2.inOut' }, d + duree * EFFACEMENT)
    .to(etat.phrases[index], { lignes: 1, duration: duree * 0.7, ease: 'none' }, d + duree * 0.4)
}

const DUREE_BOND = 0.32

/** Tac, tac, tac : un coup de tête par mauvaise page, un petit bond quand c'est à garder. */
function enchainer(t: Timeline, d: number, etat: EtatTri): void {
  const { loupe: l } = etat
  let quand = d + DEBUT_TACS
  let bonds = 1
  TACS.forEach(({ id, pas, cookies, souffle = 0 }) => {
    const page = lirePage(etat, id)
    const bonne = BONNES.findIndex((nom) => nom === id)
    const verdict = quand + pas
    t.to(page, { venir: 1, duration: Math.min(Math.max(pas * 0.8, 0.16), 0.36), ease: 'power3.out' }, quand - 0.08)
    if (cookies !== undefined) {
      const fenetre = etat.cookies[cookies]
      t.to(fenetre, { surgit: 1, duration: 0.18, ease: 'back.out(2.4)' }, quand + 0.14)
        .to(l, { non: 2, duration: 0.34, ease: 'none' }, quand + 0.22)
        .to(fenetre, { ecarte: 1, duration: 0.5, ease: 'none' }, verdict + 0.02)
    } else if (bonne >= 0 || estUneImage(id)) {
      t.to(l, { hop: ++bonds, duration: DUREE_BOND, ease: 'none' }, verdict - DUREE_BOND * 0.6)
    } else {
      const duree = Math.min(Math.max(pas * 0.7, 0.07), 0.24)
      t.to(l, { tac: CHASSEES.indexOf(id) + 1, duration: duree, ease: 'none' }, verdict - duree * 0.6)
    }
    if (bonne >= 0) {
      t.to(etat.phrases[bonne], { bleu: 1, duration: pas * 0.45, ease: 'none' }, quand + pas * 0.35)
      garderLaPhrase(t, verdict - 0.04, etat, bonne, 0.5)
    } else if (estUneImage(id)) {
      t.to(page, { range: 1, duration: 0.6, ease: 'power2.inOut' }, verdict - 0.06)
    } else {
      t.to(page, { chute: 1, duration: Math.min(Math.max(pas * 1.3, 0.36), 0.56), ease: 'none' }, verdict)
    }
    quand = verdict + souffle
  })
}

/** Le reste de la foule s'écroule derrière, de plus en plus vite. */
function vider(t: Timeline, d: number, fin: number, etat: EtatTri): void {
  const restantes = [...etat.pages].filter(([id]) => !PAGES_TRIEES.has(id))
  const debut = d + DEBUT_TACS
  restantes.forEach(([, page], k) => {
    const quand = debut + (fin - debut) * Math.sqrt((k + 0.5) / restantes.length)
    t.to(page, { chute: 1, duration: 0.6, ease: 'none' }, quand)
  })
}

/** Tout est tombé, sauf elle. Un temps, un élan, un coup de clé : tout se fige un instant au contact, puis la fenêtre s'envole. */
function chasserLesCookies(t: Timeline, d: number, etat: EtatTri): void {
  const { loupe: l, scene } = etat
  t.to(etat.cookies[3], { surgit: 1, duration: 0.3, ease: 'back.out(1.7)' }, d)
    .to(l, { sursaut: 3, duration: 0.4, ease: 'power2.out' }, d + 0.03)
    .to(l, { frappe: 1, duration: 0.4, ease: 'power2.inOut' }, d + 0.4)
    .to(l, { penche: -1.1, coup: -0.4, duration: 0.36, ease: 'power2.out' }, d + 0.72)
    .to(l, { penche: 1.35, coup: 1, duration: 0.14, ease: 'power3.in' }, d + 1.1)
    .to(scene, { choc: 1, duration: 0.36, ease: 'none' }, d + 1.24)
    .to(scene, { envol: 1, duration: 0.42, ease: 'power1.out' }, d + 1.31)
    .to(l, { penche: 1.9, duration: 0.1, ease: 'power2.out' }, d + 1.31)
    .to(l, { penche: 0, coup: 0, duration: 0.44, ease: 'power2.inOut' }, d + 1.42)
    .to(l, { repos: 1, duration: 0.45, ease: 'power2.inOut' }, d + 1.41)
}

export function ecrirePartition(timeline: Timeline, debut: number, etat: EtatTri): void {
  changerDeMot(timeline, debut, etat)
  examinerLaMauvaise(timeline, debut, etat)
  examinerLaBonne(timeline, debut, etat)
  enchainer(timeline, debut, etat)
  vider(timeline, debut, debut + FIN_TACS - 0.25, etat)
  chasserLesCookies(timeline, debut + DEBUT_GAG, etat)
}
