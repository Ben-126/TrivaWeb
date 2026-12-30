import { BONNES_PAGES, MOTS, PHRASES_DU_FILM, POP_UPS, PUBS, QUESTIONS_FLOTTANTES, REPONSE, SITES } from './film/contenu'

/** Ce qui se passe à l'image, pour qui ne la voit pas. */
const RESUME = 'Un film qui avance en défilant\u00a0: une question, une loupe qui devient une clé, une porte immense, le bazar du web, le tri, la réponse. La porte était un iPhone, et tout parlait de Triva.'

/** Les mots du film, dans l'ordre. Ils sont dessinés dans la 3D : on les recopie pour les lecteurs d'écran. */
const TEXTES: readonly string[] = [
  RESUME,
  ...QUESTIONS_FLOTTANTES,
  MOTS.chercher, ...[...SITES, ...PUBS, ...POP_UPS].map(({ titre }) => titre),
  MOTS.trier, ...BONNES_PAGES.map(({ phrase }) => phrase),
  MOTS.repondre, ...REPONSE.phrases, ...REPONSE.sources.map(({ numero, nom, titre, domaine }) => `[${numero}] ${nom}\u00a0: ${titre}, ${domaine}`),
  PHRASES_DU_FILM.cle, PHRASES_DU_FILM.deverrouiller, PHRASES_DU_FILM.nom, PHRASES_DU_FILM.revelation,
]

export function ecrireRecit(place: HTMLElement): void {
  place.replaceChildren(...TEXTES.map((texte) => {
    const ligne = document.createElement('p')
    ligne.textContent = texte
    return ligne
  }))
}
