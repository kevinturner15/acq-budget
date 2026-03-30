import { readFileSync, writeFileSync, existsSync, mkdirSync } from "fs"
import { join } from "path"
import { v4 as uuidv4 } from "uuid"
import { Assumptions, Deal } from "./types"

const defaultAssumptions: Assumptions = {
  vacancyPct: 5,
  rentGrowth: 2,
  expenseGrowth: 2,
  mgmtFeePct: 3,
  capRate: 5,
  exitCapRate: 5.5,
  purchasePrice: null,
  projectionYears: 7,
}

const DATA_DIR = join(process.cwd(), "data")
const DB_PATH = join(DATA_DIR, "deals.json")

function readDeals(): Deal[] {
  if (!existsSync(DB_PATH)) return []
  try {
    const raw = JSON.parse(readFileSync(DB_PATH, "utf-8")) as Deal[]
    return raw.map((d) => ({
      ...d,
      assumptions: { ...defaultAssumptions, ...d.assumptions },
    }))
  } catch {
    return []
  }
}

function writeDeals(deals: Deal[]): void {
  if (!existsSync(DATA_DIR)) mkdirSync(DATA_DIR, { recursive: true })
  writeFileSync(DB_PATH, JSON.stringify(deals, null, 2))
}

export function getDeals(): Deal[] {
  return readDeals()
}

export function getDeal(id: string): Deal | undefined {
  return readDeals().find(d => d.id === id)
}

export function createDeal(data: Omit<Deal, "id" | "createdAt" | "assumptions"> & { assumptions?: Assumptions }): Deal {
  const deals = readDeals()
  const deal: Deal = {
    ...data,
    assumptions: { ...defaultAssumptions, ...data.assumptions },
    id: uuidv4(),
    createdAt: new Date().toISOString(),
  }
  deals.push(deal)
  writeDeals(deals)
  return deal
}

export function updateDeal(id: string, patch: Partial<Omit<Deal, "id" | "createdAt">>): Deal | null {
  const deals = readDeals()
  const idx = deals.findIndex(d => d.id === id)
  if (idx === -1) return null
  deals[idx] = { ...deals[idx], ...patch }
  writeDeals(deals)
  return deals[idx]
}

export function deleteDeal(id: string): boolean {
  const deals = readDeals()
  const idx = deals.findIndex(d => d.id === id)
  if (idx === -1) return false
  deals.splice(idx, 1)
  writeDeals(deals)
  return true
}
