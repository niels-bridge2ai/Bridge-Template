import { describe, it, expect } from 'vitest'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { JsonFileDataSource } from '../src/core/data/JsonFileDataSource.js'

interface Widget { id: string; name: string }

const fixturesDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), 'fixtures')

describe('JsonFileDataSource.list', () => {
  it('returns all records from the JSON file', async () => {
    const ds = new JsonFileDataSource<Widget>('widgets.json', fixturesDir)
    const all = await ds.list()
    expect(all).toHaveLength(2)
    expect(all[0].id).toBe('w1')
  })
})
