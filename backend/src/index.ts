import express, { Express } from 'express'
import cors from 'cors'

export function createApp(): Express {
  const app = express()
  app.use(cors())
  app.use(express.json())
  app.get('/health', (_req, res) => res.json({ status: 'ok' }))
  return app
}

const PORT = Number(process.env.BACKEND_PORT ?? 3000)

if (import.meta.url === `file://${process.argv[1]}`) {
  const app = createApp()
  app.listen(PORT, () => {
    console.log(`[backend] listening on :${PORT}`)
  })
}
