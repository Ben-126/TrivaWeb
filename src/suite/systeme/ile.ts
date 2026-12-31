import { REPONSE } from '../../film/contenu'
import { creer } from '../dom'
import { montrer, type Couche } from './couche'
import { creerArret, creerSymbole, creerTrait } from './icones'
import type { EtatIphone } from './progression'
import { ETAPES, SOURCES_LUES } from './textes'

/** Moment 1 : la Dynamic Island. Tailles et marges de SearchLiveActivity.swift et SearchActivityLayout.swift. */
const AILE = 52.33 // points : largeur de chaque côté de la caméra, île compacte
const REPLI = { x: 0.62, y: 0.27 } as const // l'île déployée part de la taille de l'île compacte
const PRETE = 4
const LECTURE = 2

const borner = (v: number): number => Math.min(1, Math.max(0, v))

/** Le contenu n'arrive que lorsque la forme est presque à sa taille. */
const contenu = (part: number): number => borner((part - 0.75) / 0.25)

export function creerIle(): Couche<EtatIphone> {
  const gauche = creer('div', { classe: 'y-aile y-aile-gauche' }, creerSymbole())
  const signes = [creerTrait('points', 'y-gris'), creer('b', { texte: SOURCES_LUES }), creerTrait('coche')] as const
  const droite = creer('div', { classe: 'y-aile y-aile-droite' }, ...signes)
  const etape = creer('b', { classe: 'y-etape' })
  const fini = creerTrait('cocheRonde', 'y-fini')
  const dedans = creer('div', { classe: 'y-dedans' }, creerSymbole(), fini, etape, creer('span', { texte: REPONSE.question }))
  const deployee = creer('div', { classe: 'y-deployee' })
  const element = creer('div', { classe: 'y-ile' }, gauche, droite, creer('i', { classe: 'y-camera' }), deployee, dedans)
  return {
    element,
    poser({ etape: rang, ileCompacte, ileDeployee }) {
      montrer(gauche, ileCompacte > 0 ? 1 : 0, `translateX(${(1 - ileCompacte) * AILE}px)`)
      montrer(droite, ileCompacte > 0 ? 1 : 0, `translateX(${(ileCompacte - 1) * AILE}px)`)
      const signe = rang === PRETE ? 2 : rang >= LECTURE ? 1 : 0
      signes.forEach((icone, i) => montrer(icone, i === signe ? contenu(ileCompacte) : 0))
      montrer(deployee, borner(ileDeployee * 8), `scale(${REPLI.x + (1 - REPLI.x) * ileDeployee}, ${REPLI.y + (1 - REPLI.y) * ileDeployee})`)
      montrer(dedans, contenu(ileDeployee))
      montrer(fini, rang === PRETE ? contenu(ileDeployee) : 0)
      if (etape.textContent !== ETAPES[rang]) etape.textContent = ETAPES[rang]
    },
  }
}

/** Triva, pendant la recherche : la question, puis la ligne d'état de MessageBubbleView.swift. */
export function creerRecherche(fond: HTMLCanvasElement): Couche<EtatIphone> {
  const etat = creer('span')
  const attente = creer('i', { classe: 'y-attente' }, ...Array.from({ length: 8 }, () => creer('i')))
  const element = creer('div', { classe: 'y-plein y-recherche' }, fond,
    creer('div', { classe: 'y-question', texte: REPONSE.question }),
    creer('div', { classe: 'y-progres' }, attente, etat), creer('div', { classe: 'y-stop' }, creerArret()))
  return {
    element,
    poser({ recherche, etape }) {
      montrer(element, borner(recherche * 3), `scale(${0.3 + 0.7 * recherche})`)
      etat.textContent = ETAPES[Math.min(etape, 1)]
    },
  }
}
