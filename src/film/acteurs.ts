import type { Bazar } from './bazar/surfaces'
import type { Iphone } from './iphone'
import type { Loupe } from './loupe'
import type { Porte } from './porte'
import type { Reponse } from './reponse/reponse'
import type { Sol } from './sol'
import type { TexteEcran } from './texte'

/** Les objets partagés par toutes les scènes ; la scène en cours les pose entièrement à chaque image. */
export interface Acteurs {
  readonly loupe: Loupe
  readonly porte: Porte
  readonly sol: Sol
  readonly question: TexteEcran
  /** Les pages, pubs, fenêtres et images de « Chercher. » et « Trier. ». */
  readonly bazar: Bazar
  /** L'écran de Triva sur toute la hauteur de la porte. */
  readonly reponse: Reponse
  /** Ce que la porte gagne pour devenir un iPhone. */
  readonly iphone: Iphone
}
