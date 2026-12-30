import {
  BufferAttribute, BufferGeometry, CanvasTexture, Color, CustomBlending, DynamicDrawUsage, LinearFilter, LinearMipmapLinearFilter,
  MathUtils, Mesh, MeshBasicMaterial, OneMinusSrcAlphaFactor, SrcAlphaFactor,
} from 'three'
import { COULEURS } from '../constantes'
import { BONNES_PAGES } from '../contenu'
import { melangerPoses, type Pose } from '../poses'
import { GRAISSE_PHRASE, TAILLE_PHRASE, type PhraseEnPlace } from '../raccords'
import { ecrire, mesurer, police, preparerSurface, type Contexte, type TexteDessine } from '../surfaces/commun'
import { creerPage, tailleDe } from '../surfaces/pages'
import type { EtatPhrase } from './partition'
import { remettreEnLignes, type PlaceDeMot } from './remise'

const INTERLIGNE = 27
const ECHELLE_TEXTURE = 4
const LARGEUR_ATLAS = 500 // points
const JEU = 3 // points vides autour de chaque mot, pour que les voisins ne bavent pas
const ORDRE_PHRASE = 6 // au-dessus des pages, sous les grands mots et la loupe
const SOMMETS = 4

interface Point { readonly x: number; readonly y: number }

/** Place de chaque mot dans le bloc, en points de la page. */
function placerMots(ctx: Contexte, lignes: readonly string[]): PlaceDeMot[] {
  const fonte = police(TAILLE_PHRASE, GRAISSE_PHRASE)
  return lignes.flatMap((ligne, rang) => {
    const mots = ligne.split(' ')
    return mots.map((mot, i) => {
      const debut = mesurer(ctx, mots.slice(0, i).join(' ') + (i > 0 ? ' ' : ''), fonte)
      return { x: debut + mesurer(ctx, mot, fonte) / 2, ligne: rang }
    })
  })
}

/** Lignes de la phrase sur la page, et leur coin haut gauche depuis le centre de la page. */
function lireSurLaPage(index: number): { lignes: string[]; coin: Point } {
  const { zones } = creerPage({ type: 'bonne', index }, 1)
  const [premiere] = zones.phrase
  if (!premiere) throw new Error(`Phrase absente de la bonne page ${index}`)
  const { largeur, hauteur } = tailleDe({ type: 'bonne', index })
  return { lignes: zones.textes.map(({ texte }) => texte), coin: { x: premiere.x - largeur / 2, y: hauteur / 2 - premiere.y } }
}

/**
 * La phrase utile d'une bonne page, mot par mot. Posée exactement sur le texte de la page, elle bleuit,
 * puis vole d'un bloc jusqu'à sa place finale, où ses mots se remettent en lignes (voir remise.ts).
 */
export class PhraseEnMots {
  readonly objet: Mesh<BufferGeometry, MeshBasicMaterial>
  readonly #mots: readonly string[]
  readonly #largeurs: readonly number[]
  readonly #surLaPage: readonly PlaceDeMot[]
  readonly #ctx: Contexte
  /** Coin haut gauche du bloc depuis le centre de la page. */
  readonly #coin: Point
  #enPlace: readonly PlaceDeMot[] = []
  #interligneEnPlace = INTERLIGNE

  constructor(index: number) {
    this.#mots = BONNES_PAGES[index].phrase.split(' ')
    const { lignes, coin } = lireSurLaPage(index)
    const hauteurAtlas = INTERLIGNE * 4
    const { canvas, ctx } = preparerSurface({ largeur: LARGEUR_ATLAS, hauteur: hauteurAtlas }, ECHELLE_TEXTURE)
    this.#ctx = ctx
    this.#surLaPage = placerMots(ctx, lignes)
    this.#coin = coin
    this.#largeurs = this.#mots.map((mot) => mesurer(ctx, mot, police(TAILLE_PHRASE, GRAISSE_PHRASE)) + JEU * 2)
    ctx.fillStyle = '#000000'
    ctx.fillRect(0, 0, LARGEUR_ATLAS, hauteurAtlas)
    const texture = this.#dessiner(canvas, hauteurAtlas)
    this.objet = new Mesh(this.#creerGeometrie(hauteurAtlas), new MeshBasicMaterial({
      alphaMap: texture, vertexColors: true, depthWrite: false,
      polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, // collée à la page, juste devant elle
      // Même choix que les pages : fondu, mais visible dans le verre.
      blending: CustomBlending, blendSrc: SrcAlphaFactor, blendDst: OneMinusSrcAlphaFactor,
    }))
    this.objet.renderOrder = ORDRE_PHRASE
    this.objet.frustumCulled = false
    this.objet.visible = false
  }

  /** À appeler quand la taille de l'image change. */
  cadrer(place: PhraseEnPlace): void {
    this.#enPlace = placerMots(this.#ctx, place.lignes)
    this.#interligneEnPlace = (place.interligne * TAILLE_PHRASE) / place.taille
  }

  /** Échelle de la pose d'arrivée, en pixels CSS par point : la pose vise le coin haut gauche du bloc. */
  static echelle(place: PhraseEnPlace): number { return place.taille / TAILLE_PHRASE }

  /**
   * bleu : part des mots déjà bleus. vol : 0 sur la page, 1 en place. lignes : 0 celles de la page, 1 celles de l'arrivée.
   * nuit : 0 bleu pour fond clair, 1 bleu pour fond noir. presence : 1 pleine, 0 invisible.
   */
  poser(page: Pose, arrivee: Pose, { bleu, vol, lignes, nuit }: EtatPhrase, presence = 1): void {
    this.objet.visible = bleu > 0
    if (!this.objet.visible) return
    const pose = melangerPoses(page, arrivee, vol)
    this.objet.position.copy(pose.position)
    this.objet.quaternion.copy(pose.orientation)
    this.objet.scale.setScalar(pose.echelle)
    const teinte = new Color(COULEURS.bleuClair).lerp(new Color(COULEURS.bleuSombre), nuit)
    const encre = new Color('#111111')
    const { position, color } = this.objet.geometry.attributes
    const nombre = this.#mots.length
    const interligne = MathUtils.lerp(INTERLIGNE, this.#interligneEnPlace, vol)
    remettreEnLignes(this.#surLaPage, this.#enPlace, lignes).forEach(({ x: dansLeBloc, ligne, opacite }, i) => {
      const x = dansLeBloc + this.#coin.x * (1 - vol)
      const y = this.#coin.y * (1 - vol) - (ligne + 0.5) * interligne
      const couleur = encre.clone().lerp(teinte, Math.min(Math.max(bleu * nombre - i, 0), 1))
      const [demiLargeur, demiHauteur] = [this.#largeurs[i] / 2, INTERLIGNE / 2]
      for (let coin = 0; coin < SOMMETS; coin++) {
        const sommet = i * SOMMETS + coin
        position.setXYZ(sommet, x + (coin % 2 ? demiLargeur : -demiLargeur), y + (coin < 2 ? demiHauteur : -demiHauteur), 0)
        color.setXYZW(sommet, couleur.r, couleur.g, couleur.b, opacite * presence)
      }
    })
    position.needsUpdate = true
    color.needsUpdate = true
  }

  /** Coin haut gauche de chaque mot dans l'atlas, en points. */
  #ranger(): Point[] {
    let [x, y] = [0, 0]
    return this.#largeurs.map((largeur) => {
      if (x + largeur > LARGEUR_ATLAS) [x, y] = [0, y + INTERLIGNE]
      const coin = { x, y }
      x += largeur
      return coin
    })
  }

  #dessiner(canvas: HTMLCanvasElement, hauteurAtlas: number): CanvasTexture {
    const journal: TexteDessine[] = []
    const style = { fonte: police(TAILLE_PHRASE, GRAISSE_PHRASE), couleur: '#ffffff', interligne: INTERLIGNE }
    this.#ranger().forEach(({ x, y }, i) => {
      if (y + INTERLIGNE > hauteurAtlas) throw new Error('Phrase trop longue pour sa texture')
      ecrire(this.#ctx, journal, this.#mots[i], style, { x: x + JEU, y, largeurMax: LARGEUR_ATLAS })
    })
    const texture = new CanvasTexture(canvas)
    texture.minFilter = LinearMipmapLinearFilter
    texture.magFilter = LinearFilter
    texture.anisotropy = 4
    return texture
  }

  #creerGeometrie(hauteurAtlas: number): BufferGeometry {
    const nombre = this.#mots.length
    const uv = new Float32Array(nombre * SOMMETS * 2)
    const index: number[] = []
    this.#ranger().forEach(({ x, y }, i) => {
      const [gauche, droite] = [x / LARGEUR_ATLAS, (x + this.#largeurs[i]) / LARGEUR_ATLAS]
      const [haut, bas] = [1 - y / hauteurAtlas, 1 - (y + INTERLIGNE) / hauteurAtlas]
      uv.set([gauche, haut, droite, haut, gauche, bas, droite, bas], i * SOMMETS * 2)
      const s = i * SOMMETS
      index.push(s, s + 2, s + 1, s + 1, s + 2, s + 3)
    })
    const geometrie = new BufferGeometry()
    geometrie.setIndex(index)
    geometrie.setAttribute('uv', new BufferAttribute(uv, 2))
    for (const [nom, composantes] of [['position', 3], ['color', 4]] as const) {
      const attribut = new BufferAttribute(new Float32Array(nombre * SOMMETS * composantes), composantes)
      attribut.setUsage(DynamicDrawUsage)
      geometrie.setAttribute(nom, attribut)
    }
    return geometrie
  }
}
