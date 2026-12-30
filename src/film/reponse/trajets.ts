import { MathUtils } from 'three'
import type { PlaceJeton } from './composition'

/* Comment les mots passent d'une mise en page à la suivante. */

/**
 * Quand peu de mots changent de ligne, le texte se remet en page comme dans une fenêtre qu'on resserre : les lignes glissent ;
 * un mot qui change de ligne sort au bout de l'ancienne pendant qu'il entre au début de la nouvelle. Jamais de trou.
 */
const COULE = { sort: { debut: 0.08, fin: 0.5 }, entre: { debut: 0.32, fin: 0.8 } } as const
/** Quand tout change, le nouveau texte s'écrit en haut pendant que la fin de l'ancien s'efface en bas : jamais d'image vide. */
const SAUTE = { part: { vague: 0.25, dure: 0.08 }, revient: { debut: 0.21, vague: 0.57, dure: 0.2 } } as const
const PART_QUI_GLISSE = 0.5 // si trop de mots changent de ligne, tous sautent

export interface Trajet {
  readonly depart: readonly PlaceJeton[]
  readonly arrivee: readonly PlaceJeton[]
  readonly glisse: readonly boolean[]
  /** Où finirait chaque mot si son ancienne ligne continuait, et d'où il viendrait si la nouvelle existait déjà. */
  readonly suite: readonly PlaceJeton[]
  readonly origine: readonly PlaceJeton[]
  readonly saute: boolean
}

interface Vu { readonly place: PlaceJeton; readonly opacite: number }
export interface Etape extends Vu {
  /** Le même mot, qui finit de partir avec son ancienne ligne. */
  readonly fantome: Vu | null
}

export const SANS_TRAJET: Trajet = { depart: [], arrivee: [], glisse: [], suite: [], origine: [], saute: true }

export function lisser(part: number): number {
  return MathUtils.smootherstep(part, 0, 1)
}

/** Le mot qui guide le mot i : sur la même ligne si possible, le plus proche sinon. */
function trouverGuide(places: readonly PlaceJeton[], glisse: readonly boolean[], i: number): number {
  const ecart = (j: number): number => Math.abs(places[j].ligne - places[i].ligne) * places.length + Math.abs(j - i)
  return places.reduce((meilleur, _, j) => (glisse[j] && (meilleur < 0 || ecart(j) < ecart(meilleur)) ? j : meilleur), -1)
}

/** Déplace chaque mot comme son guide, à la même échelle. */
function prolonger(de: readonly PlaceJeton[], vers: readonly PlaceJeton[], glisse: readonly boolean[]): PlaceJeton[] {
  return de.map((place, i) => {
    if (glisse[i]) return vers[i]
    const guide = trouverGuide(de, glisse, i)
    const agrandit = vers[guide].taille / de[guide].taille
    return {
      ligne: place.ligne, taille: place.taille * agrandit,
      x: vers[guide].x + (place.x - de[guide].x) * agrandit, y: vers[guide].y + (place.y - de[guide].y) * agrandit,
    }
  })
}

export function tracerTrajet(depart: readonly PlaceJeton[], arrivee: readonly PlaceJeton[]): Trajet {
  const glisse = depart.map(({ ligne }, i) => ligne === arrivee[i].ligne)
  const saute = glisse.filter(Boolean).length < Math.max(1, glisse.length * PART_QUI_GLISSE)
  if (saute) return { ...SANS_TRAJET, depart, arrivee, glisse }
  return { depart, arrivee, glisse, saute, suite: prolonger(depart, arrivee, glisse), origine: prolonger(arrivee, depart, glisse) }
}

export function suivre(trajet: Trajet, i: number, part: number): Etape {
  const { depart, arrivee, glisse, suite, origine } = trajet
  if (trajet.saute) return sauter(trajet, i, part)
  const avance = lisser(part)
  if (glisse[i]) return { place: melanger(depart[i], arrivee[i], avance), opacite: 1, fantome: null }
  const { sort, entre } = COULE
  if (part <= 0) return { place: depart[i], opacite: 1, fantome: null }
  const reste = 1 - MathUtils.smoothstep(part, sort.debut, sort.fin)
  return {
    place: melanger(origine[i], arrivee[i], avance), opacite: MathUtils.smoothstep(part, entre.debut, entre.fin),
    fantome: reste > 0 ? { place: melanger(depart[i], suite[i], avance), opacite: reste } : null,
  }
}

/** Le mot s'efface sur place et se réécrit à sa nouvelle place, à son tour. */
function sauter({ depart, arrivee }: Trajet, i: number, part: number): Etape {
  const rang = i / depart.length
  const parti = (part - rang * SAUTE.part.vague) / SAUTE.part.dure
  if (parti < 1) return { place: depart[i], opacite: 1 - Math.max(parti, 0), fantome: null }
  const { debut, vague, dure } = SAUTE.revient
  return { place: arrivee[i], opacite: MathUtils.clamp((part - debut - rang * vague) / dure, 0, 1), fantome: null }
}

function melanger(a: PlaceJeton, b: PlaceJeton, part: number): PlaceJeton {
  if (part <= 0) return a
  if (part >= 1) return b
  return { ligne: b.ligne, x: MathUtils.lerp(a.x, b.x, part), y: MathUtils.lerp(a.y, b.y, part), taille: a.taille * (b.taille / a.taille) ** part }
}
