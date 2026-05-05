import { defineStore } from 'pinia'
import { ref } from 'vue'

export interface ProductionSnapshot {
  id: string
  kpis: { label: string; value: string | number; delta: string }[]
  throughput: { labels: string[]; datasets: { label: string; data: number[] }[] }
  byResourceGroup: { labels: string[]; datasets: { label: string; data: number[] }[] }
  recentEvents: { ts: string; level: string; message: string }[]
}

export const useDashboardStore = defineStore('dashboard', () => {
  const snapshot = ref<ProductionSnapshot | null>(null)
  const loading = ref(false)
  const error = ref<string | null>(null)

  async function fetchSnapshot() {
    loading.value = true
    error.value = null
    try {
      const res = await fetch('/api/production-status')
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      snapshot.value = await res.json()
    } catch (e) {
      error.value = e instanceof Error ? e.message : String(e)
    } finally {
      loading.value = false
    }
  }

  return { snapshot, loading, error, fetchSnapshot }
})
