import type { ProformaData } from "@/types"

export type Assumptions = {
  vacancyPct: number | null
  rentGrowth: number | null
  expenseGrowth: number | null
  mgmtFeePct: number | null
  capRate: number | null
  exitCapRate: number | null
  purchasePrice: number | null
  /** Operating proforma projection horizon (1–10). */
  projectionYears: number | null
}

export type Deal = {
  id: string
  name: string
  market: string
  units: number | null
  createdAt: string
  assumptions: Assumptions
  /** Built from uploaded T12 mapping when available. */
  proformaT12?: ProformaData | null
}

export type { ProformaData }
