/// <reference types="vitest/config" />
import { defineConfig, type Plugin } from 'vite'
import vue from '@vitejs/plugin-vue'
import path from 'path'
import { readFileSync, writeFileSync } from 'node:fs'
import { PAGES, pageHtml } from './src/router/pages'

// After the build, a copy of index.html per page (about-josh.html, ...) with
// that page's title, description and URLs in its <head>, so shared links
// preview the right page. Netlify serves /about-josh from about-josh.html,
// then the app starts as usual.
function pagePreviews(): Plugin {
  let outDir = 'dist'
  return {
    name: 'page-previews',
    apply: 'build',
    configResolved(config) {
      outDir = path.resolve(config.root, config.build.outDir)
    },
    closeBundle() {
      const html = readFileSync(path.join(outDir, 'index.html'), 'utf8')
      for (const [route, meta] of Object.entries(PAGES)) {
        if (route === '/') continue
        writeFileSync(path.join(outDir, `${route.slice(1)}.html`), pageHtml(html, route, meta))
      }
    },
  }
}

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [vue(), pagePreviews()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  test: {
    environment: 'happy-dom',
  },
})
