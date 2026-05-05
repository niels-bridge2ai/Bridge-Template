import { Router } from 'express'
import { productionStatusService } from './service.js'

const router = Router()

router.get('/', async (_req, res, next) => {
  try {
    const snapshot = await productionStatusService.current()
    if (!snapshot) return res.status(404).json({ error: 'no_snapshot' })
    res.json(snapshot)
  } catch (err) {
    next(err)
  }
})

export default router
