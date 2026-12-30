import { brancherPasser, lirePage, montrerPanne, suivreFin, type Page } from './page'

const CALME = '(prefers-reduced-motion: reduce)'

async function jouer(page: Page): Promise<void> {
  // Chargé à part : la page blanche s'affiche tout de suite, et une panne de chargement se rattrape.
  const { Film } = await import('./film/film')
  const film = await Film.creer({
    toile: page.toile,
    piste: page.piste,
    surImage: () => suivreFin(page, film),
  })
  if (matchMedia(CALME).matches) film.figerFin()
  else brancherPasser(page, film)
  document.documentElement.dataset.film = 'pret'
}

history.scrollRestoration = 'manual' // un film se reprend au début
const page = lirePage()
jouer(page).catch((erreur: unknown) => {
  montrerPanne(page)
  throw erreur // gardée dans la console du navigateur
})
