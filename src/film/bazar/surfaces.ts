import {
  CanvasTexture, CustomBlending, Euler, Group, MathUtils, Mesh, MeshBasicMaterial, OneMinusSrcAlphaFactor, PlaneGeometry, Quaternion,
  SrcAlphaFactor, SRGBColorSpace, Vector3, type WebGLRenderer,
} from 'three'
import { vueEntree } from '../cadrages'
import { ORDRE } from '../constantes'
import type { Porte } from '../porte'
import type { Pose } from '../poses'
import type { Taille } from '../surfaces/commun'
import { preparerSurface } from '../surfaces/commun'
import { chargerImage, MEDIAS, type Media } from '../surfaces/medias'
import { composerBazar, creerPage, tailleDe, type Descripteur } from '../surfaces/pages'
import type { Cadre } from '../types'

/** Où et comment se tient une surface, vue depuis la fin de l'entrée : pixels CSS depuis le centre, y vers le haut. */
export interface PlaceSurface {
  readonly x: number
  readonly y: number
  readonly distance: number
  /** Pixels CSS par point de la page. */
  readonly echelle: number
  readonly rx: number
  readonly ry: number
  readonly rz: number
  /** 0 noire, 1 pleine lumière. */
  readonly lumiere: number
  readonly opacite: number
}

export interface EchellesTextures {
  /** Pixels par point des pages vues de près, puis des autres. */
  readonly pres: number
  readonly loin: number
}

export const ECHELLES_ORDINATEUR: EchellesTextures = { pres: 2.5, loin: 1.75 }
export const ECHELLES_TELEPHONE: EchellesTextures = { pres: 2, loin: 1.25 }

const LARGEUR_MEDIA = 320
const RAYON_MEDIA = 14
const RAYON_LECTURE = 26
const ANISOTROPIE = 4
const PORTEE = 2000 // au-delà, l'ordre de dessin ne change plus
const MARGE_ORDRE = 0.9
const ALPHA_MINIMAL = 0.02 // les coins transparents des fenêtres ne cachent rien

/** Pose dans le monde d'une place donnée en pixels. La caméra des scènes 3 et 4 ne bouge plus. */
export function poseDansLeNoir(cadre: Cadre, place: Pick<PlaceSurface, 'x' | 'y' | 'distance' | 'echelle' | 'rx' | 'ry' | 'rz'>): Pose {
  const { position, champ } = vueEntree(cadre, 1)
  const pixel = (2 * place.distance * Math.tan(MathUtils.degToRad(champ) / 2)) / cadre.hauteur
  return {
    position: new Vector3(place.x * pixel, place.y * pixel, -place.distance).add(position),
    orientation: new Quaternion().setFromEuler(new Euler(place.rx, place.ry, place.rz, 'ZYX')),
    echelle: place.echelle * pixel,
  }
}

export function identifier(d: Descripteur): string {
  switch (d.type) {
    case 'site': return `site-${d.index}-${d.variante}`
    case 'cookies': return `cookies-${d.retour}`
    default: return `${d.type}-${d.index}`
  }
}

function dessinerMedia(media: Media, image: HTMLImageElement, lecture: boolean, echelle: number): { canvas: HTMLCanvasElement; taille: Taille } {
  const taille = { largeur: LARGEUR_MEDIA, hauteur: (LARGEUR_MEDIA * media.hauteur) / media.largeur }
  const { canvas, ctx } = preparerSurface(taille, echelle)
  ctx.beginPath()
  ctx.roundRect(0, 0, taille.largeur, taille.hauteur, RAYON_MEDIA)
  ctx.clip()
  ctx.drawImage(image, 0, 0, taille.largeur, taille.hauteur)
  if (lecture) {
    const [x, y] = [taille.largeur / 2, taille.hauteur / 2]
    ctx.fillStyle = '#ffffff'
    ctx.beginPath()
    ctx.arc(x, y, RAYON_LECTURE, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#111111'
    ctx.beginPath()
    ctx.moveTo(x - 7, y - 11)
    ctx.lineTo(x + 12, y)
    ctx.lineTo(x - 7, y + 11)
    ctx.closePath()
    ctx.fill()
  }
  return { canvas, taille }
}

/** Une page, une pub, une fenêtre ou une image : un rectangle avec sa texture. */
export class Surface {
  readonly objet: Mesh<PlaneGeometry, MeshBasicMaterial>
  readonly id: string
  readonly taille: Taille

  constructor(id: string, taille: Taille, canvas: HTMLCanvasElement) {
    this.id = id
    this.taille = taille
    const texture = new CanvasTexture(canvas)
    texture.colorSpace = SRGBColorSpace
    texture.anisotropy = ANISOTROPIE
    // Fondu possible, mais « opaque » pour Three.js : la page reste visible dans le verre de la loupe.
    const matiere = new MeshBasicMaterial({
      map: texture, alphaTest: ALPHA_MINIMAL, blending: CustomBlending, blendSrc: SrcAlphaFactor, blendDst: OneMinusSrcAlphaFactor,
    })
    this.objet = new Mesh(new PlaneGeometry(taille.largeur, taille.hauteur), matiere)
    this.objet.visible = false
  }

  placer(cadre: Cadre, place: PlaceSurface): void {
    const { objet } = this
    objet.visible = place.opacite > ALPHA_MINIMAL && place.echelle > 0
    if (!objet.visible) return
    const pose = poseDansLeNoir(cadre, place)
    objet.position.copy(pose.position)
    objet.quaternion.copy(pose.orientation)
    objet.scale.setScalar(pose.echelle)
    objet.material.color.setRGB(place.lumiere, place.lumiere, place.lumiere, SRGBColorSpace)
    objet.material.opacity = place.opacite
    objet.renderOrder = ORDRE.dedans + MARGE_ORDRE * (1 - Math.min(place.distance / PORTEE, 1)) // du fond vers l'avant
  }

  cacher(): void { this.objet.visible = false }
}

export const ID_SCHEMA = 'schema'
export const ID_VIDEO = 'video'
export const NOMBRE_RETOURS_COOKIES = 4

/** Toutes les surfaces du bazar, partagées par « Chercher. » et « Trier. ». */
export class Bazar {
  readonly objet = new Group()
  /** Les pages et les deux images, sans les fenêtres des cookies. */
  readonly foule: readonly Surface[]
  readonly cookies: readonly Surface[]
  readonly #parId: ReadonlyMap<string, Surface>
  readonly #vedettes: number
  #nombre: number

  private constructor(foule: readonly Surface[], cookies: readonly Surface[], vedettes: number) {
    this.#vedettes = vedettes
    this.#nombre = foule.length
    this.foule = foule
    this.cookies = cookies
    this.#parId = new Map([...foule, ...cookies].map((surface) => [surface.id, surface]))
    this.objet.add(...[...foule, ...cookies].map(({ objet }) => objet))
    this.objet.visible = false
  }

  /** « vedettes » : pages vues de près, dessinées plus finement et gardées quand la qualité baisse. */
  static async creer(rendu: WebGLRenderer, porte: Porte, vedettes: ReadonlySet<string>, echelles: EchellesTextures): Promise<Bazar> {
    const page = (d: Descripteur, echelle: number): Surface => new Surface(identifier(d), tailleDe(d), creerPage(d, echelle).canvas)
    const pages = composerBazar().map((d) => page(d, vedettes.has(identifier(d)) ? echelles.pres : echelles.loin))
    const cookies = Array.from({ length: NOMBRE_RETOURS_COOKIES }, (_, retour) => page({ type: 'cookies', retour }, echelles.pres))
    const [schema, video] = await Promise.all([chargerImage(MEDIAS.schema), chargerImage(MEDIAS.video)])
    const medias = ([[ID_SCHEMA, MEDIAS.schema, schema], [ID_VIDEO, MEDIAS.video, video]] as const).map(([id, media, image]) => {
      const { canvas, taille } = dessinerMedia(media, image, id === ID_VIDEO, echelles.pres)
      return new Surface(id, taille, canvas)
    })
    const toutes = [...medias, ...pages]
    const foule = [...toutes.filter(({ id }) => vedettes.has(id)), ...toutes.filter(({ id }) => !vedettes.has(id))]
    for (const { objet } of [...foule, ...cookies]) {
      porte.garderDedans(objet.material)
      if (objet.material.map) rendu.initTexture(objet.material.map) // envoyée maintenant, pas au milieu du film
    }
    return new Bazar(foule, cookies, vedettes.size)
  }

  /** Pages montrées : les premières de la foule. */
  get nombre(): number { return this.#nombre }

  /** Qualité : on retire d'abord les pages du fond, jamais celles que la loupe examine. */
  reglerNombre(part: number): void {
    this.#nombre = Math.max(Math.round(this.foule.length * part), this.#vedettes)
    this.foule.slice(this.#nombre).forEach((surface) => { surface.cacher() })
  }

  trouver(id: string): Surface {
    const surface = this.#parId.get(id)
    if (!surface) throw new Error(`Surface absente du bazar : ${id}`)
    return surface
  }
}
