import { defineStore } from 'pinia'
import { ref } from 'vue'

export interface Kpis {
  asOf: string
  horizonDays: number
  daysOfSupply: number
  inventoryTurnover: number
  avgDaysToSell: number
  stockOuts: number
  serviceLevel: number
  averageInventoryUsd: number
  holdingCostUsd: number
  stockoutTimeline: { date: string; partsNegative: number }[]
  inventoryValueOverTime: { date: string; valueUsd: number }[]
}

export const useInventoryDashboardStore = defineStore('inventory-dashboard', () => {
  const kpis = ref<Kpis | null>(null)
  const loading = ref(false)
  const error = ref<string | null>(null)

  async function fetchKpis() {
    loading.value = true
    error.value = null
    try {
      const res = await fetch('/api/inventory/kpis?days=60')
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      kpis.value = await res.json()
    } catch (e) {
      error.value = e instanceof Error ? e.message : String(e)
    } finally {
      loading.value = false
    }
  }
  return { kpis, loading, error, fetchKpis }
})
