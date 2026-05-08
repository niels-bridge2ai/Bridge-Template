import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import './assets/global.scss'
import { loadModulesFromGlob } from './core/module-loader.js'
import { buildRouter } from './core/router.js'

const modules = loadModulesFromGlob()
const router = buildRouter(modules)

const app = createApp(App, { modules })
app.use(createPinia())
app.use(router)
app.mount('#app')
