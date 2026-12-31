import { creerMac } from '../appareils'
import { creer } from '../dom'
import { creerConversation } from '../ecrans'
import { montrer, ouvrir, type Couche } from './couche'
import { creerFondFlou } from './fonds'
import { creerDock, ouvrirDepuisLeDock } from './handoff'
import { creerPointeur, creerSymbole } from './icones'
import { creerBrouillon, creerNotes, creerPanneau } from './menus'
import type { EtatOrdinateur } from './progression'
import { MAC } from './textes'

const BUREAU = { largeur: 1147, hauteur: 717 } as const // « Texte plus grand », un vrai réglage du MacBook Pro
const REPOS = { x: 0.62, y: 0.52 } as const // le pointeur attend au milieu du bureau

const A_COTE_DU_TEXTE = 0.4 // en largeurs du service, depuis son milieu : la flèche ne cache pas son nom

interface Point {
  readonly x: number
  readonly y: number
}

const entreDeux = (a: Point, b: Point, part: number): Point => ({ x: a.x + (b.x - a.x) * part, y: a.y + (b.y - a.y) * part })

/** Le milieu d'un élément dans un autre, sans tenir compte des transformations en cours. */
function milieu(element: HTMLElement, dans: HTMLElement): Point {
  let [x, y] = [element.offsetWidth / 2, element.offsetHeight / 2]
  for (let e: HTMLElement | null = element; e && e !== dans; e = e.offsetParent instanceof HTMLElement ? e.offsetParent : null) {
    x += e.offsetLeft
    y += e.offsetTop
  }
  return { x, y }
}

/** Le Mac des moments 5 et 6 : son bureau, son Dock, sa barre des menus et ce qui s'y ouvre. */
export class Ordinateur implements Couche<EtatOrdinateur> {
  readonly element: HTMLElement
  readonly #dePres = creer('div', { classe: 'y-mac-de-pres' })
  readonly #ecran: HTMLElement
  readonly #bureau: HTMLElement
  readonly #titre: HTMLElement
  readonly #symbole = creer('span', { classe: 'y-dans-la-barre' }, creerSymbole())
  readonly #dock = creerDock()
  readonly #conversation = creerConversation('mac')
  readonly #panneau = creerPanneau()
  readonly #notes = creerNotes()
  readonly #brouillon = creerBrouillon()
  readonly #pointeur = creerPointeur()
  #etapes: readonly Point[] = []

  constructor() {
    this.#bureau = creer('div', { classe: 'y-bureau' }, creerFondFlou(BUREAU), this.#dock.element, this.#conversation,
      this.#notes.element, this.#brouillon.element, this.#panneau.element)
    const { element, ecran } = creerMac(creer('div', { classe: 'y-sous-la-barre' }, this.#bureau))
    const [titre, droite] = [ecran.querySelector<HTMLElement>('.a-menus b'), ecran.querySelector('.a-menus span')]
    if (!titre || !droite) throw new Error('Barre des menus absente du Mac.')
    droite.prepend(this.#symbole)
    ecran.append(this.#pointeur)
    this.element = element
    this.element.classList.add('y-mac')
    this.#dePres.append(...element.childNodes)
    element.append(this.#dePres)
    this.#ecran = ecran
    this.#titre = titre
  }

  /** Relève où le pointeur doit aller. À refaire quand la taille change. */
  mesurer(): void {
    const echelle = this.#ecran.offsetWidth / Math.max(1, this.#bureau.offsetWidth)
    const barre = this.#ecran.offsetHeight - this.#bureau.offsetHeight * echelle
    const surLeBureau = (p: Point): Point => ({ x: p.x * echelle, y: barre + p.y * echelle })
    const { offsetWidth: l, offsetHeight: h } = this.#bureau
    this.#dock.montrerIcone(1) // sa place d'arrivée ; poser() la remet dans son état juste après
    const service = milieu(this.#notes.service, this.#bureau)
    this.#etapes = [
      surLeBureau({ x: l * REPOS.x, y: h * REPOS.y }),
      this.#surLEcran(this.#dock.icone),
      milieu(this.#symbole, this.#ecran),
      surLeBureau(milieu(this.#notes.ligne.querySelector('mark') ?? this.#notes.ligne, this.#bureau)),
      surLeBureau({ x: service.x + this.#notes.service.offsetWidth * A_COTE_DU_TEXTE, y: service.y }),
    ]
  }

  /** Le Dock est lui-même mis à l'échelle : on lit sa vraie place, rapportée à l'écran du Mac. */
  #surLEcran(element: HTMLElement): Point {
    const [e, dans] = [element.getBoundingClientRect(), this.#ecran.getBoundingClientRect()]
    const pixel = this.#ecran.offsetWidth / Math.max(1, dans.width)
    return { x: (e.left + e.width / 2 - dans.left) * pixel, y: (e.top + e.height / 2 - dans.top) * pixel }
  }

  poser(etat: EtatOrdinateur): void {
    this.#dePres.style.setProperty('--y-loupe', String(etat.loupe))
    this.#dePres.style.setProperty('--y-vers', String(etat.loupeVers))
    this.#dock.montrerIcone(etat.icone)
    this.#dock.grossir(etat.grossie)
    ouvrir(this.#conversation, etat.conversation, ouvrirDepuisLeDock(etat.conversation))
    montrer(this.#symbole, etat.symbole)
    for (const couche of [this.#panneau, this.#notes, this.#brouillon]) couche.poser(etat)
    this.#symbole.classList.toggle('y-enfonce', etat.panneau > 0)
    const devant = etat.conversation > 0.5 || etat.brouillon > 0.5 ? MAC.app : etat.notes > 0.5 ? MAC.notes.app : MAC.bureau
    if (this.#titre.textContent !== devant) this.#titre.textContent = devant
    this.#placerPointeur(etat)
  }

  #placerPointeur({ pointeur, pointeurVisible }: EtatOrdinateur): void {
    const rang = Math.min(Math.floor(pointeur), this.#etapes.length - 2)
    const [depart, arrivee] = [this.#etapes[rang], this.#etapes[rang + 1]]
    if (!depart || !arrivee) return montrer(this.#pointeur, 0)
    const { x, y } = entreDeux(depart, arrivee, pointeur - rang)
    montrer(this.#pointeur, pointeurVisible, `translate(${x}px, ${y}px)`)
  }
}
