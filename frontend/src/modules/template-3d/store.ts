import { defineStore } from 'pinia'
import { ref } from 'vue'

export interface SceneObject {
  id: string
  label: string
  type: string
  position: [number, number, number]
  color: string
}

export const useSceneStore = defineStore('scene', () => {
  const objects = ref<SceneObject[]>([])
  const selected = ref<SceneObject | null>(null)
  const loading = ref(false)
  const error = ref<string | null>(null)

  async function fetchScene() {
    loading.value = true
    error.value = null
    try {
      const res = await fetch('/api/scene')
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      objects.value = await res.json()
    } catch (e) {
      error.value = e instanceof Error ? e.message : String(e)
    } finally {
      loading.value = false
    }
  }

  function select(obj: SceneObject | null) { selected.value = obj }

  return { objects, selected, loading, error, fetchScene, select }
})
