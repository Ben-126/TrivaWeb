// Couleurs : DESIGN.md et triva_logos/ de TrivaApp. Fond et sol : IDEES.md, section 3.
export const COULEURS = {
  fond: '#ffffff',
  sol: '#f2f2f4',
  ombreSol: '#e6e6e9',
  noir: '#000000',
  tranche: '#1c1c1e',
  trait: '#ffffff',
  bleuClair: '#007AFF',
  refletClair: '#7FB8FF',
  bleuSombre: '#0A84FF',
  refletSombre: '#5AAAFF',
} as const

// Unité du monde : 1 = 1 mm de l'iPhone 18 Pro.
// Source : https://www.apple.com/iphone-18-pro/specs/ (71,9 x 150,0 x 8,75 mm).
export const PORTE = { largeur: 71.9, hauteur: 150, epaisseur: 8.75 } as const

/** Ordre de dessin : la question passe devant la porte, la loupe devant la question. */
export const ORDRE = { sol: 0, ombre: 1, cadre: 2, ouverture: 3, dedans: 4, trait: 5, question: 10, loupe: 20 } as const

export const POLICE = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif'
