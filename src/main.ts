import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import router from './router'
import './style.css'
import './commerce.css'
import './redesign.css'
import './ui-kit.css'
import './rayler-theme.css'
import './gsap-motion.css'
import './visual-redesign.css'
import './rayler-ui-v2.css'
import './rayler-cinematic.css'
import './home-world.css'
// Shared custom Rayler player skin for content-embedded videos.
import './components/media/rayler-player.css'
import { t } from './i18n'

const app = createApp(App)
app.config.globalProperties.$t = t
app.use(createPinia()).use(router).mount('#app')
