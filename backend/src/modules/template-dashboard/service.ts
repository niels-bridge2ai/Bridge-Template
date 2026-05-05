import { JsonFileDataSource } from '../../core/data/JsonFileDataSource.js'
import type { ProductionSnapshot } from './types.js'

const source = new JsonFileDataSource<ProductionSnapshot>('production-status.json')

export const productionStatusService = {
  current: async () => {
    const all = await source.list()
    return all[0] ?? null
  }
}
