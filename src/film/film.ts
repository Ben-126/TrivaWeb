import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import type { Acteurs } from './acteurs'
import { PREMIER_RANG } from './bazar/foule'
import { PAGES_TRIEES } from './bazar/partition'
import { Bazar, ECHELLES_ORDINATEUR, ECHELLES_TELEPHONE } from './bazar/surfaces'
import { disposer } from './cadrages'
import { EcransDeFin } from './ecrans-fin'
import { Iphone, placeIphone } from './iphone'
import { Loupe } from './loupe'
import { Moteur } from './moteur'
import { Porte } from './porte'
import { NIVEAU_ORDINATEUR, NIVEAU_TELEPHONE, ReglageQualite, type Qualite } from './qualite'
import { Reponse } from './reponse/reponse'
import { SceneApp } from './scenes/app'
import { SceneChercher } from './scenes/chercher'
import { SceneCle } from './scenes/cle'
import { SceneFermer } from './scenes/fermer'
import { SceneIphone } from './scenes/iphone'
import { ScenePorte } from './scenes/porte'
import { SceneQuestions } from './scenes/questions'
import { SceneRepondre } from './scenes/repondre'
import { SceneTrier } from './scenes/trier'
import { SceneTriva } from './scenes/triva'
import { Sol } from './sol'
import { TexteEcran } from './texte'
import type { Cadre, SceneFilm } from './types'
import { ECRANS_PAR_UNITE, Verrou } from './verrou/verrou'

const LISSAGE = 0.6 // secondes pour rattraper le doigt ou la molette
const JEU_DU_VERROU = 0.05 // unités : aller à la dernière image de l'iPhone verrouillé ne l'ouvre pas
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

const estUnTelephone = (): boolean => matchMedia('(pointer: coarse)').matches

/** Le film : une timeline principale pilotée par le défilement, une scène en cours à la fois. */
export class Film {
  readonly moteur: Moteur
  readonly acteurs: Acteurs
  readonly scenes: readonly SceneFilm[]
  readonly #timeline: gsap.core.Timeline
  readonly #options: OptionsFilm
  readonly #reglage: ReglageQualite
  readonly #verrou: Verrou
  readonly #fin: SceneApp
  readonly #total: number
  #enCours: SceneFilm | null = null
  #depuis = 0

  private constructor(options: OptionsFilm, moteur: Moteur, loupe: Loupe, porte: Porte, bazar: Bazar, iphone: Iphone) {
    this.#options = options
    this.moteur = moteur
    this.acteurs = { loupe, porte, sol: new Sol(), question: new TexteEcran(), bazar, reponse: new Reponse(porte), iphone }
    moteur.scene.add(this.acteurs.sol.objet, this.acteurs.porte.objet, bazar.objet, this.acteurs.reponse.objet, iphone.objet, loupe.objet)
    moteur.ecran.add(this.acteurs.question.objet)
    const scenePorte = new ScenePorte(moteur, this.acteurs)
    const ecrans = new EcransDeFin(iphone)
    for (const texture of ecrans.textures) moteur.rendu.initTexture(texture)
    const sceneTriva = new SceneTriva(moteur, this.acteurs, ecrans, () => this.#verrou)
    this.#fin = new SceneApp(moteur, this.acteurs, ecrans, () => this.#verrou)
    this.scenes = [
      new SceneQuestions(moteur, this.acteurs),
      scenePorte,
      new SceneChercher(moteur, this.acteurs, () => scenePorte.ouverture),
      new SceneTrier(moteur, this.acteurs),
      new SceneRepondre(moteur, this.acteurs),
      new SceneFermer(moteur, this.acteurs),
      new SceneCle(moteur, this.acteurs),
      new SceneIphone(moteur, this.acteurs),
      sceneTriva,
      this.#fin,
    ]
    this.#total = this.scenes.reduce((somme, { duree }) => somme + duree, 0)
    const arret = this.#debutDe(sceneTriva.nom)
    this.#verrou = new Verrou({ piste: options.piste, toile: options.toile, total: this.#total, arret, repos: arret + sceneTriva.repos })
    const telephone = estUnTelephone()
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
    const bazar = await Bazar.creer(moteur.rendu, porte, new Set([...PREMIER_RANG, ...PAGES_TRIEES]), estUnTelephone() ? ECHELLES_TELEPHONE : ECHELLES_ORDINATEUR)
    return new Film(options, moteur, loupe, porte, bazar, await Iphone.charger(porte))
  }

  /** Avancement réellement affiché, de 0 à 1 (le défilement est lissé). */
  get progression(): number { return this.#timeline.progress() }
  get sceneEnCours(): string { return this.#enCours?.nom ?? '' }
  get niveau(): number { return this.#reglage.niveau }
  get qualite(): Qualite { return this.#reglage.qualite }

  /** Avancement qui correspond à un moment d'une scène (part de 0 à 1). */
  reperer(nom: string, part: number): number {
    const scene = this.scenes.find((autre) => autre.nom === nom)
    return (this.#debutDe(nom) + (scene?.duree ?? 0) * part) / this.#total
  }

  /** Défile jusqu'à cet avancement ; déverrouille l'iPhone s'il est en chemin. */
  aller(progression: number): void {
    const temps = progression * this.#total
    if (temps > this.#debutDe('triva') + JEU_DU_VERROU && !this.#verrou.ouvert) this.#verrou.ouvrirDUnCoup()
    scrollTo(0, this.#verrou.position(temps))
  }

  /** « Passer » : saute à l'app ouverte, sans faire défiler le film. */
  terminer(): void {
    this.aller(1)
    ScrollTrigger.update()
    this.#timeline.scrollTrigger?.getTween()?.progress(1)
    this.#timeline.progress(1)
  }

  /** L'app ouverte, en image fixe et sans défilement, pour les visiteurs qui réduisent les animations. */
  figerFin(): void {
    this.terminer()
    this.#timeline.scrollTrigger?.kill()
    this.#timeline.progress(1)
    this.#options.piste.style.height = '100lvh'
  }

  /** L'iPhone est ouvert ; c'est définitif. */
  get deverrouille(): boolean { return this.#verrou.ouvert }
  /** Présence du crédit de la vidéo, de 0 à 1 : à 1, le film est fini. */
  get credit(): number { return this.#fin.credit }

  /** La page a sa longueur définitive : ce qui suit le film peut prendre sa place. */
  get enEntier(): boolean { return this.#options.piste.offsetHeight > this.#verrou.position(this.#total) }

  /** Arrête le rendu quand le film est caché, puis le reprend. */
  suspendre(arrete: boolean): void {
    gsap.ticker.remove(this.#image)
    if (!arrete) gsap.ticker.add(this.#image)
  }

  detruire(): void {
    gsap.ticker.remove(this.#image)
    this.#verrou.detruire()
    this.#timeline.scrollTrigger?.kill()
    this.#timeline.kill()
    this.moteur.detruire()
  }

  #debutDe(nom: string): number {
    const rang = this.scenes.findIndex((scene) => scene.nom === nom)
    if (rang < 0) throw new Error(`Scène inconnue : ${nom}`)
    return this.scenes.slice(0, rang).reduce((somme, { duree }) => somme + duree, 0)
  }

  #monter(): gsap.core.Timeline {
    const { piste, toile } = this.#options
    const timeline = gsap.timeline({
      // La longueur du film entier, même quand la page s'arrête encore à l'iPhone verrouillé.
      scrollTrigger: { trigger: piste, start: 'top top', end: () => `+=${this.#total * ECRANS_PAR_UNITE * toile.clientHeight}`, scrub: LISSAGE },
    })
    let debut = 0
    for (const scene of this.scenes) {
      scene.animer(timeline, debut)
      debut += scene.duree
    }
    return timeline.set({}, {}, this.#total) // la timeline dure exactement la somme des scènes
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
    this.#verrou.avancer(this.#timeline.time(), placeIphone(this.moteur.cadre).ecran.hauteur)
    const scene = this.#sceneA(this.#timeline.time())
    if (scene !== this.#enCours) {
      for (const autre of this.scenes) if (autre !== scene) autre.afficher(false)
      scene.afficher(true)
      this.#enCours = scene
    }
    this.acteurs.loupe.reglerGrossissement(0)
    this.acteurs.loupe.reglerEclat(1)
    scene.actualiser(temps)
    this.scenes[this.scenes.indexOf(scene) + 1]?.annoncer?.(temps)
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
    this.acteurs.bazar.reglerNombre(qualite.pages)
    this.#options.surQualite?.(qualite, niveau)
  }
}
