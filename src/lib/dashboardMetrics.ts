import type { ProformaData } from "@/types"

export type OpexSlice = { label: string; value: number; color: string }

const OPEX_COLORS = ["#1e3a5f", "#2563eb", "#3b82f6", "#0d9488", "#059669", "#10b981", "#14b8a6", "#64748b"]

export type DashboardSnapshot = {
  periodLabel: string
  noiMarginPct: number
  opexRatioPct: number
  incomeCapturePct: number
  belowLinePct: number
  totalIncome: number
  noi: number
  totalOpex: number
  gpr: number
  egi: number
  noiPerUnit: number | null
  incomePerUnit: number | null
  opexSlices: OpexSlice[]
  incomeRows: { label: string; value: number }[]
  expenseRows: { label: string; value: number }[]
}

function clampPct(n: number): number {
  if (!Number.isFinite(n)) return 0
  return Math.min(100, Math.max(0, n))
}

export function buildDashboardSnapshot(p: ProformaData, units: number | null | undefined): DashboardSnapshot {
  const ti = p.totalIncome
  const noi = p.noi
  const opex = p.totalOperatingExpenses
  const gpr = p.grossPotentialRent
  const egi = p.effectiveGrossRent
  const below = p.capexReserves + p.assetManagementFee + p.debtService

  const noiMarginPct = ti > 0 ? clampPct((noi / ti) * 100) : 0
  const opexRatioPct = ti > 0 ? clampPct((opex / ti) * 100) : 0
  const incomeCapturePct = gpr > 0 ? clampPct((ti / gpr) * 100) : 0
  const belowLinePct = ti > 0 ? clampPct((below / ti) * 100) : 0

  const u = units && units > 0 ? units : null
  const noiPerUnit = u ? noi / u : null
  const incomePerUnit = u ? ti / u : null

  const rawSlices: { label: string; value: number }[] = [
    { label: "Payroll", value: p.payroll },
    { label: "Utilities", value: p.utilities },
    { label: "Leasing & advertising", value: p.leasingAdvertising },
    { label: "G&A", value: p.generalAdministrative },
    { label: "R&M / turnover / contracts", value: p.repairsMaintenance },
    { label: "Insurance", value: p.propertyInsurance },
    { label: "Management", value: p.managementFee },
    { label: "Property tax", value: p.propertyTax },
  ].filter((x) => x.value > 0)

  const opexSlices: OpexSlice[] = rawSlices.map((s, i) => ({
    ...s,
    color: OPEX_COLORS[i % OPEX_COLORS.length],
  }))

  const incomeRows = [
    { label: "Gross potential rent", value: p.grossPotentialRent },
    { label: "Vacancy & economic loss (net)", value: p.lossToLease + p.physicalVacancy + p.economicVacancy + p.modelEmployeeUnits },
    { label: "Effective gross rent", value: p.effectiveGrossRent },
    { label: "Other resident / misc income", value: p.otherIncome },
    { label: "RUBS / reimbursements", value: p.rubs },
    { label: "Commercial income", value: p.commercialIncome },
    { label: "Total income", value: p.totalIncome },
  ]

  const expenseRows = [
    { label: "Payroll", value: p.payroll },
    { label: "Utilities", value: p.utilities },
    { label: "Leasing & advertising", value: p.leasingAdvertising },
    { label: "General & administrative", value: p.generalAdministrative },
    { label: "Repairs & maintenance", value: p.repairsMaintenance },
    { label: "Property insurance", value: p.propertyInsurance },
    { label: "Management fee", value: p.managementFee },
    { label: "Property tax", value: p.propertyTax },
    { label: "Total operating expenses", value: p.totalOperatingExpenses },
    { label: "Net operating income", value: p.noi },
    { label: "CapEx / reserves", value: p.capexReserves },
    { label: "Asset management", value: p.assetManagementFee },
    { label: "Debt service", value: p.debtService },
  ]

  return {
    periodLabel: p.period ?? "Trailing twelve months (T12)",
    noiMarginPct,
    opexRatioPct,
    incomeCapturePct,
    belowLinePct,
    totalIncome: ti,
    noi,
    totalOpex: opex,
    gpr,
    egi,
    noiPerUnit,
    incomePerUnit,
    opexSlices,
    incomeRows,
    expenseRows,
  }
}
