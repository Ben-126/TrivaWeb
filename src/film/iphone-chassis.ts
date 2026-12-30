import {
  AdditiveBlending, BufferGeometry, Color, CustomBlending, Float32BufferAttribute, Group, Mesh, MeshPhysicalMaterial, MeshStandardMaterial,
  OneFactor, OneMinusSrcAlphaFactor, Shape, ShapeGeometry, SrcAlphaFactor, ZeroFactor, type Material,
} from 'three'
import { COULEURS, ORDRE, PORTE } from './constantes'
import { MatiereTrait } from './matiere-porte'
import { creerTrait, tracerCadre } from './porte-formes'

/* Ce qui recouvre la porte quand elle devient un iPhone : tranche en aluminium, bord noir du verre, reflet de la vitre. Millimètres. */

const SEGMENTS_COINS = 24
const JEU = 0.05 // juste devant les faces de la porte
/** Aluminium satiné, gris moyen : il se détache du fond blanc comme de l'écran noir. */
const ALUMINIUM = { couleur: '#85868c', boutons: '#5f6066', rugosite: 0.27 } as const
/** Arrondi de la tranche, vu en coupe : large et doux devant, plus plein derrière. */
const LEVRE = { devant: 0.62, profonde: 1.25, derriere: 1.5, pas: 7 } as const
/** Le trait de la porte (retrait 1,5 ; largeur 0,24, voir porte.ts) glisse jusqu'à la tranche et se fond dedans. */
const TRAIT = { retrait: 1.5, largeur: 0.24, arrivee: 0.34, seFond: 0.72 } as const
const CACHE = { retrait: 1.2, largeur: 0.9 } as const // plus large que le trait : rien ne dépasse, même de loin
const VITRE = { rugosite: 0.06, force: 0.85 } as const
const ORDRE_CHASSIS = { metal: ORDRE.cadre + 0.5, cache: ORDRE.trait + 0.5, trait: ORDRE.trait + 0.6, vitre: ORDRE.trait + 0.7 } as const
const ECART_MINIMAL = 0.002

interface Point { readonly x: number; readonly y: number; readonly nx: number; readonly ny: number }

/** Le tour de l'iPhone, avec la direction qui sort en chaque point. */
function contour(rayon: number): Point[] {
  const x = PORTE.largeur / 2 - rayon
  const coins = [[x, rayon], [x, PORTE.hauteur - rayon], [-x, PORTE.hauteur - rayon], [-x, rayon]] as const
  return coins.flatMap(([cx, cy], coin) => Array.from({ length: SEGMENTS_COINS + 1 }, (_, i) => {
    const angle = (coin - 1 + i / SEGMENTS_COINS) * (Math.PI / 2)
    const [nx, ny] = [Math.cos(angle), Math.sin(angle)]
    return { x: cx + rayon * nx, y: cy + rayon * ny, nx, ny }
  }))
}

interface Coupe { readonly retrait: number; readonly z: number; readonly dehors: number; readonly devant: number }

/**
 * L'arrondi est dans la lumière, pas dans la forme : la face avant de la porte reste plate dessous, une lèvre qui reculerait passerait derrière.
 * De 0 à 45 degrés on est sur la face, de 45 à 90 sur la tranche.
 */
function couper(): Coupe[] {
  const levre = (large: number, profond: number, z: number, sens: 1 | -1): Coupe[] => Array.from({ length: 2 * LEVRE.pas + 1 }, (_, i) => {
    const part = i / LEVRE.pas - 1 // -1 : sur la face ; 0 : l'arête ; 1 : sur la tranche
    const angle = ((part + 1) * Math.PI) / 4
    return { retrait: large * Math.max(0, -part), z: z - sens * profond * Math.max(0, part), dehors: Math.sin(angle), devant: sens * Math.cos(angle) }
  })
  return [...levre(LEVRE.devant, LEVRE.profonde, JEU, 1), ...levre(LEVRE.derriere, LEVRE.derriere, -PORTE.epaisseur - JEU, -1).reverse()]
}

const COUPE = couper()

/** Balaye la coupe le long du contour. */
function creerTranche(rayon: number): BufferGeometry {
  const points = contour(rayon)
  const places = points.flatMap(({ x, y, nx, ny }) => COUPE.flatMap(({ retrait, z }) => [x + nx * (JEU - retrait), y + ny * (JEU - retrait), z]))
  const normales = points.flatMap(({ nx, ny }) => COUPE.flatMap(({ dehors, devant }) => [nx * dehors, ny * dehors, devant]))
  const faces = points.flatMap((_, i) => COUPE.slice(1).flatMap((__, j) => {
    const [a, b] = [i * COUPE.length + j, ((i + 1) % points.length) * COUPE.length + j]
    return [a, a + 1, b, b, a + 1, b + 1]
  }))
  const geometrie = new BufferGeometry()
  geometrie.setAttribute('position', new Float32BufferAttribute(places, 3))
  geometrie.setAttribute('normal', new Float32BufferAttribute(normales, 3))
  geometrie.setIndex(faces)
  return geometrie
}

/** Les fines bandes d'antenne, d'un gris à peine différent, à 14 mm des bouts. */
function creerAluminium(): MeshStandardMaterial {
  const matiere = new MeshStandardMaterial({ color: ALUMINIUM.couleur, roughness: ALUMINIUM.rugosite, metalness: 1, polygonOffset: true, polygonOffsetUnits: -8 })
  matiere.onBeforeCompile = (programme) => {
    programme.vertexShader = programme.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vTranche;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvTranche = position.xy;')
    programme.fragmentShader = programme.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vTranche;')
      .replace('#include <color_fragment>', `#include <color_fragment>
float duBout = min(vTranche.y, ${PORTE.hauteur.toFixed(1)} - vTranche.y);
float bande = (1.0 - smoothstep(0.42, 0.5, abs(duBout - 14.0))) * step(${(PORTE.largeur / 2 - 2).toFixed(2)}, abs(vTranche.x));
diffuseColor.rgb *= 1.0 - 0.3 * bande;`)
  }
  return matiere
}

function decaler(matiere: Material, force: number): void {
  matiere.polygonOffset = true
  matiere.polygonOffsetFactor = -force
  matiere.polygonOffsetUnits = -force
}

function creerLigne(largeur: number, couleur: string, force: number): MatiereTrait {
  const matiere = new MatiereTrait(largeur, [])
  matiere.color.set(couleur)
  matiere.customProgramCacheKey = () => `trait ${largeur}` // la largeur est écrite dans le programme : sans clé, toutes les lignes prendraient celle de la porte
  // Rangée avec les objets opaques, pour passer dans l'ordre et se voir dans le verre de la clé.
  Object.assign(matiere, {
    depthWrite: false, blending: CustomBlending, blendSrc: SrcAlphaFactor, blendDst: OneMinusSrcAlphaFactor, blendSrcAlpha: ZeroFactor, blendDstAlpha: OneFactor,
  })
  decaler(matiere, force)
  return matiere
}

export interface EtatChassis {
  readonly rayon: number
  /** 0 : la porte telle quelle. 1 : tranche en aluminium. */
  readonly metal: number
  /** 0 : le trait est celui de la porte. 1 : il est devenu l'arête de métal. */
  readonly bord: number
  /** Force du reflet sur la vitre, pendant que l'iPhone tourne. De face : 0, l'écran éteint est noir pur. */
  readonly vitre: number
}

export class Chassis {
  readonly objet = new Group()
  readonly #aluminium = creerAluminium()
  /** Le même métal, sans décalage : la face avant des boutons reste cachée derrière l'écran. */
  readonly metalDesBoutons = new MeshStandardMaterial({ color: ALUMINIUM.boutons, roughness: ALUMINIUM.rugosite, metalness: 1 })
  readonly #tranche = new Mesh(undefined, this.#aluminium)
  readonly #cache = new Mesh(undefined, creerLigne(CACHE.largeur, COULEURS.noir, 12))
  readonly #trait = new Mesh(undefined, creerLigne(TRAIT.largeur, COULEURS.trait, 16))
  readonly #vitre = new Mesh(undefined, new MeshPhysicalMaterial({
    color: COULEURS.noir, roughness: VITRE.rugosite, blending: AdditiveBlending, depthWrite: false,
  }))
  #rayon = -1
  #retrait = -1

  constructor() {
    this.#tranche.renderOrder = ORDRE_CHASSIS.metal
    this.#cache.renderOrder = ORDRE_CHASSIS.cache
    this.#trait.renderOrder = ORDRE_CHASSIS.trait
    this.#vitre.renderOrder = ORDRE_CHASSIS.vitre
    decaler(this.#vitre.material, 20)
    for (const ligne of [this.#cache, this.#trait]) {
      ligne.position.z = JEU
      ligne.frustumCulled = false
      ligne.onBeforeRender = (rendu) => { ligne.material.mesurer(rendu) }
    }
    this.#vitre.position.z = JEU
    this.objet.add(this.#tranche, this.#cache, this.#trait, this.#vitre)
    this.poser({ rayon: 0, metal: 0, bord: 0, vitre: 0 })
  }

  poser({ rayon, metal, bord, vitre }: EtatChassis): void {
    const change = Math.abs(rayon - this.#rayon) > ECART_MINIMAL
    this.#rayon = change ? rayon : this.#rayon
    if (change) this.#refaire(rayon)
    this.#glisser(bord, change)
    this.#tranche.visible = metal > 0
    this.#aluminium.color.set(COULEURS.tranche).lerp(new Color(ALUMINIUM.couleur), metal)
    this.#aluminium.metalness = metal
    this.#cache.visible = bord > 0
    this.#trait.visible = bord > 0 && bord < 1
    this.#trait.material.opacity = Math.min(1, (1 - bord) / (1 - TRAIT.seFond))
    this.#vitre.visible = vitre > 0
    this.#vitre.material.opacity = vitre * VITRE.force
  }

  #refaire(rayon: number): void {
    const { largeur, hauteur } = PORTE
    remplacer(this.#tranche, creerTranche(rayon))
    remplacer(this.#cache, creerTrait(largeur, hauteur, { retrait: CACHE.retrait, epaisseur: CACHE.largeur }, rayon, SEGMENTS_COINS))
    remplacer(this.#vitre, new ShapeGeometry(tracerCadre(new Shape(), largeur, hauteur, LEVRE.devant, rayon), SEGMENTS_COINS))
  }

  #glisser(bord: number, change: boolean): void {
    const retrait = TRAIT.retrait + (TRAIT.arrivee - TRAIT.retrait) * bord
    if (!change && Math.abs(retrait - this.#retrait) < ECART_MINIMAL) return
    this.#retrait = retrait
    remplacer(this.#trait, creerTrait(PORTE.largeur, PORTE.hauteur, { retrait, epaisseur: TRAIT.largeur }, this.#rayon, SEGMENTS_COINS))
  }
}

function remplacer(piece: Mesh<BufferGeometry, Material>, geometrie: BufferGeometry): void {
  piece.geometry.dispose()
  piece.geometry = geometrie
}
