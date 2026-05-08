import { defineStore } from 'pinia'
import { computed, ref } from 'vue'

export interface DailyPoint {
  date: string
  inflow: number
  outflow: number
  runningBalance: number
}
export interface PartProjection {
  partNum: string
  qoh: number
  unitPrice: number
  uom: string
  targetMin: number
  targetMax: number
  expectedMin: number
  expectedMax: number
  series: DailyPoint[]
}
export interface ContributorRow {
  partNum: string
  source: 'JB' | 'PO' | 'SO'
  sourceFile: string
  firm: boolean
  released: boolean
  dueDate: string
  qty: number
  uom: string
}
export interface Selection {
  partNum: string
  date: string
  point: DailyPoint
  projection: PartProjection
}

export const useInventoryStore = defineStore('inventory-3d', () => {
  const projections = ref<PartProjection[]>([])
  const loading = ref(false)
  const error = ref<string | null>(null)
  const selection = ref<Selection | null>(null)
  const contributors = ref<ContributorRow[]>([])
  const contributorsLoading = ref(false)
  const showActualSlice = ref(true)
  const showExpectedSlice = ref(true)
  const horizonDays = ref(60)

  const dates = computed(() => projections.value[0]?.series.map((s) => s.date) ?? [])

  async function fetchProjection() {
    loading.value = true
    error.value = null
    try {
      const res = await fetch(`/api/inventory/projection?days=${horizonDays.value}`)
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      projections.value = await res.json()
    } catch (e) {
      error.value = e instanceof Error ? e.message : String(e)
    } finally {
      loading.value = false
    }
  }

  async function select(s: Selection | null) {
    selection.value = s
    contributors.value = []
    if (!s) return
    contributorsLoading.value = true
    try {
      const url = `/api/inventory/contributors?part=${encodeURIComponent(s.partNum)}&date=${s.date}`
      const res = await fetch(url)
      contributors.value = res.ok ? await res.json() : []
    } finally {
      contributorsLoading.value = false
    }
  }

  return {
    projections, loading, error, selection, contributors, contributorsLoading,
    showActualSlice, showExpectedSlice, horizonDays, dates,
    fetchProjection, select
  }
})
