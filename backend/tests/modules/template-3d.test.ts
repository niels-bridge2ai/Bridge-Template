import { describe, it, expect } from 'vitest'
import request from 'supertest'
import express from 'express'
import sceneRouter from '../../src/modules/template-3d/routes.js'

describe('template-3d routes', () => {
  const app = express()
  app.use('/api/scene', sceneRouter)

  it('GET /api/scene returns the object list', async () => {
    const res = await request(app).get('/api/scene')
    expect(res.status).toBe(200)
    expect(Array.isArray(res.body)).toBe(true)
    expect(res.body.length).toBeGreaterThan(0)
    expect(res.body[0]).toHaveProperty('position')
  })

  it('GET /api/scene/:id returns one object', async () => {
    const res = await request(app).get('/api/scene/s-1')
    expect(res.status).toBe(200)
    expect(res.body.id).toBe('s-1')
  })
})
