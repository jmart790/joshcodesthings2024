import { createApp } from 'vue'
import App from './App.vue'
import router from './router'
import './styles/breakpoints.css'
import './styles/cute-frame.css'
import './styles/beam.css'

// Mount once the fonts are in, so intro animations never play in a fallback
// font. Capped so a slow or blocked font server can't hold the site hostage.
const FONT_WAIT_MS = 2500
const fontsReady = Promise.all(
  ['16px "Press Start 2P"', '16px Saira', 'italic 900 16px Saira'].map((font) => document.fonts.load(font))
)

// The router starts loading the first page's code as soon as it's installed,
// so that happens alongside the fonts rather than after them.
const app = createApp(App).use(router)
Promise.all([Promise.race([fontsReady, new Promise((resolve) => setTimeout(resolve, FONT_WAIT_MS))]).catch(() => {}), router.isReady()])
  .catch(() => {})
  .then(() => app.mount('#app'))
