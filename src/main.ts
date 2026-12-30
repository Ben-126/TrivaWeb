import { brancherPasser, lirePage, montrerPanne, type Page } from './page'
import { Raccord } from './raccord'

const CALME = '(prefers-reduced-motion: reduce)'

async function jouer(page: Page): Promise<void> {
  // Chargé à part : la page blanche s'affiche tout de suite, et une panne de chargement se rattrape.
  const { Film } = await import('./film/film')
  let raccord: Raccord | null = null
  const film = await Film.creer({
    toile: page.toile,
    piste: page.piste,
    surImage: () => raccord?.actualiser(),
  })
  await suite
  raccord = new Raccord(page, film)
  if (matchMedia(CALME).matches) {
    film.figerFin()
    raccord.actualiser()
    scrollTo(0, 0) // la page commence à l'app ouverte
  } else brancherPasser(page, film, raccord.actualiser)
  document.documentElement.dataset.film = 'pret'
}

history.scrollRestoration = 'manual' // un film se reprend au début
const page = lirePage()
const suite = import('./suite/suite').then(({ creerSuite }) => creerSuite(page.suite))
jouer(page).catch((erreur: unknown) => {
  montrerPanne(page)
  throw erreur // gardée dans la console du navigateur
})
