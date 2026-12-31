import { REPONSE } from '../../film/contenu'
import { creer } from '../dom'
import { borner, creerDoigt, entreDeux, montrer, ouvrir, type Couche } from './couche'
import { creerArret, creerSymbole, creerTrait } from './icones'
import type { EtatIphone } from './progression'
import { ETAPES, SOURCES_LUES } from './textes'

/** Moment 1 : la Dynamic Island, compacte, puis étendue par un appui long (HIG, « Live Activities »), tant que la recherche dure (la fin est dans verrou.ts). Cotes relevées sur la vraie app. */
const AILE = 52.33 // points : largeur de chaque côté de la caméra, île compacte
/** L'île compacte, vue depuis le panneau de l'île étendue (374 x 119, en 14, 14). */
const COMPACTE = { cote: 71.7, bas: 82, rayon: 18.5, symbole: { x: 83.7, y: 6.5, taille: 24 } } as const
const ETENDUE = { rayon: 50, symbole: { x: 24, y: 16, taille: 32 } } as const
const LECTURE = 2
/** Le texte arrive pendant que l'île grandit, dans ses bords. */
const TEXTE = { debut: 0.2, duree: 0.45, descente: 45 } as const

export function creerIle(): Couche<EtatIphone> {
  const signes = (): readonly [SVGSVGElement, HTMLElement] => [creerTrait('points', 'y-gris'), creer('b', { texte: SOURCES_LUES })]
  const [compacts, sortants] = [signes(), signes()]
  const gauche = creer('div', { classe: 'y-aile y-aile-gauche' }, creerSymbole())
  const droite = creer('div', { classe: 'y-aile y-aile-droite' }, ...compacts)
  const symbole = creerSymbole()
  const sortie = creer('div', { classe: 'y-sortie' }, ...sortants)
  const etape = creer('b', { classe: 'y-etape' })
  const texte = creer('div', { classe: 'y-dedans' }, etape, creer('span', { texte: REPONSE.question }))
  const deployee = creer('div', { classe: 'y-deployee' }, symbole, sortie, texte)
  const doigt = creerDoigt('y-sur-l-ile')
  const element = creer('div', { classe: 'y-ile' }, gauche, droite, creer('i', { classe: 'y-camera' }), deployee, doigt.element)

  /** Forme et contenu d'un seul geste : le symbole glisse de sa petite place à sa grande, le texte descend avec le bord. */
  const deployer = (part: number): void => {
    const reste = 1 - part
    montrer(deployee, part > 0 ? 1 : 0)
    deployee.style.clipPath = `inset(0 ${COMPACTE.cote * reste}px ${COMPACTE.bas * reste}px round ${entreDeux(COMPACTE.rayon, ETENDUE.rayon, part)}px)`
    const [petit, grand] = [COMPACTE.symbole, ETENDUE.symbole]
    symbole.style.transform = `translate(${entreDeux(petit.x, grand.x, part)}px, ${entreDeux(petit.y, grand.y, part)}px) scale(${entreDeux(petit.taille / grand.taille, 1, part)})`
    montrer(sortie, borner(1 - part / TEXTE.debut))
    montrer(texte, borner((part - TEXTE.debut) / TEXTE.duree), `translate(${COMPACTE.cote * reste}px, ${-TEXTE.descente * reste}px)`)
  }

  return {
    element,
    poser({ etape: rang, ileCompacte, ileDeployee, doigtIle }) {
      doigt.poser(doigtIle)
      montrer(gauche, ileCompacte > 0 ? 1 : 0, `translateX(${(1 - ileCompacte) * AILE}px)`)
      montrer(droite, ileCompacte > 0 ? 1 : 0, `translateX(${(ileCompacte - 1) * AILE}px)`)
      const signe = rang >= LECTURE ? 1 : 0
      for (const paire of [compacts, sortants]) paire.forEach((icone, i) => montrer(icone, i === signe ? ileCompacte : 0))
      deployer(ileDeployee)
      if (etape.textContent !== ETAPES[rang]) etape.textContent = ETAPES[rang]
    },
  }
}

const RENTREE = 0.06 // l'app finit toute petite, derrière la caméra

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
      ouvrir(element, recherche, `scale(${entreDeux(RENTREE, 1, recherche)})`)
      etat.textContent = ETAPES[Math.min(etape, 1)]
    },
  }
}
