import { resolve } from 'path'
import { defineConfig } from 'vite'

export default defineConfig({
  build: {
    rollupOptions: {
      input: {
        main: resolve(import.meta.dirname, 'index.html'),
        agentesIa: resolve(import.meta.dirname, 'pages/agentes-ia.html'),
        automacao: resolve(import.meta.dirname, 'pages/automacao.html'),
        integracao: resolve(import.meta.dirname, 'pages/integracao.html'),
        landingPages: resolve(import.meta.dirname, 'pages/landing-pages.html'),
        baseConhecimento: resolve(import.meta.dirname, 'pages/base-conhecimento.html'),
        saas: resolve(import.meta.dirname, 'pages/saas.html'),
      }
    }
  }
})
