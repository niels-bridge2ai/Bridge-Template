export interface ChartSeries {
  label: string
  data: number[]
}

export interface ChartData {
  labels: string[]
  datasets: ChartSeries[]
}

export interface ProductionSnapshot {
  id: string
  kpis: { label: string; value: string | number; delta: string }[]
  throughput: ChartData
  byResourceGroup: ChartData
  recentEvents: { ts: string; level: 'info' | 'warn' | 'error'; message: string }[]
}
