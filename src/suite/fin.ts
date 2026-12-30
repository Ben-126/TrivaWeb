import { PHRASES_DU_FILM } from '../film/contenu'
import { creer, type Partie } from './dom'
import { FIN } from './textes'

/** Le film se reprend au début avec un iPhone verrouillé : recharger la page remet tout en place. */
function revoirLeFilm(): void {
  history.scrollRestoration = 'manual'
  scrollTo(0, 0)
  location.reload()
}

/** E. La fin : revoir le film, et les petites lignes. */
export function creerFin(): Partie {
  const bouton = creer('button', { classe: 'f-revoir', texte: FIN.revoir, attributs: { type: 'button' } })
  bouton.addEventListener('click', revoirLeFilm)
  const liens = FIN.liens.map(({ nom, adresse }) => creer('li', {}, creer('a', { texte: nom, attributs: { href: adresse } })))
  const element = creer('footer', { classe: 's-fin' }, bouton,
    creer('ul', { attributs: { role: 'list' } }, creer('li', { texte: FIN.auteur }), ...liens),
    creer('p', { classe: 'f-credit', texte: PHRASES_DU_FILM.creditVideo }))
  return { element, detruire: () => bouton.removeEventListener('click', revoirLeFilm) }
}
