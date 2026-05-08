import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import type {
  PartMaster, ConsumptionRow, Source, PartProjection, DailyPoint, Kpis
} from './types.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const DATA_DIR = path.resolve(__dirname, '..', '..', '..', '..', 'data', 'demo')
const INV_FILE = path.join(DATA_DIR, 'Current_Inventory.csv')
const JC_FILE = path.join(DATA_DIR, 'Job_Consumption.csv')

const HOLDING_COST_RATE = 0.25 // 25% annual carry rate
const TODAY_OVERRIDE = '2026-05-08' // anchor for the demo

function parseCsv(text: string): Record<string, string>[] {
  const lines = text.replace(/\r\n/g, '\n').split('\n').filter(Boolean)
  if (lines.length === 0) return []
  const headers = lines[0].split(',')
  return lines.slice(1).map((line) => {
    const cells = line.split(',')
    const row: Record<string, string> = {}
    headers.forEach((h, i) => { row[h] = cells[i] ?? '' })
    return row
  })
}

function toDateOnly(iso: string): string {
  return iso.slice(0, 10)
}

function addDays(yyyymmdd: string, days: number): string {
  const d = new Date(yyyymmdd + 'T00:00:00Z')
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}

function eachDay(start: string, end: string): string[] {
  const out: string[] = []
  let cur = start
  while (cur <= end) {
    out.push(cur)
    cur = addDays(cur, 1)
  }
  return out
}

let cache: { parts: PartMaster[]; rows: ConsumptionRow[] } | null = null

async function loadAll() {
  if (cache) return cache
  const [invRaw, jcRaw] = await Promise.all([
    fs.readFile(INV_FILE, 'utf8'),
    fs.readFile(JC_FILE, 'utf8')
  ])
  const parts: PartMaster[] = parseCsv(invRaw).map((r) => ({
    partNum: r.PartWhse_PartNum,
    qoh: Number(r.Calculated_Qty),
    uom: r.Part_IUM,
    unitPrice: Number(r.UnitPrice),
    targetMin: Number(r.TargetMin),
    targetMax: Number(r.TargetMax)
  }))
  const rows: ConsumptionRow[] = parseCsv(jcRaw).map((r) => ({
    partNum: r.PartDtl_PartNum,
    typeCode: r.Part_TypeCode,
    source: r.Calculated_Source as Source,
    sourceFile: r.Calculated_SourceFile,
    firm: r.Calculated_Firm === 'true',
    released: r.Calculated_Released === 'true',
    dueDate: toDateOnly(r.PartDtl_DueDate),
    qty: Number(r.Calculated_Qty),
    uom: r.PartDtl_IUM
  }))
  cache = { parts, rows }
  return cache
}

function projectPart(part: PartMaster, rows: ConsumptionRow[], days: string[]): PartProjection {
  const byDay = new Map<string, { inflow: number; outflow: number }>()
  for (const d of days) byDay.set(d, { inflow: 0, outflow: 0 })

  for (const r of rows) {
    if (r.partNum !== part.partNum) continue
    const slot = byDay.get(r.dueDate)
    if (!slot) continue
    if (r.qty >= 0) slot.inflow += r.qty
    else slot.outflow += -r.qty
  }

  let bal = part.qoh
  let mn = bal
  let mx = bal
  const series: DailyPoint[] = days.map((date) => {
    const { inflow, outflow } = byDay.get(date)!
    bal = bal + inflow - outflow
    if (bal < mn) mn = bal
    if (bal > mx) mx = bal
    return { date, inflow, outflow, runningBalance: bal }
  })

  return {
    partNum: part.partNum,
    qoh: part.qoh,
    unitPrice: part.unitPrice,
    uom: part.uom,
    targetMin: part.targetMin,
    targetMax: part.targetMax,
    expectedMin: mn,
    expectedMax: mx,
    series
  }
}

export const inventoryService = {
  async parts(): Promise<PartMaster[]> {
    const { parts } = await loadAll()
    return parts
  },

  async projection(horizonDays = 60, asOf = TODAY_OVERRIDE): Promise<PartProjection[]> {
    const { parts, rows } = await loadAll()
    const days = eachDay(asOf, addDays(asOf, horizonDays - 1))
    return parts.map((p) => projectPart(p, rows, days))
  },

  async contributors(partNum: string, date: string): Promise<ConsumptionRow[]> {
    const { rows } = await loadAll()
    return rows
      .filter((r) => r.partNum === partNum && r.dueDate === date)
      .sort((a, b) => Math.abs(b.qty) - Math.abs(a.qty))
  },

  async kpis(horizonDays = 60, asOf = TODAY_OVERRIDE): Promise<Kpis> {
    const projections = await this.projection(horizonDays, asOf)
    const days = projections[0]?.series.map((s) => s.date) ?? []

    let totalDemand = 0
    let totalAvgInventoryUnits = 0
    let totalAvgInventoryUsd = 0
    let totalUnitsShort = 0
    const partsNegative = new Set<string>()
    const stockoutByDay = new Map<string, number>()
    const valueByDay = new Map<string, number>()
    const dosPerPart: number[] = []

    for (const d of days) {
      stockoutByDay.set(d, 0)
      valueByDay.set(d, 0)
    }

    for (const p of projections) {
      const partDemand = p.series.reduce((s, x) => s + x.outflow, 0)
      const avgBalUnits = p.series.reduce((s, x) => s + x.runningBalance, 0) / Math.max(1, p.series.length)
      totalDemand += partDemand
      totalAvgInventoryUnits += Math.max(0, avgBalUnits)
      totalAvgInventoryUsd += Math.max(0, avgBalUnits) * p.unitPrice

      const avgDailyDemand = partDemand / Math.max(1, p.series.length)
      if (avgDailyDemand > 0) dosPerPart.push(p.qoh / avgDailyDemand)

      let unitsShortHere = 0
      for (const pt of p.series) {
        if (pt.runningBalance < 0) {
          partsNegative.add(p.partNum)
          stockoutByDay.set(pt.date, (stockoutByDay.get(pt.date) ?? 0) + 1)
          unitsShortHere += -pt.runningBalance
        }
        valueByDay.set(pt.date, (valueByDay.get(pt.date) ?? 0) + Math.max(0, pt.runningBalance) * p.unitPrice)
      }
      totalUnitsShort += unitsShortHere
    }

    const sortedDos = [...dosPerPart].sort((a, b) => a - b)
    const median = sortedDos.length === 0 ? 0
      : sortedDos[Math.floor(sortedDos.length / 2)]
    const turnover = totalAvgInventoryUnits > 0 ? totalDemand / totalAvgInventoryUnits : 0
    const avgDaysToSell = turnover > 0 ? horizonDays / turnover : 0
    const serviceLevel = totalDemand > 0 ? Math.max(0, 1 - totalUnitsShort / totalDemand) : 1
    const horizonYears = horizonDays / 365
    const holdingCostUsd = totalAvgInventoryUsd * HOLDING_COST_RATE * horizonYears

    return {
      asOf,
      horizonDays,
      daysOfSupply: median,
      inventoryTurnover: turnover,
      avgDaysToSell,
      stockOuts: partsNegative.size,
      serviceLevel,
      averageInventoryUsd: totalAvgInventoryUsd,
      holdingCostUsd,
      stockoutTimeline: days.map((d) => ({ date: d, partsNegative: stockoutByDay.get(d) ?? 0 })),
      inventoryValueOverTime: days.map((d) => ({ date: d, valueUsd: valueByDay.get(d) ?? 0 }))
    }
  }
}
