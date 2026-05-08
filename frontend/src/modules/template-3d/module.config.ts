import type { FrontendModuleConfig } from '../../core/types.js'
import SceneView from './views/SceneView.vue'

export const config: FrontendModuleConfig = {
  name: 'template-3d',
  route: '/templates/3d',
  view: SceneView,
  menu: { group: 'Templates', label: '3D View (with detail panel)', icon: '/icons/optimization.svg' }
}
