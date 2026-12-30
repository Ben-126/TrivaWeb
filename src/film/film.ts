import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import type { Acteurs } from './acteurs'
import { disposer } from './cadrages'
import { Loupe } from './loupe'
import { Moteur } from './moteur'
import { Porte } from './porte'
import { NIVEAU_ORDINATEUR, NIVEAU_TELEPHONE, ReglageQualite, type Qualite } from './qualite'
import { ScenePorte } from './scenes/porte'
import { SceneQuestions } from './scenes/questions'
import { Sol } from './sol'
import { TexteEcran } from './texte'
import type { Cadre, SceneFilm } from './types'

const LISSAGE = 0.6 // secondes pour rattraper le doigt ou la molette
const ECRANS_PAR_UNITE = 0.6
const ATTENTE_QUALITE = 1.5 // secondes : le chargement ne compte pas

export interface OptionsFilm {
  readonly toile: HTMLCanvasElement
  /** Élément vide dont la hauteur donne la longueur du défilement. */
  readonly piste: HTMLElement
  /** Bloque la qualité à ce niveau (mesures) ; sinon elle s'adapte seule. */
  readonly niveauFixe?: number
  /** Appelé après chaque image. */
  readonly surImage?: (dureeMs: number, tempsS: number) => void
  readonly surQualite?: (qualite: Qualite, niveau: number) => void
}

/** Le film : une timeline principale pilotée par le défilement, une scène en cours à la fois. */
export class Film {
  readonly moteur: Moteur
  readonly acteurs: Acteurs
  readonly scenes: readonly SceneFilm[]
  readonly #timeline: gsap.core.Timeline
  readonly #options: OptionsFilm
  readonly #reglage: ReglageQualite
  #enCours: SceneFilm | null = null
  #depuis = 0

  private constructor(options: OptionsFilm, moteur: Moteur, loupe: Loupe, porte: Porte) {
    this.#options = options
    this.moteur = moteur
    this.acteurs = { loupe, porte, sol: new Sol(), question: new TexteEcran() }
    moteur.scene.add(this.acteurs.sol.objet, this.acteurs.porte.objet, loupe.objet)
    moteur.ecran.add(this.acteurs.question.objet)
    this.scenes = [new SceneQuestions(moteur, this.acteurs), new ScenePorte(moteur, this.acteurs)]
    const telephone = matchMedia('(pointer: coarse)').matches
    this.#reglage = new ReglageQualite(options.niveauFixe ?? (telephone ? NIVEAU_TELEPHONE : NIVEAU_ORDINATEUR), options.niveauFixe !== undefined)
    this.#timeline = this.#monter()
    this.#appliquerQualite()
    this.#cadrer()
    for (const scene of this.scenes) scene.afficher(false)
    this.#recopierTextes()
    gsap.ticker.add(this.#image)
  }

  static async creer(options: OptionsFilm): Promise<Film> {
    gsap.registerPlugin(ScrollTrigger)
    const moteur = new Moteur(options.toile)
    const [loupe, porte] = await Promise.all([Loupe.charger(), Porte.charger()])
    return new Film(options, moteur, loupe, porte)
  }

  /** Avancement réellement affiché, de 0 à 1 (le défilement est lissé). */
  get progression(): number { return this.#timeline.progress() }
  get sceneEnCours(): string { return this.#enCours?.nom ?? '' }
  get niveau(): number { return this.#reglage.niveau }
  get qualite(): Qualite { return this.#reglage.qualite }

  /** Avancement qui correspond à un moment d'une scène (part de 0 à 1). */
  reperer(nom: string, part: number): number {
    let debut = 0
    for (const scene of this.scenes) {
      if (scene.nom === nom) return (debut + scene.duree * part) / this.#timeline.duration()
      debut += scene.duree
    }
    throw new Error(`Scène inconnue : ${nom}`)
  }

  /** Défile jusqu'à cet avancement. */
  aller(progression: number): void {
    scrollTo(0, progression * (document.documentElement.scrollHeight - innerHeight))
  }

  detruire(): void {
    gsap.ticker.remove(this.#image)
    this.#timeline.scrollTrigger?.kill()
    this.#timeline.kill()
    this.moteur.detruire()
  }

  #monter(): gsap.core.Timeline {
    const total = this.scenes.reduce((somme, { duree }) => somme + duree, 0)
    this.#options.piste.style.height = `${(total * ECRANS_PAR_UNITE + 1) * 100}lvh`
    const timeline = gsap.timeline({
      scrollTrigger: { trigger: this.#options.piste, start: 'top top', end: 'bottom bottom', scrub: LISSAGE },
    })
    let debut = 0
    for (const scene of this.scenes) {
      scene.animer(timeline, debut)
      debut += scene.duree
    }
    return timeline.set({}, {}, total) // la timeline dure exactement la somme des scènes
  }

  /** Les mots du film sont dessinés dans la 3D : on les recopie en HTML, invisibles, pour les lecteurs d'écran. */
  #recopierTextes(): void {
    const copie = document.createElement('div')
    copie.style.cssText = 'position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)'
    for (const texte of new Set(this.scenes.flatMap(({ textes }) => textes))) {
      const ligne = document.createElement('p')
      ligne.textContent = texte
      copie.append(ligne)
    }
    this.#options.piste.replaceChildren(copie)
  }

  #cadrer(): void {
    if (!this.moteur.redimensionner()) return
    const cadre: Cadre = this.moteur.cadre
    const { lignes, taille } = disposer(cadre).question
    this.acteurs.question.composer({ lignes, taille })
    for (const scene of this.scenes) scene.cadrer(cadre)
  }

  #sceneA(temps: number): SceneFilm {
    let fin = 0
    for (const scene of this.scenes) {
      fin += scene.duree
      if (temps < fin) return scene
    }
    return this.scenes[this.scenes.length - 1]
  }

  readonly #image = (temps: number, duree: number): void => {
    this.#cadrer()
    const scene = this.#sceneA(this.#timeline.time())
    if (scene !== this.#enCours) {
      this.#enCours?.afficher(false)
      scene.afficher(true)
      this.#enCours = scene
    }
    scene.actualiser(temps)
    this.acteurs.loupe.animer(temps)
    this.moteur.rendre()
    this.#depuis ||= temps
    if (temps - this.#depuis > ATTENTE_QUALITE && this.#reglage.mesurer(duree)) this.#appliquerQualite()
    this.#options.surImage?.(duree, temps)
  }

  #appliquerQualite(): void {
    const { qualite, niveau } = this.#reglage
    this.moteur.regler(qualite)
    this.acteurs.loupe.reglerVerre(qualite.verre > 0)
    this.#options.surQualite?.(qualite, niveau)
  }
}
