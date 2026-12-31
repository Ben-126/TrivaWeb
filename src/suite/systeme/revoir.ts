import './revoir.css'
import { creer } from '../dom'
import { creerMot, presser } from '../mots'
import { MOMENTS, parMoment, type Moment } from './progression'
import { PARTOUT } from './textes'

/** Une fois la partie finie : six mots, et chacun rejoue son moment. */
export class Revoir {
  readonly element: HTMLElement
  /** La phrase du moment choisi, pour les lecteurs d'écran. */
  readonly annonce = creer('p', { classe: 'pour-lecteurs', attributs: { 'aria-live': 'polite' } })
  readonly #mots: Readonly<Record<Moment, HTMLButtonElement>>

  constructor(choisi: Moment, jouer: (moment: Moment) => void) {
    this.#mots = parMoment((moment) => creerMot(PARTOUT.moments[moment].mot, 'y-mot', () => {
      this.#presser(moment)
      this.annonce.textContent = PARTOUT.moments[moment].phrase
      jouer(moment)
    }))
    this.element = creer('div', { classe: 'y-mots' }, ...MOMENTS.map((moment) => this.#mots[moment]))
    this.#presser(choisi)
  }

  #presser(choisi: Moment): void {
    for (const moment of MOMENTS) presser(this.#mots[moment], moment === choisi)
  }
}
