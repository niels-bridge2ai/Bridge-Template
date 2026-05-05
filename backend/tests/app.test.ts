import { describe, it, expect } from 'vitest'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import request from 'supertest'
import { createApp } from '../src/index.js'

const fixturesDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), 'fixtures/modules')

describe('app', () => {
  it('GET /health returns ok', async () => {
    const app = await createApp({ modulesDir: fixturesDir })
    const res = await request(app).get('/health')
    expect(res.status).toBe(200)
  })

  it('GET /api/_modules lists registered modules', async () => {
    const app = await createApp({ modulesDir: fixturesDir })
    const res = await request(app).get('/api/_modules')
    expect(res.status).toBe(200)
    expect(res.body).toEqual([{ name: 'example', basePath: '/api/example' }])
  })

  it('mounts module routes at basePath', async () => {
    const app = await createApp({ modulesDir: fixturesDir })
    const res = await request(app).get('/api/example/')
    expect(res.status).toBe(200)
    expect(res.body).toEqual({ ok: true })
  })
})
