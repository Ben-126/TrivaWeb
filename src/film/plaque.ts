import {
  CanvasTexture, CustomBlending, LinearMipmapLinearFilter, Mesh, OneFactor, OneMinusSrcAlphaFactor, PlaneGeometry,
  ShaderMaterial, SrcAlphaFactor, SRGBColorSpace, Vector2, Vector4, ZeroFactor, type Texture,
} from 'three'
import type { Rect } from './surfaces/commun'
import { MM_PAR_POINT, pointDeLEcran } from './vues-porte'

const ANISOTROPIE = 8

/** Image d'écran, nette même réduite. */
export function creerTexture(toile: HTMLCanvasElement): CanvasTexture {
  const texture = new CanvasTexture(toile)
  texture.colorSpace = SRGBColorSpace
  texture.minFilter = LinearMipmapLinearFilter
  texture.anisotropy = ANISOTROPIE
  return texture
}

const SOMMETS = /* glsl */ `
uniform vec2 taille;
varying vec2 vPoint;
void main() {
  vPoint = position.xy * taille;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`

const PIXELS = /* glsl */ `
uniform sampler2D carte;
uniform vec4 fenetre;
uniform vec2 taille;
uniform float rayon;
uniform float force;
uniform float clarte;
varying vec2 vPoint;
void main() {
  vec2 coin = abs(vPoint) - taille * 0.5 + rayon;
  float bord = length(max(coin, 0.0)) + min(max(coin.x, coin.y), 0.0) - rayon;
  float dedans = clamp(0.5 - bord / max(fwidth(bord), 0.0001), 0.0, 1.0);
  vec4 couleur = texture2D(carte, mix(fenetre.xy, fenetre.zw, vPoint / taille + 0.5));
  gl_FragColor = vec4(couleur.rgb * clarte, couleur.a * dedans * force);
  #include <colorspace_fragment>
}`

export interface PlacePlaque {
  /** Où elle est sur l'écran, en points iOS. */
  readonly place: Rect
  /** Part de l'image montrée, de 0 à 1 depuis le coin haut gauche ; toute l'image par défaut. */
  readonly fenetre?: Rect
  readonly rayon?: number
  readonly force?: number
  /** 1 : l'image telle quelle. 0 : noire. */
  readonly clarte?: number
}

const TOUT: Rect = { x: 0, y: 0, l: 1, h: 1 }

/** Un morceau d'image posé sur l'écran de l'iPhone, avec des coins ronds. Le déplacer ne coûte rien : rien n'est redessiné. */
export class Plaque {
  readonly objet: Mesh<PlaneGeometry, ShaderMaterial>

  constructor(texture: Texture, ordre: number) {
    // Rangée avec les objets opaques, comme l'écran : elle se voit dans le verre de la clé.
    this.objet = new Mesh(new PlaneGeometry(1, 1), new ShaderMaterial({
      vertexShader: SOMMETS, fragmentShader: PIXELS,
      uniforms: {
        carte: { value: texture }, fenetre: { value: new Vector4(0, 0, 1, 1) }, taille: { value: new Vector2(1, 1) },
        rayon: { value: 0 }, force: { value: 1 }, clarte: { value: 1 },
      },
      depthTest: false, depthWrite: false, blending: CustomBlending, blendSrc: SrcAlphaFactor, blendDst: OneMinusSrcAlphaFactor,
      blendSrcAlpha: ZeroFactor, blendDstAlpha: OneFactor,
    }))
    this.objet.renderOrder = ordre
    this.objet.visible = false
  }

  poser(plaque: PlacePlaque): void {
    const { place } = plaque
    const centre = pointDeLEcran(place.x + place.l / 2, place.y + place.h / 2)
    this.objet.position.set(centre.x, centre.y, 0)
    this.objet.scale.set(place.l * MM_PAR_POINT, place.h * MM_PAR_POINT, 1)
    this.#regler(plaque)
  }

  /** La même, posée à plat sur l'image du film : x et y sont le centre, en pixels depuis le milieu, y vers le haut. */
  poserALImage(plaque: PlacePlaque): void {
    const { x, y, l, h } = plaque.place
    this.objet.position.set(x, y, 0)
    this.objet.scale.set(l, h, 1)
    this.#regler(plaque)
  }

  #regler({ place, fenetre = TOUT, rayon = 0, force = 1, clarte = 1 }: PlacePlaque): void {
    const { uniforms } = this.objet.material
    this.objet.visible = force > 0 && place.l > 0 && place.h > 0
    uniforms.taille.value.set(place.l, place.h)
    uniforms.fenetre.value.set(fenetre.x, 1 - fenetre.y - fenetre.h, fenetre.x + fenetre.l, 1 - fenetre.y)
    uniforms.rayon.value = rayon
    uniforms.force.value = force
    uniforms.clarte.value = clarte
  }

  cacher(): void {
    this.objet.visible = false
  }
}
