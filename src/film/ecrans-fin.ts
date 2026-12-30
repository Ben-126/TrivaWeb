import { DataTexture, type Texture } from 'three'
import { ORDRE } from './constantes'
import { Plaque } from './plaque'
import { preparerSurface, type Rect } from './surfaces/commun'
import { COTE_ICONE, creerEcranAccueil, creerEcranVerrouille, dessinerIconeTriva, ILOT, RAYON_ECRAN } from './surfaces/ecransIphone'
import { creerEcranTriva, TAILLE_ECRAN } from './surfaces/ecranTriva'
import { barreDEtat } from './surfaces/ecranTrivaHabillage'
import { logoTriva } from './surfaces/icones'
import type { Iphone } from './iphone'

const PIXELS_PAR_POINT = 2 // l'iPhone n'est jamais montré plus grand que cela
const PIXELS_ICONE = 8 // l'icône grandit jusqu'à la largeur de l'écran
const RAYON_ICONE = 18.5 // quart de cercle le plus proche de l'arrondi continu de l'icône
const NOM_DE_L_APP = { marge: 16, hauteur: 26 } as const // autour et sous l'icône
const COINS_DU_VERROU = 12 // il est arrondi dès le premier douzième du geste
const RETRAIT_INDICATION = 12 // points noirs autour de l'indication, pour qu'elle bouge sans laisser de trace
/** Parts de l'ouverture : l'icône grandit et s'éteint, puis l'app s'allume dedans pendant qu'elle finit de grandir. */
const ICONE_S_ETEINT = { debut: 0.12, fin: 0.44 } as const
const APP_VIENT = { debut: 0.44, fin: 0.72 } as const
/** L'heure et les témoins ne bougent pas pendant que l'app s'ouvre dessous ; ceux de l'app attendent, cachés, qu'elle soit à sa place. */
const ETAT = { hauteur: 54, cache: { x: 45, y: 18, l: 325, h: 30 } } as const
const CASE_VIDE = { debut: 0.02, fin: 0.12 } as const

const ECRAN: Rect = { x: 0, y: 0, l: TAILLE_ECRAN.largeur, h: TAILLE_ECRAN.hauteur }
const enParts = ({ x, y, l, h }: Rect): Rect => ({ x: x / ECRAN.l, y: y / ECRAN.h, l: l / ECRAN.l, h: h / ECRAN.h })
const melanger = (a: number, b: number, part: number): number => a + (b - a) * part
const progres = (part: number, { debut, fin }: { readonly debut: number; readonly fin: number }): number =>
  Math.min(1, Math.max(0, (part - debut) / (fin - debut)))
const melangerRects = (a: Rect, b: Rect, part: number): Rect => ({
  x: melanger(a.x, b.x, part), y: melanger(a.y, b.y, part), l: melanger(a.l, b.l, part), h: melanger(a.h, b.h, part),
})

/** Le logo dans l'icône de l'app : centre de l'anneau et taille, d'après triva-appicon-sombre.svg (boîte de 160). */
export const LOGO = { centre: 80 + 0.62 * (66 - 83.5), echelle: 0.62, boite: 160 } as const

export interface LogoDansIcone {
  /** Centre de l'anneau, en points de l'écran. */
  readonly x: number
  readonly y: number
  /** Points par millimètre de la loupe. */
  readonly echelle: number
}

/** Une image d'un seul pixel noir. */
function noir(): DataTexture {
  const texture = new DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1)
  texture.needsUpdate = true
  return texture
}

const CADRE_ICONE: Rect = { x: 0, y: 0, l: COTE_ICONE, h: COTE_ICONE }

/** Le logo sur du noir plein : aucun bord ne se voit sur le bloc noir qui grandit. */
function dessinerLogo(): HTMLCanvasElement {
  const { canvas, ctx } = preparerSurface({ largeur: COTE_ICONE, hauteur: COTE_ICONE }, PIXELS_ICONE)
  ctx.fillStyle = '#000'
  ctx.fillRect(0, 0, COTE_ICONE, COTE_ICONE)
  logoTriva(ctx, CADRE_ICONE)
  return canvas
}

/** La tuile noire de l'icône, sans le logo : la clé en 3D vient s'y poser. */
function dessinerTuileVide(): HTMLCanvasElement {
  const { canvas, ctx } = preparerSurface({ largeur: COTE_ICONE, hauteur: COTE_ICONE }, PIXELS_ICONE)
  dessinerIconeTriva(ctx, CADRE_ICONE, false)
  return canvas
}

/** La barre d'état seule : l'heure et les témoins, sur du vide. */
function dessinerEtat(): HTMLCanvasElement {
  const { canvas, ctx } = preparerSurface({ largeur: ECRAN.l, hauteur: ETAT.hauteur }, PIXELS_PAR_POINT)
  barreDEtat(ctx, [])
  return canvas
}

/** Tout ce que montre l'écran de l'iPhone, du verrou à l'app ouverte. */
export class EcransDeFin {
  readonly #iphone: Iphone
  readonly #verrouille = creerEcranVerrouille(PIXELS_PAR_POINT)
  readonly #accueil = creerEcranAccueil(PIXELS_PAR_POINT, { avecIcone: false })
  readonly #avecIcone = creerEcranAccueil(PIXELS_PAR_POINT)
  readonly #textures: readonly Texture[]
  readonly #plaques: Readonly<Record<'verrou' | 'cache' | 'indication' | 'tuile' | 'case' | 'bloc' | 'icone' | 'app' | 'sansEtat' | 'etat' | 'ilot', Plaque>>

  constructor(iphone: Iphone) {
    this.#iphone = iphone
    const verrou = iphone.texture(this.#verrouille.canvas)
    const avecIcone = iphone.texture(this.#avecIcone.canvas)
    const app = iphone.texture(creerEcranTriva({ mode: 'iphone' }, PIXELS_PAR_POINT).canvas)
    const [icone, tuile, etat, uni] = [iphone.texture(dessinerLogo()), iphone.texture(dessinerTuileVide()), iphone.texture(dessinerEtat()), noir()]
    this.#textures = [verrou, iphone.texture(this.#accueil.canvas), avecIcone, app, icone, tuile, etat, uni]
    let ordre = ORDRE.dedans + 0.81 // juste devant l'écran, dans cet ordre
    const creer = (texture: Texture): Plaque => {
      const plaque = new Plaque(texture, (ordre += 0.01))
      iphone.ajouter(plaque.objet)
      return plaque
    }
    this.#plaques = {
      verrou: creer(verrou), cache: creer(verrou), indication: creer(verrou),
      tuile: creer(tuile), case: creer(avecIcone), bloc: creer(uni), icone: creer(icone), app: creer(app),
      sansEtat: creer(uni), etat: creer(etat), ilot: creer(verrou),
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
    // Immobile, il est posé sur lui-même : l'accueil ne déteint pas au bord de l'écran.
    this.#iphone.montrer(leve > 0 ? this.#accueil.canvas : this.#verrouille.canvas)
    const { verrou, cache, indication: texte, ilot } = this.#plaques
    ilot.poser({ place: ILOT, fenetre: enParts(ILOT), rayon: ILOT.h / 2 }) // une pièce de l'iPhone : elle ne bouge jamais
    const force = leve < 1 ? 1 : 0
    const monter = (r: Rect, plus = 0): Rect => ({ ...r, y: r.y - leve * ECRAN.h - plus })
    const zone = this.#verrouille.zones.indication
    const large = { x: zone.x, y: zone.y - RETRAIT_INDICATION, l: zone.l, h: zone.h + RETRAIT_INDICATION }
    const vide = { x: zone.x, y: zone.y - RETRAIT_INDICATION * 3, l: zone.l, h: RETRAIT_INDICATION } // un morceau tout noir
    verrou.poser({ place: monter(ECRAN), force, rayon: RAYON_ECRAN * Math.min(1, leve * COINS_DU_VERROU) }) // en se levant, il a les coins de l'écran
    cache.poser({ place: monter(large), fenetre: enParts(vide), force: indication > 0 ? force : 0 })
    texte.poser({ place: monter(zone, indication), fenetre: enParts(zone), force: indication > 0 ? force : 0 })
  }

  /** La tuile noire de l'icône s'ouvre derrière la clé et l'accompagne jusqu'à sa place. cle : centre de l'anneau, en points. part : de 0 à 1, sa taille finale. */
  poserTuile(cle: { readonly x: number; readonly y: number }, part: number): void {
    const cote = COTE_ICONE * part
    const versLeCoin = (LOGO.centre / LOGO.boite) * cote
    this.#plaques.tuile.poser({ place: { x: cle.x - versLeCoin, y: cle.y - versLeCoin, l: cote, h: cote } })
  }

  /** L'icône et son nom prennent la suite du logo en 3D. */
  poserIcone(icone: number): void {
    const place = this.#accueil.zones.icone
    const { marge, hauteur } = NOM_DE_L_APP
    const zone = { x: place.x - marge, y: place.y, l: place.l + 2 * marge, h: place.h + hauteur }
    this.#plaques.case.poser({ place: zone, fenetre: enParts(zone), force: icone })
  }

  /** Comme sur un iPhone : l'icône s'étire d'un seul bloc jusqu'à remplir l'écran, et l'app apparaît dedans, avec toute son interface. */
  poserApp(ouverture: number): void {
    this.poserIcone(1 - progres(ouverture, CASE_VIDE))
    const { bloc, icone, app, tuile } = this.#plaques
    tuile.cacher()
    const place = melangerRects(this.#accueil.zones.icone, ECRAN, ouverture)
    const rayon = melanger(RAYON_ICONE, RAYON_ECRAN, ouverture)
    const force = ouverture > 0 ? 1 : 0
    // L'image garde ses proportions : la fenêtre en découvre de plus en plus vers le bas.
    const visible = Math.min(1, (place.h / place.l) * (ECRAN.l / ECRAN.h))
    const carre = { ...place, y: place.y + (place.h - place.l) / 2, h: place.l } // le logo reste au milieu du bloc
    const clarte = 1 - progres(ouverture, ICONE_S_ETEINT)
    bloc.poser({ place, rayon, force })
    icone.poser({ place: carre, rayon: place.h > place.l + 2 * rayon ? 0 : rayon, force: clarte > 0 ? force : 0, clarte })
    app.poser({ place, rayon, force: force * progres(ouverture, APP_VIENT), fenetre: { x: 0, y: 0, l: 1, h: visible } })
    this.#poserEtat(place, ouverture)
  }

  #poserEtat(app: Rect, ouverture: number): void {
    const { etat, sansEtat } = this.#plaques
    const force = ouverture > 0 && ouverture < 1 ? 1 : 0
    const part = app.l / ECRAN.l
    const { x, y, l, h } = ETAT.cache
    sansEtat.poser({ place: { x: app.x + x * part, y: app.y + y * part, l: l * part, h: h * part }, force: ouverture > APP_VIENT.debut ? force : 0 })
    etat.poser({ place: { ...ECRAN, h: ETAT.hauteur }, force })
  }
}
