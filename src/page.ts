import { PHRASES_DU_FILM } from './film/contenu'
import type { Film } from './film/film'

const FONDU = 250 // millisecondes, comme la transition de #scene dans style.css
/** Pas un texte du film : ce qu'on lit à la place si la 3D ne démarre pas. */
const PANNE = 'Le film ne peut pas démarrer ici\u00a0: ton navigateur n\'arrive pas à afficher la 3D. Essaie de recharger la page, de mettre ton navigateur à jour ou d\'utiliser un autre appareil.'

export interface Page {
  readonly toile: HTMLCanvasElement
  readonly piste: HTMLElement
  readonly passer: HTMLButtonElement
  readonly credit: HTMLElement
  readonly panne: HTMLElement
}

function trouver<T extends HTMLElement>(id: string, type: new () => T): T {
  const element = document.getElementById(id)
  if (!(element instanceof type)) throw new Error(`Élément absent de la page : #${id}`)
  return element
}

export function lirePage(): Page {
  const page = {
    toile: trouver('scene', HTMLCanvasElement),
    piste: trouver('piste', HTMLElement),
    passer: trouver('passer', HTMLButtonElement),
    credit: trouver('credit', HTMLElement),
    panne: trouver('panne', HTMLElement),
  }
  page.passer.textContent = PHRASES_DU_FILM.passer
  page.credit.textContent = PHRASES_DU_FILM.creditVideo
  return page
}

/** Jamais de page blanche : un message clair remplace le film. */
export function montrerPanne({ toile, piste, passer, credit, panne }: Page): void {
  for (const element of [toile, piste, passer, credit]) element.hidden = true
  document.body.style.backgroundColor = ''
  panne.textContent = PANNE
  panne.hidden = false
}

/** Le crédit apparaît quand le film finit ; « Passer » n'a alors plus lieu d'être. */
export function suivreFin({ passer, credit }: Page, film: Film): void {
  const presence = film.credit
  credit.hidden = presence === 0
  credit.style.opacity = String(presence)
  passer.hidden = presence > 0
}

/** « Passer » : l'image s'efface, le film saute à l'app ouverte, l'image revient. */
export function brancherPasser({ toile, passer }: Page, film: Film): void {
  passer.addEventListener('click', () => {
    toile.classList.add('efface')
    setTimeout(() => {
      film.terminer()
      toile.classList.remove('efface')
    }, FONDU)
  })
}
