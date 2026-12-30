import { creer, type Partie } from './dom'
import { creerSchema } from './schema'
import { MOTEURS, type TexteMoteur } from './textes'

const OUVERT = 'm-ouvert'

interface Volet {
  readonly element: HTMLElement
  readonly bouton: HTMLButtonElement
}

function creerVolet(moteur: TexteMoteur): Volet {
  const id = `moteur-${moteur.id}`
  const bouton = creer('button', { texte: moteur.nom, attributs: { type: 'button', id: `${id}-bouton`, 'aria-controls': id } })
  const dedans = creer('div', { classe: 'm-dedans' }, creer('p', { texte: moteur.texte }))
  if (moteur.precision) dedans.append(creer('p', { classe: 'm-precision', texte: moteur.precision }))
  dedans.append(creerSchema(moteur))
  const contenu = creer('div', { classe: 'm-contenu', attributs: { id, role: 'region', 'aria-labelledby': `${id}-bouton` } }, dedans)
  return { element: creer('div', { classe: 'm-volet' }, creer('h3', {}, bouton), contenu), bouton }
}

/** B. « Où va ta question ? » : trois boutons, un seul développé à la fois, toujours un d'ouvert. */
export function creerMoteurs(): Partie {
  const volets = MOTEURS.choix.map(creerVolet)
  const arret = new AbortController()
  const { signal } = arret
  const ouvrir = (choisi: Volet): void => {
    for (const { element, bouton } of volets) {
      element.classList.toggle(OUVERT, bouton === choisi.bouton)
      bouton.setAttribute('aria-expanded', String(bouton === choisi.bouton))
    }
  }
  for (const volet of volets) {
    volet.element.addEventListener('pointerenter', ({ pointerType }) => { if (pointerType === 'mouse') ouvrir(volet) }, { signal })
    volet.bouton.addEventListener('focus', () => { if (volet.bouton.matches(':focus-visible')) ouvrir(volet) }, { signal })
    volet.bouton.addEventListener('click', () => ouvrir(volet), { signal })
  }
  const premier = volets[0]
  if (!premier) throw new Error('Aucun moteur à montrer.')
  ouvrir(premier)
  const element = creer('section', { classe: 's-partie s-moteurs', attributs: { 'aria-labelledby': 'titre-moteurs' } },
    creer('h2', { texte: MOTEURS.titre, attributs: { id: 'titre-moteurs' } }),
    creer('div', { classe: 'm-rangee' }, ...volets.map((volet) => volet.element)))
  return { element, detruire: () => arret.abort() }
}
