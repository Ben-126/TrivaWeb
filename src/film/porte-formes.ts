import type { Path } from 'three'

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
