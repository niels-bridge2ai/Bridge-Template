import { Router } from 'express'
import { sceneService } from './service.js'

const router = Router()

router.get('/', async (_req, res, next) => {
  try {
    res.json(await sceneService.list())
  } catch (err) {
    next(err)
  }
})

router.get('/:id', async (req, res, next) => {
  try {
    const obj = await sceneService.get(req.params.id)
    if (!obj) return res.status(404).json({ error: 'not_found' })
    res.json(obj)
  } catch (err) {
    next(err)
  }
})

export default router
