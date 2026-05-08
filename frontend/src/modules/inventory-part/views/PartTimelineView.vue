<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { Line } from 'vue-chartjs'
import {
  Chart as ChartJS, Title, Tooltip, Legend, BarElement, CategoryScale,
  LinearScale, LineElement, PointElement, Filler
} from 'chart.js'

ChartJS.register(Title, Tooltip, Legend, BarElement, CategoryScale, LinearScale, LineElement, PointElement, Filler)

interface DailyPoint { date: string; inflow: number; outflow: number; runningBalance: number }
interface PartProjection {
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

const projections = ref<PartProjection[]>([])
const selectedPart = ref<string>('')
const loading = ref(false)
const error = ref<string | null>(null)

const STEEL = '#5e6977'
const PRIMARY = '#133164'
const RED = '#d7263d'
const BLUE = '#1d4ed8'

async function fetchAll() {
  loading.value = true
  error.value = null
  try {
    const res = await fetch('/api/inventory/projection?days=60')
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    projections.value = await res.json()
    if (!selectedPart.value && projections.value[0]) selectedPart.value = projections.value[0].partNum
  } catch (e) {
    error.value = e instanceof Error ? e.message : String(e)
  } finally {
    loading.value = false
  }
}

const current = computed<PartProjection | null>(() => projections.value.find((p) => p.partNum === selectedPart.value) ?? null)

function fmtShortDate(iso: string): string {
  const d = new Date(iso)
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}
function fmtNum(n: number, digits = 0): string { return n.toLocaleString(undefined, { maximumFractionDigits: digits }) }

const chartData = computed(() => {
  const p = current.value
  if (!p) return { labels: [], datasets: [] }
  const labels = p.series.map((s) => fmtShortDate(s.date))
  const balanceLine = p.series.map((s) => s.runningBalance)
  const tMin = labels.map(() => p.targetMin)
  const tMax = labels.map(() => p.targetMax)
  const eMin = labels.map(() => p.expectedMin)
  const eMax = labels.map(() => p.expectedMax)
  return {
    labels,
    datasets: [
      {
        label: 'Target band',
        data: tMax,
        borderColor: 'transparent',
        backgroundColor: 'rgba(215,38,61,0.06)',
        fill: { target: { value: p.targetMin } },
        pointRadius: 0,
        order: 5
      },
      { label: 'Running balance', data: balanceLine, borderColor: PRIMARY, backgroundColor: 'rgba(19,49,100,0.10)', fill: false, tension: 0.3, borderWidth: 2.5, pointRadius: 0, pointHoverRadius: 4, order: 1 },
      { label: 'Target Min', data: tMin, borderColor: RED, borderDash: [6, 4], borderWidth: 1.5, fill: false, pointRadius: 0, order: 2 },
      { label: 'Target Max', data: tMax, borderColor: RED, borderDash: [6, 4], borderWidth: 1.5, fill: false, pointRadius: 0, order: 2 },
      { label: 'Expected Min', data: eMin, borderColor: BLUE, borderDash: [2, 4], borderWidth: 1.5, fill: false, pointRadius: 0, order: 3 },
      { label: 'Expected Max', data: eMax, borderColor: BLUE, borderDash: [2, 4], borderWidth: 1.5, fill: false, pointRadius: 0, order: 3 }
    ]
  }
})

const chartOptions = computed(() => ({
  responsive: true,
  maintainAspectRatio: false,
  interaction: { mode: 'index' as const, intersect: false },
  plugins: {
    legend: {
      display: true,
      position: 'bottom' as const,
      labels: {
        color: STEEL,
        font: { family: 'Inter', size: 11, weight: 500 },
        boxWidth: 14,
        boxHeight: 2,
        usePointStyle: false,
        filter: (item: { text?: string }) => item.text !== 'Target band'
      }
    },
    tooltip: {
      backgroundColor: '#0f1c33',
      padding: 10,
      cornerRadius: 6,
      callbacks: {
        title: (items: { dataIndex: number }[]) => {
          const idx = items[0]?.dataIndex ?? 0
          const series = current.value?.series[idx]
          return series ? series.date : ''
        },
        afterBody: (items: { dataIndex: number }[]) => {
          const idx = items[0]?.dataIndex ?? 0
          const s = current.value?.series[idx]
          if (!s) return []
          const lines: string[] = []
          if (s.inflow > 0) lines.push(`+${fmtNum(s.inflow)} inflow`)
          if (s.outflow > 0) lines.push(`-${fmtNum(s.outflow)} outflow`)
          if (!lines.length) lines.push('no movement')
          return lines
        }
      }
    }
  },
  scales: {
    x: { grid: { color: 'rgba(15,28,51,0.05)' }, ticks: { color: STEEL, font: { family: 'Inter', size: 10 }, maxRotation: 0, autoSkip: true, maxTicksLimit: 12 } },
    y: { grid: { color: 'rgba(15,28,51,0.05)' }, ticks: { color: STEEL, font: { family: 'Inter', size: 11 } }, beginAtZero: false, title: { display: true, text: 'On-hand inventory', color: STEEL, font: { family: 'Inter', size: 11, weight: 600 } } }
  }
}))

watch(selectedPart, () => { /* reactive update via current */ })
onMounted(fetchAll)
</script>

<template>
  <div class="part-page">
    <header class="topbar">
      <div class="title-block">
        <h2>Part Timeline</h2>
        <p class="subtitle">Drill into a single part's projected balance</p>
      </div>
      <div class="actions">
        <label class="picker">
          <span>Part</span>
          <select v-model="selectedPart" :disabled="loading">
            <option v-for="p in projections" :key="p.partNum" :value="p.partNum">{{ p.partNum }}</option>
          </select>
        </label>
        <button class="btn btn-outline" @click="fetchAll" :disabled="loading">
          <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M14 8a6 6 0 1 1-1.76-4.24"/><polyline points="14 2 14 6 10 6"/>
          </svg>
          Refresh
        </button>
      </div>
    </header>

    <div v-if="loading" class="status-bar">Loading…</div>
    <div v-else-if="error" class="status-bar is-error">Error: {{ error }}</div>

    <template v-else-if="current">
      <section class="stats">
        <div class="stat"><span class="stat-label">Opening QOH</span><strong class="tabular-nums">{{ fmtNum(current.qoh) }} {{ current.uom }}</strong></div>
        <div class="stat red"><span class="stat-label">Target Min / Max</span><strong class="tabular-nums">{{ fmtNum(current.targetMin) }} – {{ fmtNum(current.targetMax) }}</strong></div>
        <div class="stat blue"><span class="stat-label">Expected Min / Max</span><strong class="tabular-nums">{{ fmtNum(current.expectedMin) }} – {{ fmtNum(current.expectedMax) }}</strong></div>
        <div class="stat"><span class="stat-label">Unit Price</span><strong class="tabular-nums">${{ current.unitPrice.toFixed(2) }}</strong></div>
      </section>

      <section class="chart-card">
        <header>
          <h3>Running balance · {{ current.partNum }}</h3>
          <span class="chart-meta">60-day projection</span>
        </header>
        <div class="chart-body"><Line :data="chartData" :options="chartOptions" /></div>
      </section>
    </template>
  </div>
</template>

<style lang="scss" scoped>
.part-page { display: flex; flex-direction: column; gap: 1.25rem; }

.topbar {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  gap: 1rem;
  flex-wrap: wrap;
}
.title-block h2 {
  font-size: 1.5rem;
  font-weight: 700;
  color: var(--bridge-text);
  letter-spacing: -0.01em;
}
.subtitle { font-size: 0.8125rem; color: var(--bridge-text-muted); margin-top: 2px; }
.actions { display: flex; gap: 12px; align-items: center; }

.picker {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 0.8125rem;
  font-weight: 600;
  color: var(--bridge-text-muted);
}
.picker select {
  font-family: var(--bridge-font);
  font-size: 0.875rem;
  font-weight: 600;
  padding: 6px 10px;
  border-radius: var(--bridge-radius-sm);
  border: 1px solid var(--bridge-border-strong);
  background: #fff;
  color: var(--bridge-text);
  min-width: 140px;
}
.picker select:focus-visible { outline: 2px solid var(--bridge-primary); outline-offset: 2px; }

.status-bar {
  padding: 12px 16px;
  border-radius: var(--bridge-radius-md);
  background: var(--bridge-surface-subtle);
  font-size: 0.875rem;
  color: var(--bridge-text-muted);
  &.is-error { background: #fdecef; color: var(--bridge-error); }
}

.stats {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 12px;
}
.stat {
  background: #fff;
  padding: 12px 16px;
  border-radius: var(--bridge-radius-md);
  border: 1px solid var(--bridge-border);
  border-left: 3px solid var(--bridge-border-strong);
  display: flex;
  flex-direction: column;
  gap: 2px;
  &.red { border-left-color: var(--bridge-error); }
  &.blue { border-left-color: var(--bridge-primary); }
}
.stat-label {
  font-size: 0.6875rem;
  font-weight: 600;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--bridge-text-muted);
}
.stat strong { font-size: 1rem; font-weight: 700; color: var(--bridge-text); }

.chart-card {
  background: #fff;
  border: 1px solid var(--bridge-border);
  border-radius: var(--bridge-radius-md);
  box-shadow: var(--bridge-elev-1);
  overflow: hidden;
}
.chart-card header {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  padding: 12px 16px;
  border-bottom: 1px solid var(--bridge-border);
  h3 { font-size: 0.875rem; font-weight: 600; color: var(--bridge-text); }
}
.chart-meta { font-size: 0.75rem; color: var(--bridge-text-muted); text-transform: uppercase; letter-spacing: 0.04em; }
.chart-body { padding: 12px 16px 20px; height: 420px; }
</style>
