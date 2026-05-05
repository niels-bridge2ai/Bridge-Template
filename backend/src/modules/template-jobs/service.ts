import { JsonFileDataSource } from '../../core/data/JsonFileDataSource.js'
import type { Job } from './types.js'

const source = new JsonFileDataSource<Job>('jobs.json')

export const jobsService = {
  list: () => source.list(),
  get: (id: string) => source.get(id)
}
