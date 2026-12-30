import { BackSide, Mesh, PMREMGenerator, Scene, ShaderMaterial, SphereGeometry, type Texture, type WebGLRenderer } from 'three'

const RAYON = 10
const FLOU = 0.015 // radians : adoucit encore le bord des panneaux

const SOMMETS = /* glsl */ `
varying vec3 vVers;
void main() {
  vVers = position;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`

/** Un studio de prise de vue : pièce claire, grand panneau doux en haut à gauche, bande fine à droite, sol qui renvoie peu. */
const PIXELS = /* glsl */ `
varying vec3 vVers;

// Panneau carré tourné vers le centre. axe : sa direction ; demi : sa demi-taille ; bord : la douceur de son contour.
float panneau(vec3 vers, vec3 axe, vec2 demi, float bord) {
  vec3 z = normalize(axe);
  vec3 x = normalize(cross(vec3(0.0, 1.0, 0.0), z));
  float face = dot(vers, z);
  if (face <= 0.0) return 0.0;
  vec2 p = abs(vec2(dot(vers, x), dot(vers, cross(z, x))) / face) - demi;
  return (1.0 - smoothstep(-bord, bord, p.x)) * (1.0 - smoothstep(-bord, bord, p.y));
}

void main() {
  vec3 vers = normalize(vVers);
  float piece = mix(0.2, 0.62, smoothstep(-0.7, 0.5, vers.y));
  float lumiere = piece
    + 5.2 * panneau(vers, vec3(-0.6, 0.85, 0.7), vec2(0.62, 0.42), 0.12)
    + 2.4 * panneau(vers, vec3(1.0, 0.12, 0.1), vec2(0.16, 0.9), 0.08)
    + 0.55 * panneau(vers, vec3(0.1, 0.05, 1.0), vec2(0.9, 0.6), 0.5);
  gl_FragColor = vec4(vec3(lumiere), 1.0);
}`

/** La seule lumière du film, dehors comme dedans. Calculée au chargement : aucune image à télécharger. */
export function eclairerStudio(rendu: WebGLRenderer): Texture {
  const piece = new Mesh(new SphereGeometry(RAYON, 48, 32), new ShaderMaterial({ vertexShader: SOMMETS, fragmentShader: PIXELS, side: BackSide }))
  const scene = new Scene()
  scene.add(piece)
  const preparation = new PMREMGenerator(rendu)
  const { texture } = preparation.fromScene(scene, FLOU)
  preparation.dispose()
  piece.geometry.dispose()
  piece.material.dispose()
  return texture
}
