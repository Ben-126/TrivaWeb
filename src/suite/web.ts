import { chargerImage } from '../film/surfaces/medias'
import { creerPage, type Descripteur } from '../film/surfaces/pages'
import { PHOTOS } from '../film/surfaces/photos'
import { creer, type Partie } from './dom'

/** Le web de la scène : quelques pages du bazar du film, redessinées par le même code. De l'arrière vers l'avant. */
const PAGES: readonly Descripteur[] = [
  { type: 'site', index: 6, variante: 1 },
  { type: 'site', index: 2, variante: 0 },
  { type: 'site', index: 4, variante: 0 },
  { type: 'bonne', index: 1 },
]
const ECHELLE = 1.5 // pixels par point : les pages sont plus petites que dans le film
const PRES = '100% 0px'

/** Les photos arrivent quand on approche ; si l'une manque, sa place reste grise comme dans le film. */
async function illustrer(canvas: HTMLCanvasElement, page: Descripteur): Promise<void> {
  const { zones } = creerPage(page, ECHELLE, canvas)
  const noms = [...zones.manquantes]
  if (noms.length === 0) return
  const images = await Promise.all(noms.map(async (nom) => [nom, await chargerImage(PHOTOS[nom])] as const))
  creerPage(page, ECHELLE, canvas, Object.fromEntries(images))
}

export function creerWeb(): Partie {
  const toiles = PAGES.map((page) => ({ page, canvas: creer('canvas', { classe: 'm-page' }) }))
  const element = creer('div', { classe: 'm-web' }, ...toiles.map(({ canvas }) => canvas))
  const vue = new IntersectionObserver((entrees) => {
    if (!entrees.some(({ isIntersecting }) => isIntersecting)) return
    vue.disconnect()
    for (const { page, canvas } of toiles) {
      illustrer(canvas, page).catch((raison: unknown) => console.warn('Photo du web absente.', raison))
    }
  }, { rootMargin: PRES })
  vue.observe(element)
  return { element, detruire: () => vue.disconnect() }
}
