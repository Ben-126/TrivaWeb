import { PHRASES_DU_FILM } from './film/contenu'
import type { Film } from './film/film'

const FONDU = 250 // millisecondes, comme la transition de #scene dans style.css
/** Pas un texte du film : ce qu'on lit à la place si la 3D ne démarre pas. */
const PANNE = 'Le film ne peut pas démarrer ici\u00a0: ton navigateur n\'arrive pas à afficher la 3D. Essaie de recharger la page, de mettre ton navigateur à jour ou d\'utiliser un autre appareil.'

export interface Page {
  readonly toile: HTMLCanvasElement
  readonly piste: HTMLElement
  readonly passer: HTMLButtonElement
  readonly panne: HTMLElement
  readonly suite: HTMLElement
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
    panne: trouver('panne', HTMLElement),
    suite: trouver('suite', HTMLElement),
  }
  page.passer.textContent = PHRASES_DU_FILM.passer
  return page
}

/** Jamais de page blanche : un message clair remplace le film, et la suite se lit dessous. */
export function montrerPanne({ toile, piste, passer, panne, suite }: Page): void {
  for (const element of [toile, piste, passer]) element.hidden = true
  suite.classList.remove('apres-film')
  suite.hidden = false
  document.body.style.backgroundColor = ''
  panne.textContent = PANNE
  panne.hidden = false
}

/** Quand le film finit, « Passer » n'a plus lieu d'être. Le crédit de la vidéo est dans le pied de page. */
export function suivreFin({ passer }: Page, film: Film): void {
  passer.hidden = film.credit > 0
}

/** « Passer » : l'image s'efface, le film saute à l'app ouverte, et la suite prend sa place. */
export function brancherPasser({ toile, passer, suite }: Page, film: Film, surFin: () => void): void {
  passer.addEventListener('click', () => {
    toile.classList.add('efface')
    setTimeout(() => {
      film.terminer()
      surFin()
      suite.focus({ preventScroll: true }) // le clavier et le lecteur d'écran repartent de là
      toile.classList.remove('efface')
    }, FONDU)
  })
}
