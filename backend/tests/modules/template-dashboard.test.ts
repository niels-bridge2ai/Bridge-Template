import { describe, it, expect } from 'vitest'
import request from 'supertest'
import express from 'express'
import dashboardRouter from '../../src/modules/template-dashboard/routes.js'

describe('template-dashboard routes', () => {
  const app = express()
  app.use('/api/production-status', dashboardRouter)

  it('GET /api/production-status returns the current snapshot', async () => {
    const res = await request(app).get('/api/production-status')
    expect(res.status).toBe(200)
    expect(res.body).toHaveProperty('kpis')
    expect(res.body).toHaveProperty('throughput')
    expect(res.body).toHaveProperty('byResourceGroup')
  })
})
