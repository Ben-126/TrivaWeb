import { creerSvg } from './dom'

interface Trace {
  readonly trait?: string
  readonly aplat?: string
}

const CADRE = 'M4.5 5h15A2.500 2.500 0 0 1 22 7.500v9a2.500 2.500 0 0 1-2.500 2.500h-15A2.500 2.500 0 0 1 2 16.500v-9A2.500 2.500 0 0 1 4.500 5z'

/** Icônes de l'iPad et du Mac que le film n'a pas, dans un carré de 24, relevées sur les captures de l'app. */
const TRACES = {
  panneau: { trait: 'M6 4h12a4 4 0 0 1 4 4v8a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V8a4 4 0 0 1 4-4zM9 4v16M4.800 8h1.700M4.800 11h1.700' },
  image: { trait: CADRE, aplat: 'M3 18l5-6 4 4 3-3 6 5zM15 8.500a1.500 1.500 0 1 1 0 3 1.500 1.500 0 1 1 0-3z' },
  video: { trait: CADRE, aplat: 'M10 8.500l6 3.500-6 3.500z' },
  changer: { trait: 'M5 10.500a7.200 7.200 0 0 1 13.500-1.800M19 13.500a7.200 7.200 0 0 1-13.500 1.800M20.500 7l-1.800 3-3-1.800M3.500 17l1.800-3 3 1.800' },
  // hand.draw : la poignée « glisser la réponse » (AnswerDragViews.swift), un index levé et son mouvement.
  glisser: { trait: 'M10.500 13.500V6.500a1.600 1.600 0 0 1 3.200 0V12l4.600 1.100a2.200 2.200 0 0 1 1.700 2.400l-.6 4a2.600 2.600 0 0 1-2.600 2.200h-3.600a3 3 0 0 1-2.300-1.100l-4-5a1.500 1.500 0 0 1 2.300-1.900l1.300 1.400M3.500 9.500a8.500 8.500 0 0 1 4-6.500' },
  journal: { trait: 'M8.500 3.500h11A2.500 2.500 0 0 1 22 6v12a2.500 2.500 0 0 1-2.500 2.500h-15A2.500 2.500 0 0 1 2 18v-7a1.500 1.500 0 0 1 1.500-1.500H6M6 18V6a2.500 2.500 0 0 1 2.500-2.500M10 7.500h8M16 11.500h2M16 15.500h2', aplat: 'M10.500 11h2.500a1 1 0 0 1 1 1v3a1 1 0 0 1-1 1h-2.500a1 1 0 0 1-1-1v-3a1 1 0 0 1 1-1z' },
  horloge: { trait: 'M12 2a10 10 0 1 1 0 20 10 10 0 1 1 0-20zM12 6v6.500H7' },
  engrenage: { trait: 'M12 4.800a7.200 7.200 0 1 1 0 14.400 7.200 7.200 0 1 1 0-14.400zM12 9a3 3 0 1 1 0 6 3 3 0 1 1 0-6zM12 4.500V2M12 22v-2.500M4.500 12H2M22 12h-2.500M6.700 6.700L4.900 4.900M19.100 19.100l-1.800-1.800M6.700 17.300l-1.800 1.800M19.100 4.900l-1.800 1.800' },
  revoir: { trait: 'M4 12a8 8 0 1 0 2.600-5.900L4 8.500M4 3.800v4.700h4.700' },
  cle: { aplat: 'M12.400 14.500A6 6 0 1 1 12.400 9.500H21.500L24 12l-2.500 2.500-2-1.700-2 1.700-2-1.700-1.500 1.700zM5 10.200a1.800 1.800 0 1 0 0 3.600 1.800 1.800 0 1 0 0-3.600z' },
} as const satisfies Record<string, Trace>

/** Le logo de GitHub, tel que GitHub le fournit pour les liens vers un dépôt (Octicons, licence MIT). */
const GITHUB = 'M8 0c4.42 0 8 3.58 8 8a8.013 8.013 0 0 1-5.45 7.59c-.4.08-.55-.17-.55-.38 0-.27.01-1.13.01-2.2 0-.75-.25-1.23-.54-1.48 1.78-.2 3.65-.88 3.65-3.95 0-.88-.31-1.59-.82-2.15.08-.2.36-1.02-.08-2.12 0 0-.67-.22-2.2.82-.64-.18-1.32-.27-2-.27-.68 0-1.36.09-2 .27-1.53-1.03-2.2-.82-2.2-.82-.44 1.1-.16 1.92-.08 2.12-.51.56-.82 1.28-.82 2.15 0 3.06 1.86 3.75 3.64 3.95-.23.2-.44.55-.51 1.07-.46.21-1.61.55-2.33-.66-.15-.24-.6-.83-1.23-.82-.67.01-.27.38.01.53.34.19.73.9.82 1.13.16.45.68 1.31 2.69.94 0 .67.01 1.3.01 1.49 0 .21-.15.45-.55.38A7.995 7.995 0 0 1 0 8c0-4.42 3.58-8 8-8Z'

export const creerLogoGithub = (): SVGSVGElement =>
  creerSvg('svg', { classe: 's-icone', attributs: { viewBox: '0 0 16 16', 'aria-hidden': 'true' } },
    creerSvg('path', { attributs: { d: GITHUB, fill: 'currentColor' } }))

export function creerIconeTrait(nom: keyof typeof TRACES): SVGSVGElement {
  const { trait, aplat }: Trace = TRACES[nom]
  const icone = creerSvg('svg', { classe: 's-icone', attributs: { viewBox: '0 0 24 24', 'aria-hidden': 'true' } })
  if (trait) {
    icone.append(creerSvg('path', { attributs: {
      d: trait, fill: 'none', stroke: 'currentColor', 'stroke-width': '1.7', 'stroke-linecap': 'round', 'stroke-linejoin': 'round',
    } }))
  }
  if (aplat) icone.append(creerSvg('path', { attributs: { d: aplat, fill: 'currentColor', 'fill-rule': 'evenodd' } }))
  return icone
}
