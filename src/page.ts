import { PHRASES_DU_FILM } from './film/contenu'
import type { Film } from './film/film'

const FONDU = 250 // millisecondes, comme la transition de #scene dans style.css
/** Pas un texte du film : ce qu'on lit à la place si la 3D ne démarre pas. */
const PANNE = 'Le film ne peut pas démarrer ici\u00a0: ton navigateur n\'arrive pas à afficher la 3D. Essaie de recharger la page, de mettre ton navigateur à jour ou d\'utiliser un autre appareil.'
/** Une vraie image du film, chargée seulement en cas de panne (atelier/outils/apercu.mjs). */
const IMAGE_DU_FILM = { url: '/apercu.jpg', largeur: 1200, hauteur: 630 } as const

export interface Page {
  readonly toile: HTMLCanvasElement
  readonly piste: HTMLElement
  readonly question: HTMLElement
  readonly recit: HTMLElement
  readonly marque: HTMLElement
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
    question: trouver('question', HTMLElement),
    recit: trouver('recit', HTMLElement),
    marque: trouver('marque', HTMLElement),
    passer: trouver('passer', HTMLButtonElement),
    panne: trouver('panne', HTMLElement),
    suite: trouver('suite', HTMLElement),
  }
  page.passer.textContent = PHRASES_DU_FILM.passer
  return page
}

/** La question attendait à la même place que dans la première image du film : l'image apparaît dessous sans que rien ne bouge. */
export function montrerFilm({ toile, question }: Page): void {
  toile.classList.remove('efface')
  setTimeout(() => question.classList.remove('attente'), FONDU)
}

/** Ni film ni défilement : la suite seule, en haut de la page. */
export function montrerSuiteSeule({ toile, piste, question, marque, passer, suite }: Page): void {
  for (const element of [toile, piste, marque, passer]) element.hidden = true
  question.classList.remove('attente')
  suite.classList.remove('apres-film', 'net', 'devant')
  suite.hidden = false
  document.body.style.backgroundColor = ''
}

/** Jamais de page blanche : une image et un message clair remplacent le film, et la suite se lit dessous. */
export function montrerPanne(page: Page): void {
  montrerSuiteSeule(page)
  const image = new Image(IMAGE_DU_FILM.largeur, IMAGE_DU_FILM.hauteur)
  image.alt = ''
  image.src = IMAGE_DU_FILM.url
  image.addEventListener('error', () => image.remove())
  const message = document.createElement('p')
  message.textContent = PANNE
  page.panne.hidden = false
  page.panne.replaceChildren(image, message)
}

/** Quand le film finit, « Triva » et « Passer le film » n'ont plus lieu d'être. Le crédit de la vidéo est dans le pied de page. */
export function suivreFin({ marque, passer }: Page, film: Film): void {
  const fini = film.credit > 0
  marque.hidden = fini
  passer.hidden = fini
}

/** « Passer le film » : l'image s'efface, le film saute à l'app ouverte, et la suite prend sa place. Renvoie de quoi arrêter. */
export function brancherPasser({ toile, passer, suite }: Page, film: Film, surFin: () => void): () => void {
  let attente: ReturnType<typeof setTimeout> | undefined
  const sauter = (): void => {
    toile.classList.add('efface')
    clearTimeout(attente)
    attente = setTimeout(() => {
      film.terminer()
      surFin()
      suite.focus({ preventScroll: true }) // le clavier et le lecteur d'écran repartent de là
      toile.classList.remove('efface')
    }, FONDU)
  }
  passer.addEventListener('click', sauter)
  return () => {
    passer.removeEventListener('click', sauter)
    clearTimeout(attente)
  }
}
