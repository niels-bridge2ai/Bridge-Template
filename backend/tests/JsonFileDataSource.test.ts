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

describe('JsonFileDataSource.get', () => {
  it('returns the record matching id', async () => {
    const ds = new JsonFileDataSource<Widget>('widgets.json', fixturesDir)
    const w = await ds.get('w2')
    expect(w?.name).toBe('Widget Two')
  })

  it('returns null when id is not found', async () => {
    const ds = new JsonFileDataSource<Widget>('widgets.json', fixturesDir)
    expect(await ds.get('missing')).toBeNull()
  })
})

describe('JsonFileDataSource error cases', () => {
  it('throws a clear error when file is missing', async () => {
    const ds = new JsonFileDataSource<Widget>('does-not-exist.json', fixturesDir)
    await expect(ds.list()).rejects.toThrow()
  })

  it('throws a clear error when file is not an array', async () => {
    const ds = new JsonFileDataSource<Widget>('not-array.json', fixturesDir)
    await expect(ds.list()).rejects.toThrow(/Expected array/)
  })
})
