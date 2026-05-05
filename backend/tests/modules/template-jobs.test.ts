import { describe, it, expect } from 'vitest'
import request from 'supertest'
import express from 'express'
import jobsRouter from '../../src/modules/template-jobs/routes.js'

describe('template-jobs routes', () => {
  const app = express()
  app.use('/api/jobs', jobsRouter)

  it('GET /api/jobs returns the list', async () => {
    const res = await request(app).get('/api/jobs')
    expect(res.status).toBe(200)
    expect(Array.isArray(res.body)).toBe(true)
    expect(res.body.length).toBeGreaterThan(0)
    expect(res.body[0]).toHaveProperty('id')
  })

  it('GET /api/jobs/:id returns one job', async () => {
    const res = await request(app).get('/api/jobs/j-1001')
    expect(res.status).toBe(200)
    expect(res.body.id).toBe('j-1001')
  })

  it('GET /api/jobs/:id returns 404 for unknown id', async () => {
    const res = await request(app).get('/api/jobs/missing')
    expect(res.status).toBe(404)
  })
})
