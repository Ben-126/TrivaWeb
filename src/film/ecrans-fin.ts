import { DataTexture, type CanvasTexture, type Texture } from 'three'
import { ORDRE } from './constantes'
import { Plaque } from './plaque'
import { preparerSurface, type Rect } from './surfaces/commun'
import { creerEcranAccueil, creerEcranVerrouille } from './surfaces/ecransIphone'
import { creerEcranTriva, TAILLE_ECRAN } from './surfaces/ecranTriva'
import { iconeTriva } from './surfaces/icones'
import type { Iphone } from './iphone'

const PIXELS_PAR_POINT = 2 // l'iPhone n'est jamais montré plus grand que cela
const PIXELS_ICONE = 8 // l'icône grandit jusqu'à la largeur de l'écran
const COTE_ICONE = 62
const RAYON_ICONE = 14
const RAYON_ECRAN = 62
const NOM_DE_L_APP = { marge: 16, hauteur: 26 } as const // autour et sous l'icône
const ILOT = { x: 138, y: 14, l: 126, h: 37 } as const // comme dans ecransIphone.ts
const RETRAIT_INDICATION = 12 // points noirs autour de l'indication, pour qu'elle bouge sans laisser de trace
/** Parts de l'ouverture : le bloc prend d'abord la forme de l'écran avec son logo, puis l'app apparaît dedans. */
const LOGO_PART = { debut: 0.6, fin: 0.8 } as const
const APP_VIENT = { debut: 0.8, fin: 0.98 } as const

const ECRAN: Rect = { x: 0, y: 0, l: TAILLE_ECRAN.largeur, h: TAILLE_ECRAN.hauteur }
const enParts = ({ x, y, l, h }: Rect): Rect => ({ x: x / ECRAN.l, y: y / ECRAN.h, l: l / ECRAN.l, h: h / ECRAN.h })
const melanger = (a: number, b: number, part: number): number => a + (b - a) * part
const progres = (part: number, { debut, fin }: { readonly debut: number; readonly fin: number }): number =>
  Math.min(1, Math.max(0, (part - debut) / (fin - debut)))
const melangerRects = (a: Rect, b: Rect, part: number): Rect => ({
  x: melanger(a.x, b.x, part), y: melanger(a.y, b.y, part), l: melanger(a.l, b.l, part), h: melanger(a.h, b.h, part),
})

/** Le logo dans l'icône de l'app : centre de l'anneau et taille, d'après triva-appicon-clair.svg (boîte de 160). */
const LOGO = { centre: 80 + 0.62 * (66 - 83.5), echelle: 0.62, boite: 160 } as const

export interface LogoDansIcone {
  /** Centre de l'anneau, en points de l'écran. */
  readonly x: number
  readonly y: number
  /** Points par millimètre de la loupe. */
  readonly echelle: number
}

function blanc(): DataTexture {
  const texture = new DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1)
  texture.needsUpdate = true
  return texture
}

function dessinerIcone(): HTMLCanvasElement {
  const { canvas, ctx } = preparerSurface({ largeur: COTE_ICONE, hauteur: COTE_ICONE }, PIXELS_ICONE)
  ctx.fillStyle = '#fff' // coins pleins : aucun liseré ne se voit sur le bloc blanc
  ctx.fillRect(0, 0, COTE_ICONE, COTE_ICONE)
  iconeTriva(ctx, { x: 0, y: 0, l: COTE_ICONE, h: COTE_ICONE })
  return canvas
}

/** Tout ce que montre l'écran de l'iPhone, du verrou à l'app ouverte. */
export class EcransDeFin {
  readonly #iphone: Iphone
  readonly #verrouille = creerEcranVerrouille(PIXELS_PAR_POINT)
  readonly #accueil = creerEcranAccueil(PIXELS_PAR_POINT, { avecIcone: false })
  readonly #avecIcone = creerEcranAccueil(PIXELS_PAR_POINT)
  readonly #textures: readonly Texture[]
  readonly #plaques: Readonly<Record<'verrou' | 'cache' | 'indication' | 'tuile' | 'case' | 'bloc' | 'icone' | 'reponse' | 'app' | 'ilot', Plaque>>

  constructor(iphone: Iphone) {
    this.#iphone = iphone
    const verrou = iphone.texture(this.#verrouille.canvas)
    const avecIcone = iphone.texture(this.#avecIcone.canvas)
    const app = (mode: 'porte' | 'iphone'): CanvasTexture => iphone.texture(creerEcranTriva({ mode }, PIXELS_PAR_POINT).canvas)
    const [reponse, complete, icone, uni] = [app('porte'), app('iphone'), iphone.texture(dessinerIcone()), blanc()]
    this.#textures = [verrou, iphone.texture(this.#accueil.canvas), avecIcone, reponse, complete, icone, uni]
    let ordre = ORDRE.dedans + 0.81 // juste devant l'écran, dans cet ordre
    const creer = (texture: Texture): Plaque => {
      const plaque = new Plaque(texture, (ordre += 0.01))
      iphone.ajouter(plaque.objet)
      return plaque
    }
    this.#plaques = {
      verrou: creer(verrou), cache: creer(verrou), indication: creer(verrou),
      tuile: creer(uni), case: creer(avecIcone), bloc: creer(uni), icone: creer(icone), reponse: creer(reponse), app: creer(complete), ilot: creer(verrou),
    }
    iphone.montrer(this.#verrouille.canvas)
  }

  /** À envoyer à la carte graphique pendant le chargement, pour ne pas saccader pendant le film. */
  get textures(): readonly Texture[] { return this.#textures }

  get logo(): LogoDansIcone {
    const { x, y, l } = this.#accueil.zones.icone
    const unite = l / LOGO.boite
    return { x: x + LOGO.centre * unite, y: y + LOGO.centre * unite, echelle: LOGO.echelle * unite }
  }

  /** L'écran qu'on voit de loin, quand aucune scène de fin n'est en cours. */
  ranger(ouvert: boolean): void {
    for (const plaque of Object.values(this.#plaques)) plaque.cacher()
    this.#iphone.montrer(ouvert ? this.#accueil.canvas : this.#verrouille.canvas)
  }

  /** L'écran verrouillé se lève devant l'accueil. leve : de 0 à 1. indication : son petit mouvement, en points vers le haut. */
  poserVerrou(leve: number, indication: number): void {
    this.#iphone.montrer(this.#accueil.canvas)
    const { verrou, cache, indication: texte, ilot } = this.#plaques
    ilot.poser({ place: ILOT, fenetre: enParts(ILOT), rayon: ILOT.h / 2 }) // une pièce de l'iPhone : elle ne bouge jamais
    const force = leve < 1 ? 1 : 0
    const monter = (r: Rect, plus = 0): Rect => ({ ...r, y: r.y - leve * ECRAN.h - plus })
    const zone = this.#verrouille.zones.indication
    const large = { x: zone.x, y: zone.y - RETRAIT_INDICATION, l: zone.l, h: zone.h + RETRAIT_INDICATION }
    const vide = { x: zone.x, y: zone.y - RETRAIT_INDICATION * 3, l: zone.l, h: RETRAIT_INDICATION } // un morceau tout noir
    verrou.poser({ place: monter(ECRAN), force })
    cache.poser({ place: monter(large), fenetre: enParts(vide), force: indication > 0 ? force : 0 })
    texte.poser({ place: monter(zone, indication), fenetre: enParts(zone), force: indication > 0 ? force : 0 })
  }

  /** La place de Triva sur l'accueil. tuile : le carré blanc grandit. icone : l'icône et son nom remplacent le logo en 3D. */
  poserIcone(tuile: number, icone: number): void {
    const place = this.#accueil.zones.icone
    const retrait = ((1 - tuile) * place.l) / 2
    const cote = place.l - 2 * retrait
    this.#plaques.tuile.poser({ place: { x: place.x + retrait, y: place.y + retrait, l: cote, h: cote }, rayon: RAYON_ICONE * tuile, force: tuile > 0 ? 1 : 0 })
    const { marge, hauteur } = NOM_DE_L_APP
    const zone = { x: place.x - marge, y: place.y, l: place.l + 2 * marge, h: place.h + hauteur }
    this.#plaques.case.poser({ place: zone, fenetre: enParts(zone), force: icone })
  }

  /** Comme sur un iPhone : l'icône s'étire d'un seul bloc jusqu'à remplir l'écran, l'app apparaît dedans, puis le reste de l'app apparaît autour de la réponse. */
  poserApp(ouverture: number, reste: number): void {
    const { bloc, reponse, icone, app } = this.#plaques
    const place = melangerRects(this.#accueil.zones.icone, ECRAN, ouverture)
    const rayon = melanger(RAYON_ICONE, RAYON_ECRAN, ouverture)
    const force = ouverture > 0 ? 1 : 0
    // L'image garde ses proportions : la fenêtre en découvre de plus en plus vers le bas.
    const visible = Math.min(1, (place.h / place.l) * (ECRAN.l / ECRAN.h))
    const carre = { ...place, y: place.y + (place.h - place.l) / 2, h: place.l } // le logo reste au milieu du bloc
    bloc.poser({ place, rayon, force })
    icone.poser({ place: carre, rayon: place.h > place.l + 2 * rayon ? 0 : rayon, force: force * (1 - progres(ouverture, LOGO_PART)) })
    reponse.poser({ place, rayon, force: force * progres(ouverture, APP_VIENT), fenetre: { x: 0, y: 0, l: 1, h: visible } })
    app.poser({ place: ECRAN, force: reste })
  }
}
