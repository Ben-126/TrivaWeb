/*
 * Les mots d'une phrase passent des lignes de la page à celles de leur place finale, sans jamais se toucher.
 * Une vague avance dans le sens où la place se libère. Pour chaque mot : s'effacer s'il change de ligne, puis
 * glisser s'il y reste, puis se réécrire. Un mot n'occupe donc sa nouvelle place qu'une fois celle-ci vide.
 */

/** x : centre du mot depuis le bord gauche du bloc. */
export interface PlaceDeMot { readonly x: number; readonly ligne: number }
export interface MotEnRoute extends PlaceDeMot { readonly opacite: number }

const FONDU = 0.08
const GLISSE = 0.2
const VAGUE = 1 - GLISSE - 2 * FONDU

/** Des lignes plus longues : les places se libèrent vers la fin de la phrase. Plus courtes : vers le début. */
function versLaFin(depart: readonly PlaceDeMot[], arrivee: readonly PlaceDeMot[]): boolean {
  return depart.every(({ ligne }, i) => arrivee[i].ligne <= ligne)
}

/** part : 0 rangés comme sur la page, 1 rangés comme à l'arrivée. */
export function remettreEnLignes(depart: readonly PlaceDeMot[], arrivee: readonly PlaceDeMot[], part: number): MotEnRoute[] {
  const dernier = Math.max(depart.length - 1, 1)
  const sens = versLaFin(depart, arrivee)
  return depart.map((a, i) => {
    const b = arrivee[i]
    const debut = ((sens ? i : dernier - i) / dernier) * VAGUE
    if (a.ligne === b.ligne) {
      const p = lisser((part - debut - FONDU) / GLISSE)
      return { x: a.x + (b.x - a.x) * p, ligne: a.ligne, opacite: 1 }
    }
    const efface = lisser((part - debut) / FONDU)
    if (efface < 1) return { ...a, opacite: 1 - efface }
    return { ...b, opacite: lisser((part - debut - FONDU - GLISSE) / FONDU) }
  })
}

function lisser(part: number): number {
  const p = Math.min(Math.max(part, 0), 1)
  return p * p * (3 - 2 * p)
}
