export interface SceneObject {
  id: string
  label: string
  type: 'machine' | 'buffer' | 'output'
  position: [number, number, number]
  color: string
}
