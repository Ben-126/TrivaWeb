import { entreDeux } from './couche'
import type { EtatScene } from './progression'

/** Une place à l'écran : son milieu et sa largeur, en pixels. */
export interface Endroit {
  readonly x: number
  readonly y: number
  readonly l: number
}

export interface Places {
  /** Là où chaque appareil est mis en page, en grand. */
  readonly grandes: Readonly<Record<Appareil, Endroit>>
  /** Tous les trois entiers, côte à côte ou le Mac dessous. */
  readonly rangee: Readonly<Record<Appareil, Endroit>>
  /** Tablette debout : le Mac est sous les deux autres, déjà assez grand pour se passer de gros plan. */
  readonly empilee?: boolean
  readonly largeurEcran: number
}

export type Appareil = 'iphone' | 'ipad' | 'mac'

export interface Pose {
  readonly x: number
  readonly y: number
  readonly echelle: number
}

interface Vue {
  readonly x: number
  readonly y: number
  readonly zoom: number
}

const DE_LOIN: Vue = { x: 0, y: 0, zoom: 1 }

/** La vue qui amène un appareil de la rangée exactement à sa grande place. */
function dePres(grande: Endroit, petite: Endroit): Vue {
  const zoom = grande.l / petite.l
  return { x: grande.x - zoom * petite.x, y: grande.y - zoom * petite.y, zoom }
}

const melanger = (a: Vue, b: Vue, part: number): Vue =>
  ({ x: entreDeux(a.x, b.x, part), y: entreDeux(a.y, b.y, part), zoom: entreDeux(a.zoom, b.zoom, part) })

function vueDe({ ipad, mac }: EtatScene['camera'], { grandes, rangee, empilee }: Places): Vue {
  const total = ipad + mac
  if (total === 0) return DE_LOIN
  const cible = melanger(dePres(grandes.ipad, rangee.ipad), empilee ? DE_LOIN : dePres(grandes.mac, rangee.mac), mac / total)
  return melanger(DE_LOIN, cible, Math.min(1, total))
}

/** Où placer un appareil, par rapport à sa grande place. */
export function poseDe(appareil: Appareil, scene: EtatScene, places: Places): Pose {
  const { rang, glisse } = scene[appareil]
  const [grande, petite] = [places.grandes[appareil], places.rangee[appareil]]
  const cote = glisse * places.largeurEcran
  if (rang === 0 || petite.l === 0) return { x: cote, y: 0, echelle: 1 }
  const vue = vueDe(scene.camera, places)
  return {
    x: cote + rang * (vue.x + vue.zoom * petite.x - grande.x),
    y: rang * (vue.y + vue.zoom * petite.y - grande.y),
    echelle: entreDeux(1, (vue.zoom * petite.l) / grande.l, rang),
  }
}
