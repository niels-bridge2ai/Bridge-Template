import { JsonFileDataSource } from '../../core/data/JsonFileDataSource.js'
import type { SceneObject } from './types.js'

const source = new JsonFileDataSource<SceneObject>('scene.json')

export const sceneService = {
  list: () => source.list(),
  get: (id: string) => source.get(id)
}
