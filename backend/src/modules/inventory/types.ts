export interface PartMaster {
  partNum: string
  qoh: number
  uom: string
  unitPrice: number
  targetMin: number
  targetMax: number
}

export type Source = 'JB' | 'PO' | 'SO'

export interface ConsumptionRow {
  partNum: string
  typeCode: string
  source: Source
  sourceFile: string
  firm: boolean
  released: boolean
  dueDate: string // YYYY-MM-DD
  qty: number    // signed: positive = supply, negative = demand
  uom: string
}

export interface DailyPoint {
  date: string // YYYY-MM-DD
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
