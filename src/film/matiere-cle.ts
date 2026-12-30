import { Matrix4, MeshPhysicalMaterial, Vector2, type WebGLProgramParametersWithUniforms } from 'three'

/* Formes de la clé en millimètres, reprises de modeles/cle.sculta : le shader sait où sont les autres pièces. */
const FORMES = /* glsl */ `
const float ANNEAU = 47.0;
const float TUBE = 7.0;
const vec2 AXE = vec2(0.7071068, -0.7071068);
const vec2 POUSSE = vec2(0.7071068, 0.7071068);
const float CONGE = 1.1; // rayon de l'arrondi entre deux pièces
uniform vec2 dents; // longueur de chaque dent, de 0 à 1

// xyz : direction qui sort de la forme ; w : distance à sa surface.
vec4 mesurerAnneau(vec3 p) {
  vec3 centre = vec3(normalize(p.xy + 1e-5) * ANNEAU, 0.0);
  vec3 v = p - centre;
  float d = length(v);
  return vec4(v / max(d, 1e-4), d - TUBE);
}
vec4 mesurerBarre(vec3 p, vec2 pied, vec2 axe, float longueur, float finPied, float finBout) {
  vec3 q = p - vec3(pied, 0.0);
  float t = clamp(dot(q.xy, axe), 0.0, longueur);
  vec3 v = q - vec3(axe * t, 0.0);
  float d = length(v);
  return vec4(v / max(d, 1e-4), d - mix(finPied, finBout, clamp(t / 14.0, 0.0, 1.0)));
}`

const PREPARER = /* glsl */ `
vec4 pieces[4];
pieces[0] = mesurerAnneau(vCle);
pieces[1] = mesurerBarre(vCle, vec2(32.1, -34.1), AXE, 49.0, 6.8, 8.0);
pieces[1].w += 10.0 * (1.0 - smoothstep(0.0, 3.0, dot(vCle.xy - vec2(32.1, -34.1), AXE))); // le pied du manche est caché dans l'anneau
pieces[2] = mesurerBarre(vCle, vec2(56.1, -58.1), POUSSE, 21.0 * dents.x, 7.0, 7.0);
pieces[3] = mesurerBarre(vCle, vec2(67.4, -69.4), POUSSE, 15.0 * dents.y, 7.0, 7.0);
if (dents.x < 0.3) pieces[2].w = 100.0;
if (dents.y < 0.3) pieces[3].w = 100.0;
vec3 sortie = vec3(0.0);
float creux = 1.0;
for (int i = 0; i < 4; i++) {
  float d = max(pieces[i].w, 0.0);
  sortie += pieces[i].xyz * exp(-d / CONGE);
}
// Chaque voisine retient un peu de lumière, seulement là où on la regarde de face.
vec3 dehors = normalize(sortie);
for (int i = 0; i < 4; i++) {
  float d = max(pieces[i].w, 0.0);
  float vis = clamp(0.5 - 0.5 * dot(pieces[i].xyz, dehors), 0.0, 1.0);
  creux *= 1.0 - OMBRE * vis * exp(-d / 5.0) - 0.16 * (1.0 - smoothstep(0.0, 1.6, d)) * step(0.05, d);
}
normal = normalize(vCleVersVue * dehors);`

const OMBRE = 0.75

export interface ReglagesCle {
  /** Passe d'une pièce à la clé entière : seules les dents, qui poussent, en ont besoin. */
  readonly versCle: { value: Matrix4 }
  readonly dents: { value: Vector2 }
}

/** Bleu satiné sous un vernis fin. Les jonctions entre pièces sont adoucies et ombrées par le calcul, quelle que soit la longueur des dents. */
export function creerBleu(reglages: ReglagesCle): MeshPhysicalMaterial {
  const matiere = new MeshPhysicalMaterial({
    roughness: 0.46, specularIntensity: 0.45, clearcoat: 0.38, clearcoatRoughness: 0.17,
    // Dessinée après le verre : il ne capte plus l'anneau qui l'entoure, donc plus de frange sur son bord.
    transparent: true,
  })
  matiere.onBeforeCompile = (programme: WebGLProgramParametersWithUniforms) => {
    Object.assign(programme.uniforms, reglages)
    programme.vertexShader = programme.vertexShader
      .replace('#include <common>', `#include <common>
uniform mat4 versCle;
varying vec3 vCle;
varying mat3 vCleVersVue;`)
      .replace('#include <project_vertex>', `#include <project_vertex>
vCle = (versCle * vec4(position, 1.0)).xyz * 1000.0; // le modèle est en mètres
vCleVersVue = mat3(modelViewMatrix) * inverse(mat3(versCle));`)
    programme.fragmentShader = programme.fragmentShader
      .replace('#include <common>', `#include <common>
#define OMBRE ${OMBRE.toFixed(2)}
varying vec3 vCle;
varying mat3 vCleVersVue;
${FORMES}`)
      .replace('#include <normal_fragment_maps>', PREPARER)
      .replace('#include <clearcoat_normal_fragment_begin>', 'vec3 clearcoatNormal = normal;')
      .replace('#include <aomap_fragment>', `reflectedLight.indirectDiffuse *= creux;
reflectedLight.indirectSpecular *= creux;
clearcoatSpecularIndirect *= creux;`)
  }
  return matiere
}
