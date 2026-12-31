import { APPS } from '../../film/surfaces/accueilApps'
import { dessinerFondIphone } from '../../film/surfaces/accueilFond'
import { formeContinue, verreClair } from '../../film/surfaces/accueilVerre'
import { ecrire, police, preparerSurface, rectangle, type Contexte, type Rect, type Taille } from '../../film/surfaces/commun'
import { creerEcranTriva, TAILLE_ECRAN } from '../../film/surfaces/ecranTriva'
import { barresDuBas, enTete } from '../../film/surfaces/ecranTrivaHabillage'
import { creerEcranVerrouille, dessinerEcranAccueil, dessinerIconeTriva } from '../../film/surfaces/ecransIphone'
import { DOCK, dessinerApp } from '../../film/surfaces/ecransIphoneIcones'

/** Les images fixes derrière les écrans : dessinées une fois, par le même code que le film. */
const ECHELLE = 2 // pixels par point
const BANDES = 4 // l'écran d'accueil se dessine en autant de morceaux
const FLOU = 0.25 // le fond d'écran n'a aucun détail : il s'étire sans se voir
const BARRE_D_ETAT: Rect = { x: 0, y: 0, l: TAILLE_ECRAN.largeur, h: 60 }

/** Entre les deux boutons du bas de l'écran verrouillé. */
const INDICATION: Rect = { x: 104, y: 752, l: 194, h: 96 }

/** L'heure et les témoins bougent quand l'île s'élargit : ils ne sont pas dans l'image. */
export function creerFondAccueil(): HTMLCanvasElement {
  const { canvas, ctx } = preparerSurface(TAILLE_ECRAN, ECHELLE)
  const hauteur = TAILLE_ECRAN.hauteur / BANDES
  for (let i = 0; i < BANDES; i++) ctx.drawImage(bandeDAccueil(i * hauteur, hauteur), 0, i * hauteur, TAILLE_ECRAN.largeur, hauteur)
  return canvas
}

/** Le film calcule son fond pixel par pixel, à la taille du canvas : sur une bande, ce calcul est BANDES fois plus court. */
function bandeDAccueil(haut: number, hauteur: number): HTMLCanvasElement {
  const { canvas, ctx } = preparerSurface({ largeur: TAILLE_ECRAN.largeur, hauteur }, ECHELLE)
  ctx.translate(0, -haut)
  dessinerEcranAccueil(ctx, { ilot: false })
  ctx.beginPath()
  ctx.rect(BARRE_D_ETAT.x, BARRE_D_ETAT.y, BARRE_D_ETAT.l, BARRE_D_ETAT.h)
  ctx.clip()
  dessinerFondIphone(ctx, TAILLE_ECRAN)
  return canvas
}

/** L'écran verrouillé du film, sans son « Glisse… » : ici, il ne se déverrouille pas. */
export function creerFondVerrou(): HTMLCanvasElement {
  const { canvas, ctx } = creerEcranVerrouille(ECHELLE, { ilot: false })
  rectangle(ctx, INDICATION, '#000')
  return canvas
}

/** Triva sans conversation : en-tête, moteur, barre de saisie, onglets. */
export function creerFondApp(): HTMLCanvasElement {
  const { canvas, ctx } = preparerSurface(TAILLE_ECRAN, ECHELLE)
  rectangle(ctx, { x: 0, y: 0, l: TAILLE_ECRAN.largeur, h: TAILLE_ECRAN.hauteur }, '#000')
  enTete(ctx, [])
  barresDuBas(ctx, [])
  rectangle(ctx, BARRE_D_ETAT, '#000')
  return canvas
}

export function creerFondConversation(): HTMLCanvasElement {
  const { canvas, ctx } = creerEcranTriva({ mode: 'iphone' }, ECHELLE)
  rectangle(ctx, BARRE_D_ETAT, '#000')
  return canvas
}

/** Le fond d'écran seul, étiré par la feuille de style. */
export function creerFondFlou(taille: Taille): HTMLCanvasElement {
  const petite = { largeur: Math.round(taille.largeur * FLOU), hauteur: Math.round(taille.hauteur * FLOU) }
  const { canvas, ctx } = preparerSurface(petite, 1)
  dessinerFondIphone(ctx, petite)
  canvas.className = 'y-fond'
  return canvas
}

/** Une icône seule : une app du Dock ou Triva. */
export function creerIconeApp(dessin: 'triva' | ((ctx: Contexte, place: Rect) => void), cote: number): HTMLCanvasElement {
  const { canvas, ctx } = preparerSurface({ largeur: cote, hauteur: cote }, ECHELLE)
  const place = { x: 0, y: 0, l: cote, h: cote }
  if (dessin === 'triva') dessinerIconeTriva(ctx, place)
  else dessinerApp(ctx, place, dessin)
  canvas.className = 'y-app'
  return canvas
}

/** Les apps du Dock, sur l'iPad et le Mac. */
export const APPS_DU_DOCK = [DOCK[1], DOCK[2], APPS[0].dessiner, APPS[4].dessiner, APPS[1].dessiner, DOCK[3]] as const

const IPAD = { largeur: 1032, hauteur: 1376, cote: 76, x: 110, y: 110, pas: 184, nom: 15 } as const

/** L'accueil de l'iPad : le même fond et les mêmes apps que l'iPhone. */
export function creerAccueilIpad(): HTMLCanvasElement {
  const { canvas, ctx } = preparerSurface(IPAD, 1)
  ctx.drawImage(creerFondFlou(IPAD), 0, 0, IPAD.largeur, IPAD.hauteur)
  APPS.slice(0, 5).forEach(({ nom, dessiner }, i) => {
    const place = { x: IPAD.x + i * IPAD.pas, y: IPAD.y, l: IPAD.cote, h: IPAD.cote }
    // Les dessins sont faits pour 64 points.
    ctx.save()
    ctx.translate(place.x, place.y)
    ctx.scale(IPAD.cote / 64, IPAD.cote / 64)
    dessinerApp(ctx, { x: 0, y: 0, l: 64, h: 64 }, dessiner)
    ctx.restore()
    ecrire(ctx, [], nom, { fonte: police(IPAD.nom, 500), couleur: '#fff', interligne: 20 },
      { x: place.x + place.l / 2, y: place.y + place.h + 8, largeurMax: IPAD.pas, aligne: 'centre' })
  })
  return canvas
}

/** Le verre du Dock, dessiné à sa taille. */
export function creerVerreDock(taille: Taille, rayon: number): HTMLCanvasElement {
  const { canvas, ctx } = preparerSurface(taille, ECHELLE)
  const cadre = { x: 1, y: 1, l: taille.largeur - 2, h: taille.hauteur - 2 }
  verreClair(ctx, cadre, formeContinue(cadre, rayon))
  return canvas
}
