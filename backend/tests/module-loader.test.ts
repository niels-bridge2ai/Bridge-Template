import { describe, it, expect } from 'vitest'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { loadModules } from '../src/core/module-loader.js'

const fixturesDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), 'fixtures/modules')

describe('loadModules', () => {
  it('discovers modules and returns config + router', async () => {
    const loaded = await loadModules(fixturesDir)
    expect(loaded).toHaveLength(1)
    expect(loaded[0].config.name).toBe('example')
    expect(loaded[0].config.basePath).toBe('/api/example')
    expect(loaded[0].router).toBeDefined()
  })
})
