import { ShaderChunk, type IUniform, type MeshPhysicalMaterial } from 'three'

const RAYON = 0.041 // mètres : voir modeles/cle.sculta
/** Tranche du verre : son biseau, en part du rayon (début net, puis plus dense jusqu'à l'anneau) ; lumière qu'il retient ; teinte. */
const TRANCHE = { debut: 0.87, fin: 0.9, force: 0.13, teinte: 'vec3(0.62, 0.68, 0.76)' } as const

/** Three lit l'image derrière le verre avec un filtre doux, pensé pour le verre dépoli : les lettres y deviennent floues. */
const LECTURE_DOUCE = 'return textureBicubic( transmissionSamplerMap, fragCoord.xy, lod );'
/** Notre verre est poli : filtre de Catmull-Rom, aussi régulier mais net (9 lectures). */
const LECTURE_NETTE = `vec2 point = fragCoord * transmissionSamplerSize;
vec2 centre = floor(point - 0.5) + 0.5;
vec2 f = point - centre;
vec2 a = f * (-0.5 + f * (1.0 - 0.5 * f));
vec2 b = 1.0 + f * f * (-2.5 + 1.5 * f);
vec2 c = f * (0.5 + f * (2.0 - 1.5 * f));
vec2 d = f * f * (-0.5 + 0.5 * f);
vec2 lieux[3] = vec2[3](centre - 1.0, centre + c / (b + c), centre + 2.0);
vec2 poids[3] = vec2[3](a, b + c, d);
vec4 somme = vec4(0.0);
for (int x = 0; x < 3; x++) for (int y = 0; y < 3; y++)
  somme += textureLod(transmissionSamplerMap, vec2(lieux[x].x, lieux[y].y) / transmissionSamplerSize, 0.0) * poids[x].x * poids[y].y;
return clamp(somme, 0.0, 1.0);`

/** Pendant l'examen : agrandit droit autour du centre, un peu moins vers le bord, comme une vraie loupe de lecture. */
const LOUPE_DE_LECTURE = `float bord = dot(vDisque, vDisque);
vec2 droit = centre + (gl_FragCoord.xy / toile - centre) * mix(0.6, 0.78, bord * bord);
fragCoord = (mix(fragCoord, droit, grossit) - carre.xy) / carre.zw;
`
const REGLAGES_DE_LECTURE = `uniform vec4 carre;
uniform vec2 centre;
uniform vec2 toile;
uniform float grossit;
`
const SIGNATURE = 'vec4 getTransmissionSample( const in vec2 fragCoord,'

function lireNet(fragment: string, lecture: boolean): string {
  const morceau = ShaderChunk.transmission_pars_fragment
  if (!morceau.includes(LECTURE_DOUCE) || !morceau.includes(SIGNATURE)) throw new Error('Three a changé sa lecture du verre : revoir matiere-verre.ts')
  const net = lecture
    ? REGLAGES_DE_LECTURE + morceau.replace(SIGNATURE, 'vec4 getTransmissionSample( in vec2 fragCoord,').replace(LECTURE_DOUCE, LOUPE_DE_LECTURE + LECTURE_NETTE)
    : morceau.replace(LECTURE_DOUCE, LECTURE_NETTE)
  return fragment.replace('#include <transmission_pars_fragment>', net)
}

/** « entier » : déforme l'image entière. « lecture » : l'examen de près (verre-lecture.ts). « simple » : verre léger des appareils modestes. */
export type GenreDeVerre = 'entier' | 'lecture' | 'simple'

/**
 * Un vrai verre se devine à son bord : en s'inclinant, il laisse passer moins de lumière.
 * Même calcul pour les trois verres.
 */
export function graverTranche(verre: MeshPhysicalMaterial, genre: GenreDeVerre, reglages: Record<string, IUniform> = {}): void {
  verre.onBeforeCompile = (programme) => {
    Object.assign(programme.uniforms, reglages)
    programme.vertexShader = programme.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vDisque;')
      .replace('#include <project_vertex>', `#include <project_vertex>\nvDisque = position.xy / ${RAYON};`)
    programme.fragmentShader = programme.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vDisque;')
    const tranche = `float tranche = smoothstep(${TRANCHE.debut}, ${TRANCHE.fin}, length(vDisque)) * ${TRANCHE.force} + smoothstep(${TRANCHE.fin}, 1.0, length(vDisque)) * 0.4;`
    programme.fragmentShader = genre !== 'simple'
      ? lireNet(programme.fragmentShader, genre === 'lecture').replace('#include <transmission_fragment>', `#include <transmission_fragment>
${tranche}
totalDiffuse *= mix(vec3(1.0), ${TRANCHE.teinte}, tranche * 2.0);`)
      : programme.fragmentShader.replace('#include <opaque_fragment>', `${tranche}
outgoingLight = mix(outgoingLight, ${TRANCHE.teinte} * 0.7, tranche * 2.0);
diffuseColor.a = max(diffuseColor.a, tranche);
#include <opaque_fragment>`)
  }
  verre.customProgramCacheKey = () => `verre-${genre}`
}
