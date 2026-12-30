import type { Loupe } from './loupe'
import type { Porte } from './porte'
import type { Sol } from './sol'
import type { TexteEcran } from './texte'

/** Les objets partagés par toutes les scènes ; la scène en cours les pose entièrement à chaque image. */
export interface Acteurs {
  readonly loupe: Loupe
  readonly porte: Porte
  readonly sol: Sol
  readonly question: TexteEcran
}
