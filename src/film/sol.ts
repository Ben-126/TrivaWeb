import { Color, Mesh, PlaneGeometry, ShaderMaterial } from 'three'
import { COULEURS, ORDRE, PORTE } from './constantes'

const ETENDUE = 10000

const SOMMETS = /* glsl */ `
varying vec2 vSol;
void main() {
  vSol = vec2(position.x, -position.y); // x et z du monde, en millimètres
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`

const PIXELS = /* glsl */ `
uniform vec3 fond;
uniform vec3 sol;
uniform float presence;
uniform float ombre;
uniform vec4 pied; // centre et demi-tailles de la porte au sol
varying vec2 vSol;

float distanceAuPied(vec2 point) {
  vec2 ecart = abs(point - pied.xy) - pied.zw;
  return length(max(ecart, 0.0));
}

void main() {
  // Comme un fond de studio : le sol remonte doucement vers le blanc, sans ligne d'horizon.
  float loin = log(max(length(vSol), 1.0));
  float plat = 1.0 - smoothstep(log(220.0), log(2600.0), loin);
  vec3 couleur = mix(fond, sol, presence * plat);
  // Contact serré au pied de la porte, puis ombre large et légère, un peu à droite : la lumière vient de la gauche.
  float contact = 0.5 * exp(-distanceAuPied(vSol) / 2.4);
  float large = 0.2 * exp(-distanceAuPied(vSol - vec2(6.0, 0.0)) / 17.0);
  couleur *= 1.0 - presence * ombre * (contact + large);
  gl_FragColor = vec4(couleur, 1.0);
  #include <colorspace_fragment>
  // Un grain d'un demi-niveau efface les marches entre deux gris voisins ; le blanc pur reste pur.
  float grain = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
  gl_FragColor.rgb += grain / 255.0 * step(gl_FragColor.r, 0.996);
}`

/** Sol gris très clair qui se fond dans le blanc, avec l'ombre de la porte pour qu'elle ait l'air posée. */
export class Sol {
  readonly objet = new Mesh(new PlaneGeometry(ETENDUE, ETENDUE), new ShaderMaterial({
    vertexShader: SOMMETS, fragmentShader: PIXELS, depthTest: false, depthWrite: false,
    uniforms: {
      fond: { value: new Color(COULEURS.fond) }, sol: { value: new Color(COULEURS.sol) },
      presence: { value: 0 }, ombre: { value: 0 },
      pied: { value: [0, -PORTE.epaisseur / 2, PORTE.largeur / 2, PORTE.epaisseur / 2] },
    },
  }))

  constructor() {
    this.objet.renderOrder = ORDRE.sol
    this.objet.rotation.x = -Math.PI / 2
  }

  /** presence : 0 tout blanc, 1 sol gris. ombre : force de l'ombre, de 0 à 1. */
  regler(presence: number, ombre: number): void {
    this.objet.visible = presence > 0
    this.objet.material.uniforms.presence.value = presence
    this.objet.material.uniforms.ombre.value = ombre
  }
}
