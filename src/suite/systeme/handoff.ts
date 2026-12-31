import { creerIpad } from '../appareils'
import { creer, creerSvg } from '../dom'
import { montrer, ouvrir, type Couche } from './couche'
import { APPS_DU_DOCK, creerAccueilIpad, creerIconeApp, creerVerreDock } from './fonds'
import type { EtatTablette } from './progression'

/** Moment 5 : l'icône de Triva apparaît au bout du Dock, avec un petit iPhone, puis la conversation s'ouvre. */
const COTE = 64
const DOCK = { marge: 9, espace: 10, separateur: 3 } as const // points, comme dans handoff.css
/** Ce que prend l'icône de Triva : le trait, son espace, l'icône. */
const AJOUT = DOCK.espace + DOCK.separateur + DOCK.espace + COTE

const creerPastille = (): SVGSVGElement =>
  creerSvg('svg', { classe: 'y-pastille', attributs: { viewBox: '0 0 24 24' } },
    creerSvg('circle', { attributs: { cx: '12', cy: '12', r: '11.500', fill: '#48484a' } }),
    creerSvg('rect', { attributs: { x: '8.300', y: '5', width: '7.400', height: '14', rx: '2', fill: 'none', stroke: '#fff', 'stroke-width': '1.5' } }))

export interface Dock {
  readonly element: HTMLElement
  /** L'icône de Triva : là où le pointeur va cliquer. */
  readonly icone: HTMLElement
  montrerIcone(part: number): void
}

export function creerDock(): Dock {
  const icone = creer('span', { classe: 'y-handoff' }, creerIconeApp('triva', COTE), creerPastille())
  const separateur = creer('i', { classe: 'y-separateur' })
  const largeur = 2 * DOCK.marge + APPS_DU_DOCK.length * (COTE + DOCK.espace) - DOCK.espace
  const hauteur = COTE + 2 * DOCK.marge
  const [court, long] = [largeur, largeur + AJOUT].map((l) => creerVerreDock({ largeur: l, hauteur }, 24))
  const element = creer('div', { classe: 'y-dock' }, court, long,
    ...APPS_DU_DOCK.map((dessin) => creerIconeApp(dessin, COTE)), separateur, icone)
  return {
    element,
    icone,
    /** Le Dock s'allonge pour lui faire une place, et reste au milieu. */
    montrerIcone(part) {
      montrer(court, 1 - part)
      montrer(long, part)
      montrer(separateur, part)
      montrer(icone, part, `scale(${0.4 + 0.6 * part})`)
      element.style.setProperty('--y-decale', `${((1 - part) * AJOUT) / 2}px`)
    },
  }
}

/** La fenêtre grandit depuis le Dock. */
export const ouvrirDepuisLeDock = (part: number): string => `translateY(${(1 - part) * 16}%) scale(${0.55 + 0.45 * part})`

export function creerTablette(): Couche<EtatTablette> {
  const { element, ecran } = creerIpad()
  const conversation = ecran.firstElementChild
  if (!(conversation instanceof HTMLElement)) throw new Error("L'iPad n'affiche aucune conversation.")
  const dock = creerDock()
  const points = creer('div', { classe: 'y-points y-points-ipad' }, creerAccueilIpad(), dock.element, conversation)
  ecran.append(points)
  element.classList.add('y-ipad')
  return {
    element,
    poser({ icone, conversation: ouverte }) {
      dock.montrerIcone(icone)
      ouvrir(conversation, ouverte, ouvrirDepuisLeDock(ouverte))
    },
  }
}
