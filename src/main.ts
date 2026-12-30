import { demanderModeles } from './film/telechargements'
import { lirePage } from './page'
import { ecrireRecit } from './recit'
import { Visite } from './visite'

history.scrollRestoration = 'manual' // un film se reprend au début
if (!matchMedia('(prefers-reduced-motion: reduce)').matches) demanderModeles()
const page = lirePage()
ecrireRecit(page.recit)
const visite = new Visite(page)
visite.commencer().catch((erreur: unknown) => {
  visite.abandonner()
  throw erreur // gardée dans la console du navigateur
})
