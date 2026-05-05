import express, { Express } from 'express'
import cors from 'cors'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { loadModules } from './core/module-loader.js'

export interface CreateAppOptions {
  modulesDir?: string
}

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const DEFAULT_MODULES_DIR = path.join(__dirname, 'modules')

export async function createApp(options: CreateAppOptions = {}): Promise<Express> {
  const app = express()
  app.use(cors())
  app.use(express.json())

  app.get('/health', (_req, res) => res.json({ status: 'ok' }))

  const modulesDir = options.modulesDir ?? DEFAULT_MODULES_DIR
  const loaded = await loadModules(modulesDir)

  app.get('/api/_modules', (_req, res) => {
    res.json(loaded.map((m) => m.config))
  })

  for (const m of loaded) {
    app.use(m.config.basePath, m.router)
  }

  return app
}

const PORT = Number(process.env.BACKEND_PORT ?? 3000)

if (import.meta.url === `file://${process.argv[1]}`) {
  createApp().then((app) => {
    app.listen(PORT, () => {
      console.log(`[backend] listening on :${PORT}`)
    })
  })
}
