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
import { lisser, SANS_TRAJET, suivre, tracerTrajet, type Etape, type Trajet } from './trajets'

const HAUTEUR_CASE = 1.36 // en hauteurs de lettre
const JEU = 0.14 // vide autour de chaque mot, pour que les voisins ne bavent pas
const COTE_ATLAS = 4096 // pixels au plus
const SOMMETS = 4
const PALEUR = '#3a3a3c' // les mots pas encore écrits
/** Pendant qu'un fil relie une phrase à sa source, les deux autres phrases reculent. */
const RETRAIT = { couleur: '#5a5a5e', force: 0.85 } as const
const CARACTERES_EN_COURS = 9 // l'écriture avance comme une vague courte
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
  /** Longueur de chaque fil, de 0 à 1. */
  readonly fils: readonly number[]
}

interface Atlas { readonly texture: CanvasTexture; readonly uv: Float32Array; readonly largeurs: readonly number[] }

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
  /** Les mots qui changent de ligne : le temps de partir, ils sont à deux endroits. */
  readonly #fantomes: Mesh<BufferGeometry, ShaderMaterial>
  readonly #jetons: readonly Jeton[]
  /** Sans la place des [n] : le texte se resserre, puis s'écarte quand un numéro arrive. */
  readonly #dansLEcran: readonly PlaceJeton[]
  /** Largeur que chaque [n] prendra à gauche de chaque mot. */
  readonly #ecarts: readonly (readonly number[])[]
  readonly #caracteres: number
  #versLeGrand: Trajet = SANS_TRAJET
  #versLEcran: Trajet = SANS_TRAJET
  #largeurs: { depart: readonly number[]; arrivee: readonly number[] } = { depart: [], arrivee: [] }

  constructor() {
    const { jetons, places } = placerDansLEcran(this.#ctx)
    this.#jetons = jetons
    this.#ecarts = mesurerEcarts(this.#ctx, jetons, places)
    this.#dansLEcran = places.map((place, i) => ({ ...place, x: place.x - this.#ecarts[i].reduce((somme, l) => somme + l, 0) }))
    this.#caracteres = jetons.reduce((fin, { debut, texte }) => Math.max(fin, debut + texte.length), 0)
    // « Opaque » pour Three.js, donc visible dans le verre de la loupe, comme les pages du bazar.
    const matiere = new ShaderMaterial({
      vertexShader: SOMMET, fragmentShader: FRAGMENT, depthWrite: false,
      uniforms: { depart: { value: null }, arrivee: { value: null }, melange: { value: 0 } },
      blending: CustomBlending, blendSrc: SrcAlphaFactor, blendDst: OneMinusSrcAlphaFactor,
      blendSrcAlpha: ZeroFactor, blendDstAlpha: OneFactor, // l'image reste opaque : la page ne se voit jamais au travers
    })
    this.objet = new Mesh(creerCases(jetons.length), matiere)
    this.#fantomes = new Mesh(creerCases(jetons.length), matiere)
    for (const mots of [this.objet, this.#fantomes]) mots.frustumCulled = false
    this.objet.add(this.#fantomes)
  }

  /** corpsDepart, corpsArrivee : hauteur des lettres à dessiner, en pixels de l'écran. */
  cadrer(cadre: Cadre, corps: { readonly depart: number; readonly arrivee: number }): void {
    const bleues = placerPhrasesBleues(this.#ctx, cadre)
    const enGrand = placerEnGrand(this.#ctx, cadre)
    if (bleues.length !== this.#jetons.length || enGrand.length !== this.#jetons.length) {
      throw new Error('Les phrases du tri et la réponse n\'ont pas les mêmes mots')
    }
    this.#versLeGrand = tracerTrajet(bleues, enGrand)
    this.#versLEcran = tracerTrajet(enGrand, this.#dansLEcran)
    const { material } = this.objet
    const depart = dessinerAtlas(this.#ctx, this.#jetons, fonteDeDepart, corps.depart)
    const arrivee = dessinerAtlas(this.#ctx, this.#jetons, fonteDArrivee, corps.arrivee)
    this.#largeurs = { depart: depart.largeurs, arrivee: arrivee.largeurs }
    for (const [nom, atlas] of [['depart', depart], ['arrivee', arrivee]] as const) {
      material.uniforms[nom].value?.dispose()
      material.uniforms[nom].value = atlas.texture
    }
    for (const { geometry } of [this.objet, this.#fantomes]) {
      geometry.setAttribute('uvDepart', new BufferAttribute(depart.uv, 2))
      geometry.setAttribute('uvArrivee', new BufferAttribute(arrivee.uv, 2))
    }
  }

  /** Hauteur des grandes lettres, en millimètres : sert à choisir la finesse des textures. */
  tailleEnGrand(cadre: Cadre): number { return placerEnGrand(this.#ctx, cadre)[0].taille }

  /** L'ordre de dessin suit celui des mots. */
  ranger(ordre: number): void {
    for (const mots of [this.objet, this.#fantomes]) mots.renderOrder = ordre
  }

  poser(etat: EtatMots): void {
    this.objet.material.uniforms.melange.value = etat.range
    let partent = false
    this.#jetons.forEach((jeton, i) => {
      const { place, opacite, fantome } = this.#placer(i, etat)
      const couleur = this.#teinter(jeton, etat)
      const largeur = MathUtils.lerp(this.#largeurs.depart[i], this.#largeurs.arrivee[i], etat.range)
      remplirCase(this.objet.geometry, i, place, largeur, couleur, opacite)
      remplirCase(this.#fantomes.geometry, i, fantome?.place ?? place, largeur, couleur, fantome?.opacite ?? 0)
      partent ||= fantome !== null
    })
    this.#fantomes.visible = partent
    for (const { geometry: { attributes } } of [this.objet, this.#fantomes]) {
      attributes.position.needsUpdate = true
      attributes.teinte.needsUpdate = true
    }
  }

  #placer(i: number, { grandit, range, citations }: EtatMots): Etape {
    const etape = range > 0 ? suivre(this.#versLEcran, i, range) : suivre(this.#versLeGrand, i, grandit)
    const ecart = this.#ecarts[i].reduce((somme, largeur, n) => somme + largeur * citations[n], 0)
    const place = { ...etape.place, x: etape.place.x + ecart }
    const { sorte, phrase } = this.#jetons[i]
    if (sorte !== 'citation') return { ...etape, place }
    // [n] grossit depuis son milieu, là où le fil s'est rétracté.
    const presence = citations[phrase]
    const taille = place.taille * (0.5 + 0.5 * presence)
    return { place: { ...place, x: place.x + ((place.taille - taille) * this.#largeurs.arrivee[i]) / 2, taille }, opacite: presence, fantome: null }
  }

  #teinter({ sorte, debut, phrase }: Jeton, { grandit, ecrit, fils }: EtatMots): Color {
    const bleu = new Color(COULEURS.bleuSombre)
    if (sorte === 'citation') return bleu
    const avance = ecrit * (this.#caracteres + CARACTERES_EN_COURS)
    const blanc = MathUtils.clamp((avance - debut) / CARACTERES_EN_COURS, 0, 1)
    const ailleurs = Math.max(...fils.map((longueur, i) => (i === phrase ? 0 : longueur))) * (1 - fils[phrase])
    return bleu.lerp(new Color(PALEUR), lisser(grandit)).lerp(new Color(COULEURS.trait), blanc)
      .lerp(new Color(RETRAIT.couleur), ailleurs * RETRAIT.force)
  }
}

/** Pour chaque mot, la place que prend chaque [n] placé avant lui sur sa ligne, espace comprise. */
function mesurerEcarts(ctx: Contexte, jetons: readonly Jeton[], places: readonly PlaceJeton[]): number[][] {
  const ecarts = jetons.map(() => [0, 0, 0])
  jetons.forEach(({ sorte, phrase }, i) => {
    if (sorte !== 'citation') return
    const mot = places[i - 1]
    const finDuMot = mot.x + largeurRelative(ctx, jetons[i - 1].texte, fonteDArrivee('mot')) * mot.taille
    for (let j = i + 1; j < jetons.length && places[j].ligne === places[i].ligne; j++) ecarts[j][phrase] = places[i + 1].x - finDuMot
  })
  return ecarts
}

function creerCases(nombre: number): BufferGeometry {
  const geometrie = new BufferGeometry()
  geometrie.setIndex(Array.from({ length: nombre }, (_, i) => [0, 2, 1, 1, 2, 3].map((coin) => i * SOMMETS + coin)).flat())
  for (const [nom, composantes] of [['position', 3], ['teinte', 4]] as const) {
    const attribut = new BufferAttribute(new Float32Array(nombre * SOMMETS * composantes), composantes)
    geometrie.setAttribute(nom, attribut.setUsage(DynamicDrawUsage))
  }
  return geometrie
}

function remplirCase({ attributes: { position, teinte } }: BufferGeometry, i: number, place: PlaceJeton, largeur: number, couleur: Color, opacite: number): void {
  const [gauche, droite] = [place.x - JEU * place.taille, place.x + (largeur + JEU) * place.taille]
  const demi = (HAUTEUR_CASE / 2) * place.taille
  for (let coin = 0; coin < SOMMETS; coin++) {
    position.setXYZ(i * SOMMETS + coin, coin % 2 ? droite : gauche, place.y + (coin < 2 ? demi : -demi), 0)
    teinte.setXYZW(i * SOMMETS + coin, couleur.r, couleur.g, couleur.b, opacite)
  }
}
