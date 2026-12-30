import { creer, type Partie } from './dom'
import { Schema } from './schema'
import { MOTEURS, type TexteMoteur } from './textes'

const OUVERT = 'm-ouvert'

interface Volet {
  readonly moteur: TexteMoteur
  readonly element: HTMLElement
  readonly bouton: HTMLButtonElement
}

function creerVolet(moteur: TexteMoteur): Volet {
  const id = `moteur-${moteur.id}`
  const bouton = creer('button', { texte: moteur.nom, attributs: { type: 'button', id: `${id}-bouton`, 'aria-controls': id } })
  const dedans = creer('div', { classe: 'm-dedans' }, creer('p', { texte: moteur.texte }))
  if (moteur.precision) dedans.append(creer('p', { classe: 'm-precision', texte: moteur.precision }))
  const contenu = creer('div', { classe: 'm-contenu', attributs: { id, role: 'region', 'aria-labelledby': `${id}-bouton` } }, dedans)
  return { moteur, element: creer('div', { classe: 'm-volet' }, creer('h3', {}, bouton), contenu), bouton }
}

/** B. « Où va ta question ? » : une grande scène, et trois boutons dont un seul est ouvert. */
export function creerMoteurs(): Partie {
  const schema = new Schema()
  const volets = MOTEURS.choix.map(creerVolet)
  const arret = new AbortController()
  const { signal } = arret
  let ouvert: Volet | null = null
  const ouvrir = (choisi: Volet): void => {
    if (choisi === ouvert) return
    ouvert = choisi
    for (const volet of volets) {
      volet.element.classList.toggle(OUVERT, volet === choisi)
      volet.bouton.setAttribute('aria-expanded', String(volet === choisi))
    }
    schema.montrer(choisi.moteur.id, choisi.moteur.trajet)
  }
  // Une souris immobile n'ouvre rien quand la page défile dessous, même si Safari annonce alors un mouvement.
  let souris = { x: NaN, y: NaN }
  addEventListener('pointermove', ({ clientX, clientY }) => { souris = { x: clientX, y: clientY } }, { signal, passive: true })
  for (const volet of volets) {
    volet.element.addEventListener('pointermove', ({ pointerType, clientX, clientY }) => {
      if (pointerType === 'mouse' && (clientX !== souris.x || clientY !== souris.y)) ouvrir(volet)
    }, { signal })
    volet.bouton.addEventListener('focus', () => { if (volet.bouton.matches(':focus-visible')) ouvrir(volet) }, { signal })
    volet.bouton.addEventListener('click', () => ouvrir(volet), { signal })
  }
  const premier = volets[0]
  if (!premier) throw new Error('Aucun moteur à montrer.')
  ouvrir(premier)
  const element = creer('section', { classe: 's-partie s-moteurs', attributs: { 'aria-labelledby': 'titre-moteurs' } },
    creer('h2', { texte: MOTEURS.titre, attributs: { id: 'titre-moteurs' } }), schema.element,
    creer('div', { classe: 'm-rangee' }, ...volets.map((volet) => volet.element)))
  return {
    element,
    detruire(): void {
      arret.abort()
      schema.detruire()
    },
  }
}
