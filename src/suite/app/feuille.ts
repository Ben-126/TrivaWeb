import { REPONSE } from '../../film/contenu'
import { MEDIAS } from '../../film/surfaces/medias'
import { creer } from '../dom'
import { APP } from '../textes'
import { creerTrace } from './icones'
import { Lecteur } from './lecteur'
import { BOUTONS, MEDIAS_TEXTE } from './textes'
import { rendreTirable } from './tirer'
import { creerTouche } from './touche'

/** Ce qui se pose par-dessus l'app : la fiche d'une source (qu'on tire vers le bas), le schéma ou la vidéo en plein écran. */
export class Feuille {
  readonly element = creer('div', { classe: 'x-feuille', attributs: { role: 'dialog' } })
  readonly #dessous: readonly HTMLElement[]
  #retour: Element | null = null
  #lecteur: Lecteur | null = null

  /** dessous : ce qui ne se touche plus tant qu'elle est ouverte. */
  constructor(dessous: readonly HTMLElement[]) {
    this.#dessous = dessous
    this.element.inert = true
    this.element.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') this.fermer()
    })
    this.element.addEventListener('click', (e) => {
      if (e.target === this.element) this.fermer() // à côté de la fiche
    })
  }

  montrerSource(numero: number): void {
    const source = REPONSE.sources.find((s) => s.numero === numero)
    if (!source) throw new Error(`Source inconnue : ${numero}`)
    const nom = BOUTONS.source(numero)
    const fiche = creer('div', { classe: 'x-fiche' }, this.#fermeture('x-poignee', creer('i')),
      creer('p', { classe: 'x-section', texte: nom }), creer('b', { texte: source.titre }),
      creer('p', { classe: 'x-domaine', texte: source.domaine }))
    if (numero === 1) fiche.append(creer('p', { classe: 'x-legende' }, APP.licence.avant, creer('em', { texte: APP.licence.lien })))
    rendreTirable(fiche, () => this.fermer())
    this.#ouvrir(nom, fiche)
  }

  montrerSchema(): void {
    const { url, largeur, hauteur } = MEDIAS.schema
    const { description, domaine } = MEDIAS_TEXTE.schema
    const image = creer('img', { attributs: { src: url, width: String(largeur), height: String(hauteur), alt: description } })
    this.#ouvrir(MEDIAS_TEXTE.images, this.#plein(image, creer('p', { classe: 'x-domaine', texte: domaine })))
  }

  montrerVideo(): void {
    const { titre, domaine, adresse } = MEDIAS_TEXTE.video
    this.#lecteur = new Lecteur()
    // Ici, deux extraits ; la vidéo complète est chez la NASA.
    const lien = creer('a', { classe: 'x-pilule x-touche x-lien', attributs: { href: adresse, target: '_blank', rel: 'noopener noreferrer' } },
      creerTrace('dehors'), BOUTONS.ouvrir)
    lien.addEventListener('click', () => this.suspendre())
    this.#ouvrir(MEDIAS_TEXTE.videos, this.#plein(this.#lecteur.element,
      creer('b', { texte: titre, attributs: { lang: 'en' } }), creer('p', { classe: 'x-domaine', texte: domaine }), lien))
  }

  /** L'iPhone n'est plus à l'écran : la vidéo ne tourne pas pour rien. */
  suspendre(): void {
    this.#lecteur?.pause()
  }

  fermer(): void {
    if (this.element.inert) return
    const avaitLeFocus = this.element.contains(document.activeElement)
    this.#lecteur?.detruire()
    this.#lecteur = null
    this.element.classList.remove('x-ouverte')
    this.element.inert = true
    for (const e of this.#dessous) e.inert = false
    if (avaitLeFocus && this.#retour instanceof HTMLElement) this.#retour.focus({ preventScroll: true })
  }

  #plein(media: HTMLElement, ...legendes: readonly HTMLElement[]): HTMLElement {
    return creer('div', { classe: 'x-plein' }, this.#fermeture('x-pilule x-fermer', BOUTONS.fermer),
      creer('div', { classe: 'x-media' }, media), creer('div', { classe: 'x-legendes' }, ...legendes))
  }

  #fermeture(classe: string, contenu: Node | string): HTMLButtonElement {
    const bouton = creerTouche(classe, () => this.fermer(), contenu)
    bouton.setAttribute('aria-label', BOUTONS.fermer)
    return bouton
  }

  #ouvrir(nom: string, contenu: HTMLElement): void {
    this.#retour = document.activeElement
    this.element.setAttribute('aria-label', nom)
    this.element.replaceChildren(contenu)
    this.element.inert = false
    contenu.getBoundingClientRect() // sa place de départ, sinon elle apparaît sans monter
    this.element.classList.add('x-ouverte')
    contenu.querySelector('button')?.focus({ preventScroll: true })
    for (const e of this.#dessous) e.inert = true
  }
}
