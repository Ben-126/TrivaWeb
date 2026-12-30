import {
  BufferAttribute, BufferGeometry, CanvasTexture, Color, CustomBlending, DynamicDrawUsage, LinearFilter, LinearMipmapLinearFilter, MathUtils,
  Mesh, OneFactor, OneMinusSrcAlphaFactor, ShaderMaterial, SrcAlphaFactor, ZeroFactor,
} from 'three'
import { COULEURS } from '../constantes'
import { police, preparerSurface, type Contexte } from '../surfaces/commun'
import type { Cadre } from '../types'
import {
  fonteDArrivee, fonteDeDepart, largeurRelative, placerDansLEcran, placerEnGrand, placerPhrasesBleues, type Fonte, type Jeton, type PlaceJeton, type Sorte,
} from './composition'

const HAUTEUR_CASE = 1.36 // en hauteurs de lettre
const JEU = 0.14 // vide autour de chaque mot, pour que les voisins ne bavent pas
const COTE_ATLAS = 4096 // pixels au plus
const SOMMETS = 4
const PALEUR = '#3a3a3c' // les mots pas encore écrits
const CARACTERES_EN_COURS = 9 // l'écriture avance comme une vague courte
/**
 * Deux mots ne se croisent jamais : ceux qui restent sur leur ligne glissent, les autres s'effacent
 * sur place et se réécrivent à leur nouvelle place, l'un après l'autre.
 */
const FIN_DE_GLISSE = 0.8 // ceux qui glissent sont arrivés avant que les autres reviennent
const SAUT = {
  quelques: { part: { vague: 0, dure: 0.12 }, revient: { debut: 0.82, vague: 0.04, dure: 0.14 } },
  /** Le nouveau texte s'écrit en haut pendant que la fin de l'ancien s'efface en bas : jamais d'image vide. */
  tous: { part: { vague: 0.25, dure: 0.08 }, revient: { debut: 0.21, vague: 0.57, dure: 0.2 } },
} as const
const PART_QUI_GLISSE = 0.5 // si trop de mots changent de ligne, tous sautent
const ANISOTROPIE = 8

const SOMMET = /* glsl */ `
attribute vec2 uvDepart; attribute vec2 uvArrivee; attribute vec4 teinte;
varying vec2 vDepart; varying vec2 vArrivee; varying vec4 vTeinte;
void main() {
  vDepart = uvDepart; vArrivee = uvArrivee; vTeinte = teinte;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`
const FRAGMENT = /* glsl */ `
uniform sampler2D depart; uniform sampler2D arrivee; uniform float melange;
varying vec2 vDepart; varying vec2 vArrivee; varying vec4 vTeinte;
void main() {
  float encre = mix(texture2D(depart, vDepart).r, texture2D(arrivee, vArrivee).r, melange) * vTeinte.a;
  if (encre < 0.004) discard;
  gl_FragColor = vec4(vTeinte.rgb, encre);
  #include <colorspace_fragment>
}`

export interface EtatMots {
  /** 0 : les phrases bleues du tri. 1 : la réponse en plein écran, encore pâle. */
  readonly grandit: number
  /** Part de la réponse écrite. */
  readonly ecrit: number
  /** 0 : en plein écran. 1 : à sa place dans l'écran de Triva. */
  readonly range: number
  /** Présence de chaque [n]. */
  readonly citations: readonly number[]
}

interface Atlas { readonly texture: CanvasTexture; readonly uv: Float32Array; readonly largeurs: readonly number[] }

interface Trajet { readonly depart: readonly PlaceJeton[]; readonly arrivee: readonly PlaceJeton[]; readonly glisse: readonly boolean[]; readonly retour: keyof typeof SAUT }

const SANS_TRAJET: Trajet = { depart: [], arrivee: [], glisse: [], retour: 'tous' }

function tracer(depart: readonly PlaceJeton[], arrivee: readonly PlaceJeton[]): Trajet {
  const reste = depart.map(({ ligne }, i) => ligne === arrivee[i].ligne)
  const assez = reste.filter(Boolean).length >= reste.length * PART_QUI_GLISSE
  return { depart, arrivee, glisse: reste.map((r) => r && assez), retour: assez ? 'quelques' : 'tous' }
}

function suivre({ depart, arrivee, glisse, retour }: Trajet, i: number, part: number): { place: PlaceJeton; opacite: number } {
  if (glisse[i]) return { place: melanger(depart[i], arrivee[i], lisser(Math.min(part / FIN_DE_GLISSE, 1))), opacite: 1 }
  const saut = SAUT[retour]
  const rang = i / glisse.length
  const parti = (part - rang * saut.part.vague) / saut.part.dure
  if (parti < 1) return { place: depart[i], opacite: 1 - Math.max(parti, 0) }
  const { debut, vague, dure } = saut.revient
  return { place: arrivee[i], opacite: MathUtils.clamp((part - debut - rang * vague) / dure, 0, 1) }
}

function lisser(part: number): number {
  return MathUtils.smootherstep(part, 0, 1)
}

/** Chaque mot dessiné une fois, blanc sur noir, avec des lettres de « corps » pixels. */
function dessinerAtlas(ctx: Contexte, jetons: readonly Jeton[], fonteDe: (sorte: Sorte) => Fonte, corps: number): Atlas {
  const largeurs = jetons.map(({ texte, sorte }) => largeurRelative(ctx, texte, fonteDe(sorte)))
  const hauteurCase = Math.ceil(corps * HAUTEUR_CASE)
  let [x, y] = [0, 0]
  const cases = largeurs.map((largeur) => {
    const l = Math.ceil((largeur + 2 * JEU) * corps)
    if (x + l > COTE_ATLAS) [x, y] = [0, y + hauteurCase]
    const place = { x, y, l: (largeur + 2 * JEU) * corps }
    x += l
    return place
  })
  const taille = { largeur: COTE_ATLAS, hauteur: y + hauteurCase }
  const { canvas, ctx: dessin } = preparerSurface(taille, 1)
  dessin.fillStyle = '#000'
  dessin.fillRect(0, 0, taille.largeur, taille.hauteur)
  dessin.fillStyle = '#fff'
  dessin.textBaseline = 'middle'
  const uv = new Float32Array(jetons.length * SOMMETS * 2)
  cases.forEach((c, i) => {
    const fonte = fonteDe(jetons[i].sorte)
    const agrandi = corps / fonte.corps
    dessin.font = police(fonte.corps, fonte.graisse)
    dessin.setTransform(agrandi, 0, 0, agrandi, c.x + JEU * corps, c.y + hauteurCase / 2)
    dessin.fillText(jetons[i].texte, 0, 0)
    const [gauche, droite] = [c.x / taille.largeur, (c.x + c.l) / taille.largeur]
    const [haut, bas] = [1 - c.y / taille.hauteur, 1 - (c.y + hauteurCase) / taille.hauteur]
    uv.set([gauche, haut, droite, haut, gauche, bas, droite, bas], i * SOMMETS * 2)
  })
  const texture = new CanvasTexture(canvas)
  texture.minFilter = LinearMipmapLinearFilter
  texture.magFilter = LinearFilter
  texture.anisotropy = ANISOTROPIE
  return { texture, uv, largeurs }
}

/**
 * Les mots de la réponse. Ce sont les mêmes du début à la fin : les phrases bleues du tri grandissent,
 * s'écrivent en plein écran, puis chaque mot rejoint sa place exacte dans l'écran de Triva.
 */
export class MotsReponse {
  readonly objet: Mesh<BufferGeometry, ShaderMaterial>
  readonly #ctx = preparerSurface({ largeur: 1, hauteur: 1 }, 1).ctx
  readonly #jetons: readonly Jeton[]
  readonly #dansLEcran: readonly PlaceJeton[]
  readonly #caracteres: number
  #versLeGrand: Trajet = SANS_TRAJET
  #versLEcran: Trajet = SANS_TRAJET
  #largeurs: { depart: readonly number[]; arrivee: readonly number[] } = { depart: [], arrivee: [] }

  constructor() {
    const { jetons, places } = placerDansLEcran(this.#ctx)
    this.#jetons = jetons
    this.#dansLEcran = places
    this.#caracteres = jetons.reduce((fin, { debut, texte }) => Math.max(fin, debut + texte.length), 0)
    const geometrie = new BufferGeometry()
    geometrie.setIndex(jetons.flatMap((_, i) => [0, 2, 1, 1, 2, 3].map((coin) => i * SOMMETS + coin)))
    for (const [nom, composantes] of [['position', 3], ['teinte', 4]] as const) {
      const attribut = new BufferAttribute(new Float32Array(jetons.length * SOMMETS * composantes), composantes)
      geometrie.setAttribute(nom, attribut.setUsage(DynamicDrawUsage))
    }
    // « Opaque » pour Three.js, donc visible dans le verre de la loupe, comme les pages du bazar.
    const matiere = new ShaderMaterial({
      vertexShader: SOMMET, fragmentShader: FRAGMENT, depthWrite: false,
      uniforms: { depart: { value: null }, arrivee: { value: null }, melange: { value: 0 } },
      blending: CustomBlending, blendSrc: SrcAlphaFactor, blendDst: OneMinusSrcAlphaFactor,
      blendSrcAlpha: ZeroFactor, blendDstAlpha: OneFactor, // l'image reste opaque : la page ne se voit jamais au travers
    })
    this.objet = new Mesh(geometrie, matiere)
    this.objet.frustumCulled = false
  }

  /** corpsDepart, corpsArrivee : hauteur des lettres à dessiner, en pixels de l'écran. */
  cadrer(cadre: Cadre, corps: { readonly depart: number; readonly arrivee: number }): void {
    const bleues = placerPhrasesBleues(this.#ctx, cadre)
    const enGrand = placerEnGrand(this.#ctx, cadre)
    if (bleues.length !== this.#jetons.length || enGrand.length !== this.#jetons.length) {
      throw new Error('Les phrases du tri et la réponse n\'ont pas les mêmes mots')
    }
    this.#versLeGrand = tracer(bleues, enGrand)
    this.#versLEcran = tracer(enGrand, this.#dansLEcran)
    const { geometry, material } = this.objet
    const depart = dessinerAtlas(this.#ctx, this.#jetons, fonteDeDepart, corps.depart)
    const arrivee = dessinerAtlas(this.#ctx, this.#jetons, fonteDArrivee, corps.arrivee)
    this.#largeurs = { depart: depart.largeurs, arrivee: arrivee.largeurs }
    for (const [nom, atlas] of [['depart', depart], ['arrivee', arrivee]] as const) {
      material.uniforms[nom].value?.dispose()
      material.uniforms[nom].value = atlas.texture
    }
    geometry.setAttribute('uvDepart', new BufferAttribute(depart.uv, 2))
    geometry.setAttribute('uvArrivee', new BufferAttribute(arrivee.uv, 2))
  }

  /** Hauteur des grandes lettres, en millimètres : sert à choisir la finesse des textures. */
  tailleEnGrand(cadre: Cadre): number { return placerEnGrand(this.#ctx, cadre)[0].taille }

  poser(etat: EtatMots): void {
    const { position, teinte } = this.objet.geometry.attributes
    this.objet.material.uniforms.melange.value = etat.range
    this.#jetons.forEach((jeton, i) => {
      const { place, opacite } = this.#placer(i, etat)
      const couleur = this.#teinter(jeton, etat)
      const largeur = MathUtils.lerp(this.#largeurs.depart[i], this.#largeurs.arrivee[i], etat.range)
      const [gauche, droite] = [place.x - JEU * place.taille, place.x + (largeur + JEU) * place.taille]
      const demi = (HAUTEUR_CASE / 2) * place.taille
      for (let coin = 0; coin < SOMMETS; coin++) {
        position.setXYZ(i * SOMMETS + coin, coin % 2 ? droite : gauche, place.y + (coin < 2 ? demi : -demi), 0)
        teinte.setXYZW(i * SOMMETS + coin, couleur.r, couleur.g, couleur.b, opacite)
      }
    })
    position.needsUpdate = true
    teinte.needsUpdate = true
  }

  #placer(i: number, { grandit, range, citations }: EtatMots): { place: PlaceJeton; opacite: number } {
    const { place, opacite } = range > 0 ? suivre(this.#versLEcran, i, range) : suivre(this.#versLeGrand, i, grandit)
    const { sorte, phrase } = this.#jetons[i]
    if (sorte !== 'citation') return { place, opacite }
    // [n] grossit depuis son milieu, là où le fil s'est rétracté.
    const presence = citations[phrase]
    const taille = place.taille * (0.5 + 0.5 * presence)
    return { place: { ...place, x: place.x + ((place.taille - taille) * this.#largeurs.arrivee[i]) / 2, taille }, opacite: presence }
  }

  #teinter({ sorte, debut }: Jeton, { grandit, ecrit }: EtatMots): Color {
    const bleu = new Color(COULEURS.bleuSombre)
    if (sorte === 'citation') return bleu
    const avance = ecrit * (this.#caracteres + CARACTERES_EN_COURS)
    const blanc = MathUtils.clamp((avance - debut) / CARACTERES_EN_COURS, 0, 1)
    return bleu.lerp(new Color(PALEUR), lisser(grandit)).lerp(new Color(COULEURS.trait), blanc)
  }
}

function melanger(a: PlaceJeton, b: PlaceJeton, part: number): PlaceJeton {
  if (part <= 0) return a
  if (part >= 1) return b
  return { ligne: b.ligne, x: MathUtils.lerp(a.x, b.x, part), y: MathUtils.lerp(a.y, b.y, part), taille: a.taille * (b.taille / a.taille) ** part }
}
