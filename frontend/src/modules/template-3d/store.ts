import { defineStore } from 'pinia'
import { computed, ref } from 'vue'

export interface SceneObject {
  id: string
  sampleId: string
  sampleLabel: string
  date: string
  value: number
  type: string
}

export const useSceneStore = defineStore('scene', () => {
  const objects = ref<SceneObject[]>([])
  const selected = ref<SceneObject | null>(null)
  const loading = ref(false)
  const error = ref<string | null>(null)

  const samples = computed(() => {
    const seen = new Map<string, { id: string; label: string }>()
    for (const o of objects.value) {
      if (!seen.has(o.sampleId)) seen.set(o.sampleId, { id: o.sampleId, label: o.sampleLabel })
    }
    return Array.from(seen.values())
  })

  const dates = computed(() => {
    const seen = new Set<string>()
    for (const o of objects.value) seen.add(o.date)
    return Array.from(seen).sort()
  })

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

  return { objects, selected, samples, dates, loading, error, fetchScene, select }
})
