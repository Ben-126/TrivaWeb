import { MeshBasicMaterial, MeshPhysicalMaterial, MeshStandardMaterial, Vector4, type Material, type Plane, type WebGLRenderer } from 'three'
import { COULEURS } from './constantes'

/** Noir satiné : presque aucun reflet, juste de quoi sentir une surface. Les textes blancs posés dessus restent lisibles. */
export const SATIN = { rugosite: 0.42, reflet: 0.045 } as const
const PENOMBRE = 'mix(0.28, 1.0, smoothstep(-95.0, 6.0, vProfondeur.x))' // la lumière du dehors faiblit en entrant (millimètres)
const FOND_DU_TROU = 'smoothstep(-2.6, 0.1, vProfondeur.y)'

export function creerSatin(plans: Plane[]): MeshPhysicalMaterial {
  return new MeshPhysicalMaterial({ color: COULEURS.noir, roughness: SATIN.rugosite, specularIntensity: SATIN.reflet, dithering: true, clippingPlanes: plans })
}

/** Éclaire moins ce qui est loin derrière la façade, pour que l'intérieur reste noir. */
export function faiblirDedans(matiere: Material): void {
  selonProfondeur(matiere, PENOMBRE)
}

/** Métal satiné de l'entrée de serrure ; le trou se perd dans le noir. */
export function creerMetal(plans: Plane[]): MeshStandardMaterial {
  const metal = new MeshStandardMaterial({ color: '#d1d1d6', metalness: 1, roughness: 0.34, clippingPlanes: plans })
  selonProfondeur(metal, `${PENOMBRE} * ${FOND_DU_TROU}`)
  return metal
}

/** vProfondeur : z dans le monde, puis z dans la pièce (en mètres dans le modèle), en millimètres. */
function selonProfondeur(matiere: Material, lumiere: string): void {
  matiere.onBeforeCompile = (programme) => {
    programme.vertexShader = programme.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vProfondeur;')
      .replace('#include <project_vertex>', `#include <project_vertex>\nvProfondeur = vec2((modelMatrix * vec4(position, 1.0)).z, position.z * 1000.0);`)
    programme.fragmentShader = programme.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vProfondeur;')
      .replace('#include <opaque_fragment>', `outgoingLight *= ${lumiere};\n#include <opaque_fragment>`)
  }
  matiere.customProgramCacheKey = () => lumiere
}

/** Le trait de lumière. Vu de loin, il garde un pixel de large et pâlit d'autant : une ligne fine et régulière, jamais des pointillés. */
export class MatiereTrait extends MeshBasicMaterial {
  readonly #vue = { value: new Vector4() }

  constructor(largeur: number, plans: Plane[]) {
    super({ color: COULEURS.trait, clippingPlanes: plans })
    this.onBeforeCompile = (programme) => {
      programme.uniforms.vue = this.#vue
      programme.vertexShader = programme.vertexShader
        .replace('#include <common>', '#include <common>\nattribute vec2 vers;\nuniform vec4 vue;\nvarying float vPlein;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>
float pixel = 2.0 * (projectionMatrix * modelViewMatrix * vec4(position, 1.0)).w / (projectionMatrix[1][1] * vue.w);
float large = max(${largeur.toFixed(3)}, pixel * 1.15);
transformed.xy += vers * large;
vPlein = ${largeur.toFixed(3)} / large;`)
      programme.fragmentShader = programme.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying float vPlein;')
        .replace('#include <opaque_fragment>', 'outgoingLight *= vPlein;\n#include <opaque_fragment>')
    }
  }

  /** À appeler juste avant de dessiner : la taille d'un pixel dépend de l'image. */
  mesurer(rendu: WebGLRenderer): void {
    rendu.getCurrentViewport(this.#vue.value)
  }
}
