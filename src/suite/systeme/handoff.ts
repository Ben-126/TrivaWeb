import { creerIpad } from '../appareils'
import { creer, creerSvg } from '../dom'
import { creerDoigt, entreDeux, montrer, ouvrir, type Couche } from './couche'
import { APPS_DU_DOCK, creerAccueilIpad, creerIconeApp, creerVerreDock } from './fonds'
import type { EtatTablette } from './progression'

/** Moment 5 : l'icône de Triva apparaît au bout du Dock, avec un petit iPhone, puis la conversation s'ouvre. */
const COTE = 64
const GROSSE = 1.45
const APPUI = 0.12 // l'icône s'enfonce un peu sous le doigt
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
  /** Le Dock du Mac grossit l'icône sous le pointeur. */
  grossir(part: number): void
}

export function creerDock(): Dock {
  const dessin = creer('span', { classe: 'y-grossie' }, creerIconeApp('triva', COTE), creerPastille())
  const icone = creer('span', { classe: 'y-handoff' }, dessin)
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
      montrer(icone, Math.min(1, part * 3), `translateY(${(1 - part) * COTE}px)`) // elle monte du bas de l'écran
      element.style.setProperty('--y-decale', `${((1 - part) * AJOUT) / 2}px`)
    },
    grossir: (part) => { dessin.style.transform = `scale(${entreDeux(1, GROSSE, part)})` },
  }
}

/** La fenêtre sort de l'icône du Dock : son point de départ est dans handoff.css (transform-origin). */
export const ouvrirDepuisLeDock = (part: number): string => `scale(${entreDeux(0.05, 1, part)})`

export function creerTablette(): Couche<EtatTablette> {
  const { element, ecran } = creerIpad()
  const conversation = ecran.firstElementChild
  if (!(conversation instanceof HTMLElement)) throw new Error("L'iPad n'affiche aucune conversation.")
  const dock = creerDock()
  const doigt = creerDoigt('y-sur-le-dock')
  dock.icone.append(doigt.element)
  const points = creer('div', { classe: 'y-points y-points-ipad' }, creerAccueilIpad(), dock.element, conversation)
  ecran.append(points)
  element.classList.add('y-ipad')
  return {
    element,
    poser({ icone, doigt: appuie, conversation: ouverte }) {
      dock.montrerIcone(icone)
      dock.grossir(-APPUI * appuie)
      doigt.poser(appuie)
      ouvrir(conversation, ouverte, ouvrirDepuisLeDock(ouverte))
    },
  }
}
