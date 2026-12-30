import { defineConfig, type Plugin } from 'vite'

const FILM = '/src/film/film.ts'

/** Le film se télécharge dès la lecture de la page, sans attendre que le premier script le demande. Rien pour ceux qui réduisent les animations. */
const prechargerFilm: Plugin = {
  name: 'precharger-film',
  transformIndexHtml: {
    order: 'post',
    handler(_, { bundle = {}, path }) {
      if (path !== '/index.html') return []
      const morceaux = Object.values(bundle).filter((morceau) => morceau.type === 'chunk')
      const film = morceaux.find(({ facadeModuleId }) => facadeModuleId?.endsWith(FILM))
      return film ? [film.fileName, ...film.imports].map((nom) => ({
        tag: 'link', injectTo: 'head' as const,
        attrs: { rel: 'modulepreload', crossorigin: '', href: `/${nom}`, media: '(prefers-reduced-motion: no-preference)' },
      })) : []
    },
  },
}

export default defineConfig({
  plugins: [prechargerFilm],
  build: {
    rolldownOptions: {
      input: ['index.html', '404.html', 'mentions-legales/index.html', 'confidentialite/index.html', 'credits/index.html'],
      output: { comments: { legal: true } }, // GSAP et Three.js demandent de garder leur notice dans les fichiers publiés
    },
  },
})
