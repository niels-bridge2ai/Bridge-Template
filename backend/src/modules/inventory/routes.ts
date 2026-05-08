import { Router } from 'express'
import { inventoryService } from './service.js'

const router = Router()

router.get('/parts', async (_req, res, next) => {
  try { res.json(await inventoryService.parts()) } catch (e) { next(e) }
})

router.get('/projection', async (req, res, next) => {
  try {
    const days = Number(req.query.days ?? 60)
    res.json(await inventoryService.projection(days))
  } catch (e) { next(e) }
})

router.get('/contributors', async (req, res, next) => {
  try {
    const part = String(req.query.part ?? '')
    const date = String(req.query.date ?? '')
    if (!part || !date) return res.status(400).json({ error: 'missing_part_or_date' })
    res.json(await inventoryService.contributors(part, date))
  } catch (e) { next(e) }
})

router.get('/kpis', async (req, res, next) => {
  try {
    const days = Number(req.query.days ?? 60)
    res.json(await inventoryService.kpis(days))
  } catch (e) { next(e) }
})

export default router
