import { BufferAttribute, BufferGeometry, CircleGeometry, Group, Mesh, MeshBasicMaterial, Path, type Vector2 } from 'three'
import { COULEURS } from '../constantes'
import type { ZonesEcran } from '../surfaces/ecranTriva'
import { MM_PAR_POINT, pointDeLEcran } from '../vues-porte'

const LARGEUR = 2.2 * MM_PAR_POINT
const SEGMENTS = 480
const INDICES = 6
const SEGMENTS_ROND = 20
const RAYON = 5 // points
const SOUS_LA_LIGNE = 20.5 // points sous le haut de la ligne : comme un trait de stylo sous la phrase
const MILIEU_NUMERO = 9
const AVANT_NUMERO = 4
/** Un couloir par fil dans la marge gauche de la carte, entre son bord (20) et le texte (36). */
const COULOIRS = [24, 28, 32] as const

/** De la fin de la phrase à sa source : sous la phrase, puis dans la marge, jusqu'au numéro. */
function tracer(zones: ZonesEcran, i: number): Path {
  const [citation, source, couloir] = [zones.citations[i], zones.sources[i], COULOIRS[i]]
  const [haut, bas] = [citation.y + SOUS_LA_LIGNE, source.y + MILIEU_NUMERO]
  const depart = pointDeLEcran(citation.x + citation.l / 2, haut)
  const coin = pointDeLEcran(couloir, haut)
  const pied = pointDeLEcran(couloir, bas)
  const arrivee = pointDeLEcran(source.x - AVANT_NUMERO, bas)
  const r = Math.min(RAYON * MM_PAR_POINT, arrivee.x - pied.x)
  return new Path().moveTo(depart.x, depart.y).lineTo(coin.x + r, coin.y).quadraticCurveTo(coin.x, coin.y, coin.x, coin.y - r)
    .lineTo(pied.x, pied.y + r).quadraticCurveTo(pied.x, pied.y, pied.x + r, pied.y).lineTo(arrivee.x + 0.01, arrivee.y)
}

function creerRuban(points: readonly Vector2[]): BufferGeometry {
  const sommets = points.flatMap((point, i) => {
    const direction = points[Math.min(i + 1, points.length - 1)].clone().sub(points[Math.max(i - 1, 0)]).normalize()
    const [nx, ny] = [(-direction.y * LARGEUR) / 2, (direction.x * LARGEUR) / 2]
    return [point.x + nx, point.y + ny, 0, point.x - nx, point.y - ny, 0]
  })
  const geometrie = new BufferGeometry()
  geometrie.setAttribute('position', new BufferAttribute(new Float32Array(sommets), 3))
  geometrie.setIndex(points.slice(1).flatMap((_, i) => [0, 1, 2, 2, 1, 3].map((coin) => i * 2 + coin)))
  return geometrie
}

/** Les trois fils bleus. Chacun se tend de la phrase à sa source, puis revient dans la phrase. */
export class FilsReponse {
  readonly objet = new Group()
  readonly matiere = new MeshBasicMaterial({ color: COULEURS.bleuSombre, depthWrite: false })
  readonly #fils: readonly Mesh[]
  readonly #points: readonly (readonly Vector2[])[]

  constructor(zones: ZonesEcran) {
    this.#points = COULOIRS.map((_, i) => tracer(zones, i).getSpacedPoints(SEGMENTS))
    const rond = new CircleGeometry(LARGEUR / 2, SEGMENTS_ROND)
    this.#fils = this.#points.map((points) => {
      const [naissance, pointe] = [new Mesh(rond, this.matiere), new Mesh(rond, this.matiere)] // les deux bouts du fil sont ronds
      naissance.position.set(points[0].x, points[0].y, 0)
      return new Mesh(creerRuban(points), this.matiere).add(naissance, pointe)
    })
    this.objet.add(...this.#fils)
  }

  /** Longueur visible de chaque fil, de 0 (rien) à 1 (tendu jusqu'à la source). */
  poser(longueurs: readonly number[]): void {
    this.#fils.forEach((fil, i) => {
      const segments = Math.round(longueurs[i] * SEGMENTS)
      fil.visible = segments > 0
      fil.geometry.setDrawRange(0, segments * INDICES)
      const { x, y } = this.#points[i][segments]
      fil.children[1].position.set(x, y, 0)
    })
  }
}
