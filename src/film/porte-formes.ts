import { BufferGeometry, Float32BufferAttribute, Vector2, type Path } from 'three'

/** Rectangle posé sur y = 0, centré en x, rétréci de « retrait » sur chaque bord ; rayon 0 : coins carrés. */
export function tracerCadre<T extends Path>(chemin: T, largeur: number, hauteur: number, retrait: number, rayon: number): T {
  const x = largeur / 2 - retrait
  const bas = retrait
  const haut = hauteur - retrait
  const r = Math.max(rayon - retrait, 0)
  if (r === 0) {
    chemin.moveTo(-x, bas).lineTo(x, bas).lineTo(x, haut).lineTo(-x, haut).closePath()
    return chemin
  }
  chemin.moveTo(-x + r, bas).lineTo(x - r, bas)
  chemin.absarc(x - r, bas + r, r, -Math.PI / 2, 0, false)
  chemin.lineTo(x, haut - r)
  chemin.absarc(x - r, haut - r, r, 0, Math.PI / 2, false)
  chemin.lineTo(-x + r, haut)
  chemin.absarc(-x + r, haut - r, r, Math.PI / 2, Math.PI, false)
  chemin.lineTo(-x, bas + r)
  chemin.absarc(-x + r, bas + r, r, Math.PI, Math.PI * 1.5, false)
  return chemin
}

/** Le même contour, en points : toujours le même nombre, même quand les coins sont carrés. */
function pointer(largeur: number, hauteur: number, retrait: number, rayon: number, segments: number): Vector2[] {
  const r = Math.max(rayon - retrait, 0)
  const x = largeur / 2 - retrait - r
  const coins = [[x, retrait + r], [x, hauteur - retrait - r], [-x, hauteur - retrait - r], [-x, retrait + r]] as const
  return coins.flatMap(([cx, cy], coin) => Array.from({ length: segments + 1 }, (_, i) => {
    const angle = (coin - 1 + i / segments) * (Math.PI / 2)
    return new Vector2(cx + r * Math.cos(angle), cy + r * Math.sin(angle))
  }))
}

export interface Bande { readonly retrait: number; readonly epaisseur: number }

/** Bande fine qui suit le contour. Son bord intérieur n'est qu'une direction (« vers ») : la matière choisit sa largeur (voir MatiereTrait). */
export function creerTrait(largeur: number, hauteur: number, { retrait, epaisseur }: Bande, rayon: number, segments: number): BufferGeometry {
  const dehors = pointer(largeur, hauteur, retrait, rayon, segments)
  const dedans = pointer(largeur, hauteur, retrait + epaisseur, rayon, segments)
  const total = dehors.length
  const places = dehors.flatMap(({ x, y }) => [x, y, 0, x, y, 0])
  const vers = dedans.flatMap((point, i) => [0, 0, (point.x - dehors[i].x) / epaisseur, (point.y - dehors[i].y) / epaisseur])
  const faces = dehors.flatMap((_, i) => {
    const [a, b, c, d] = [2 * i, 2 * i + 1, 2 * ((i + 1) % total), 2 * ((i + 1) % total) + 1]
    return [a, c, b, b, c, d]
  })
  const geometrie = new BufferGeometry()
  geometrie.setAttribute('position', new Float32BufferAttribute(places, 3))
  geometrie.setAttribute('vers', new Float32BufferAttribute(vers, 2))
  geometrie.setIndex(faces)
  return geometrie
}
