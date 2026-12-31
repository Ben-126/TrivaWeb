/** Les six moments se jouent tout seuls : du temps vers des « écrans » (progression.ts). En calculs purs, sans navigateur. */
import { borner } from '../trajet'
import { debutDe, FINI, finDe, MOMENTS, momentA, type Moment } from './progression'

/** Le temps d'un moment : assez calme pour tout lire, réglé à l'œil. */
export const SECONDES: Readonly<Record<Moment, number>> = { ile: 6, siri: 4.7, widget: 5.1, spotlight: 3.4, handoff: 6.8, mac: 5.1 }

/** Ce qu'il faut défiler dans chaque moment avant d'arriver au suivant, en hauteurs d'écran. */
export const PAS_DE_PISTE: Readonly<Record<Moment, number>> = { ile: 1.2, siri: 1, widget: 1, spotlight: 0.8, handoff: 1.2, mac: 0.8 }
export const PISTE = MOMENTS.reduce((somme, moment) => somme + PAS_DE_PISTE[moment], 0)

/** Où commence un moment dans la piste, en hauteurs d'écran défilées. */
export const entreeDe = (moment: Moment): number =>
  MOMENTS.slice(0, MOMENTS.indexOf(moment)).reduce((somme, avant) => somme + PAS_DE_PISTE[avant], 0)

const PRESQUE = 1e-6 // écrans : les arrondis du défilement ne retardent pas un moment
export const momentDefile = (defile: number): Moment => MOMENTS.findLast((moment) => defile >= entreeDe(moment) - PRESQUE) ?? 'ile'

export const RACCORD = 0.4 // secondes, au plus, pour achever un moment avant de passer au suivant
export const DISPARAIT = 0.12 // secondes
const APPARAIT = 0.25 // secondes

const vitesseDe = (moment: Moment): number => (finDe(moment) - debutDe(moment)) / SECONDES[moment]
const rang = (moment: Moment | undefined): number => (moment ? MOMENTS.indexOf(moment) : -1)

interface Trajet {
  readonly jusqua: number
  /** Écrans par seconde. */
  readonly vitesse: number
}

/** Un moment à la fois, une fois, puis l'arrêt sur sa dernière image. Le temps vient de l'extérieur. */
export class Lecteur {
  #ecrans = 0
  #choisi: Moment | undefined
  #trajets: readonly Trajet[] = []
  /** L'image où reprendre, quand la scène aura disparu : on saute sans rien montrer au passage. */
  #saut: number | undefined
  #opacite = 1
  /** Déjà en route vers la dernière image : le redemander ne change rien. */
  #acheve = false

  get ecrans(): number { return this.#ecrans }
  get opacite(): number { return this.#opacite }
  get choisi(): Moment | undefined { return this.#choisi }
  get enCours(): boolean { return this.#saut !== undefined || this.#trajets.length > 0 || this.#opacite < 1 }
  /** Le dernier moment a montré sa dernière image. */
  get fini(): boolean { return this.#choisi === 'mac' && !this.enCours && this.#ecrans >= FINI }

  /** La descente choisit un moment : le suivant s'enchaîne, un plus lointain se montre directement. Jamais en arrière. */
  suivre(moment: Moment): void {
    if (rang(moment) <= rang(this.#choisi)) return
    const premier = this.#choisi === undefined
    this.#choisi = moment
    const trajet = { jusqua: finDe(moment), vitesse: vitesseDe(moment) }
    const debut = debutDe(moment)
    if (premier && moment === 'ile') this.#trajets = [trajet]
    else if (this.#saut === undefined && rang(moment) - rang(momentA(this.#ecrans)) === 1) this.#trajets = [this.#presser(debut), trajet]
    else this.#couper(debut, [trajet])
  }

  /** Un mot touché : son moment, depuis le début. */
  jouer(moment: Moment): void {
    this.#acheve = false
    this.#choisi = moment
    this.#couper(debutDe(moment), [{ jusqua: finDe(moment), vitesse: vitesseDe(moment) }])
  }

  /** La partie est dépassée, mais encore à l'écran : elle rejoint vite sa dernière image. */
  achever(): void {
    if (this.fini || this.#acheve) return
    this.#acheve = true
    this.#choisi = 'mac'
    if (this.#saut === undefined && momentA(this.#ecrans) === 'mac') this.#trajets = [this.#presser(FINI)]
    else this.#couper(FINI, [])
  }

  /** La partie est dépassée et hors de l'écran : sa dernière image, tout de suite. */
  finir(): void {
    this.#choisi = 'mac'
    this.#ecrans = FINI
    this.#trajets = []
    this.#saut = undefined
    this.#opacite = 1
  }

  avancer(secondes: number): void {
    const reste = this.#disparaitre(secondes)
    if (this.#saut !== undefined) return
    this.#opacite = borner(this.#opacite + reste / APPARAIT)
    this.#parcourir(reste)
  }

  #couper(saut: number, trajets: readonly Trajet[]): void {
    this.#saut = saut
    this.#trajets = trajets
  }

  /** Au rythme du moment en cours, ou plus vite s'il en reste trop. */
  #presser(jusqua: number): Trajet {
    return { jusqua, vitesse: Math.max(vitesseDe(momentA(this.#ecrans)), (jusqua - this.#ecrans) / RACCORD) }
  }

  /** Renvoie le temps qui reste une fois l'ancienne image effacée. */
  #disparaitre(secondes: number): number {
    if (this.#saut === undefined) return secondes
    const besoin = this.#opacite * DISPARAIT
    if (secondes < besoin) {
      this.#opacite -= secondes / DISPARAIT
      return 0
    }
    this.#opacite = 0
    this.#ecrans = this.#saut
    this.#saut = undefined
    return secondes - besoin
  }

  #parcourir(secondes: number): void {
    let reste = secondes
    while (reste > 0 && this.#trajets.length > 0) {
      const [{ jusqua, vitesse }, ...suite] = this.#trajets
      const besoin = Math.max(0, jusqua - this.#ecrans) / vitesse
      if (besoin > reste) {
        this.#ecrans += reste * vitesse
        return
      }
      this.#ecrans = jusqua
      this.#trajets = suite
      reste -= besoin
    }
  }
}
