import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { DataSource, Identifiable } from './DataSource.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
// Resolve `<repo>/data` from this file's location, regardless of cwd.
// Works in dev (src/core/data/) and prod (dist/core/data/).
const DEFAULT_DATA_DIR = path.resolve(__dirname, '..', '..', '..', '..', 'data')

export class JsonFileDataSource<T extends Identifiable> implements DataSource<T> {
  private readonly absolutePath: string

  constructor(filename: string, dataDir: string = DEFAULT_DATA_DIR) {
    this.absolutePath = path.join(dataDir, filename)
  }

  async list(): Promise<T[]> {
    const raw = await fs.readFile(this.absolutePath, 'utf8')
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) {
      throw new Error(`Expected array in ${this.absolutePath}, got ${typeof parsed}`)
    }
    return parsed as T[]
  }

  async get(id: string): Promise<T | null> {
    const all = await this.list()
    return all.find((r) => r.id === id) ?? null
  }
}
