import type { Deal } from "@/lib/types"

const num = (v: number | null | undefined, fallback: number) =>
  v === null || v === undefined || Number.isNaN(v) ? fallback : v

export type ProformaCalc = {
  actGpr: number
  uwGpr: number
  actVacancy: number
  uwVacancy: number
  actOtherInc: number
  uwOtherInc: number
  actEgi: number
  uwEgi: number
  actOpexBase: number
  uwOpexBase: number
  actMgmtFee: number
  uwMgmtFee: number
  actTotalOpex: number
  uwTotalOpex: number
  actNoi: number
  uwNoi: number
  impliedValue: number
  expenseRatio: number
  actNoiPerUnit: number
  uwNoiPerUnit: number
  actCapRate: number | null
  uwCapRate: number | null
}

export type OperatingLineSnapshot = {
  gpr: number
  vacancy: number
  otherInc: number
  egi: number
  opexBase: number
  mgmtFee: number
  totalOpex: number
  noi: number
}

export type YearProjectionRow = OperatingLineSnapshot & { yearIndex: number }

/** Clamped projection horizon (1–10). */
export function getProjectionYearCount(deal: Deal): number {
  const n = deal.assumptions.projectionYears
  const v = n === null || n === undefined || Number.isNaN(n) ? 7 : Math.round(Number(n))
  return Math.min(10, Math.max(1, v))
}

/**
 * T12 actuals + Year 1 = current underwritten (same as calcProforma UW).
 * Years 2+ compound rent / other income / opex base; vacancy % and mgmt % re-apply each year.
 */
export function buildOperatingYearGrid(deal: Deal): {
  t12: OperatingLineSnapshot
  years: YearProjectionRow[]
  units: number
} {
  const p = calcProforma(deal)
  const t12: OperatingLineSnapshot = {
    gpr: p.actGpr,
    vacancy: p.actVacancy,
    otherInc: p.actOtherInc,
    egi: p.actEgi,
    opexBase: p.actOpexBase,
    mgmtFee: p.actMgmtFee,
    totalOpex: p.actTotalOpex,
    noi: p.actNoi,
  }
  const y1: OperatingLineSnapshot = {
    gpr: p.uwGpr,
    vacancy: p.uwVacancy,
    otherInc: p.uwOtherInc,
    egi: p.uwEgi,
    opexBase: p.uwOpexBase,
    mgmtFee: p.uwMgmtFee,
    totalOpex: p.uwTotalOpex,
    noi: p.uwNoi,
  }

  const count = getProjectionYearCount(deal)
  const a = deal.assumptions
  const rg = num(a.rentGrowth, 0) / 100
  const eg = num(a.expenseGrowth, 0) / 100
  const vacPct = num(a.vacancyPct, 0) / 100
  const mgmtPct = num(a.mgmtFeePct, 0) / 100

  const years: YearProjectionRow[] = [{ yearIndex: 1, ...y1 }]

  let gpr = y1.gpr
  let otherInc = y1.otherInc
  let opexBase = y1.opexBase

  for (let y = 2; y <= count; y++) {
    gpr *= 1 + rg
    const vacancy = gpr * vacPct
    otherInc *= 1 + rg * 0.5
    const egi = gpr - vacancy + otherInc
    opexBase *= 1 + eg
    const mgmtFee = egi * mgmtPct
    const totalOpex = opexBase + mgmtFee
    const noi = egi - totalOpex
    years.push({
      yearIndex: y,
      gpr,
      vacancy,
      otherInc,
      egi,
      opexBase,
      mgmtFee,
      totalOpex,
      noi,
    })
  }

  const u = deal.units && deal.units > 0 ? deal.units : 1
  return { t12, years, units: u }
}

export function calcProforma(deal: Deal): ProformaCalc {
  const a = deal.assumptions
  const p = deal.proformaT12

  const actGpr = p?.grossPotentialRent ?? 0
  const actVacancy = p
    ? p.physicalVacancy + p.economicVacancy + p.modelEmployeeUnits + p.lossToLease
    : 0
  const actOtherInc = p ? p.otherIncome + p.rubs + p.commercialIncome : 0
  const actEgi = p?.totalIncome ?? 0
  const actMgmtFee = p?.managementFee ?? 0
  const actTotalOpex = p?.totalOperatingExpenses ?? 0
  const actOpexBase = Math.max(0, actTotalOpex - actMgmtFee)
  const actNoi = p?.noi ?? 0

  const rentGrowth = num(a.rentGrowth, 0) / 100
  const expenseGrowth = num(a.expenseGrowth, 0) / 100
  const vacancyPct = num(a.vacancyPct, 0) / 100
  const mgmtFeePct = num(a.mgmtFeePct, 0) / 100

  const uwGpr = actGpr * (1 + rentGrowth)
  const uwVacancy = uwGpr * vacancyPct
  const uwOtherInc = actOtherInc * (1 + rentGrowth * 0.5)
  const uwEgi = uwGpr - uwVacancy + uwOtherInc
  const uwOpexBase = actOpexBase * (1 + expenseGrowth)
  const uwMgmtFee = uwEgi * mgmtFeePct
  const uwTotalOpex = uwOpexBase + uwMgmtFee
  const uwNoi = uwEgi - uwTotalOpex

  const capRate = num(a.capRate, 0) / 100
  const impliedValue = capRate > 0 ? uwNoi / capRate : 0
  const expenseRatio = uwEgi > 0 ? uwTotalOpex / uwEgi : 0
  const u = deal.units && deal.units > 0 ? deal.units : 1

  const purchase = num(a.purchasePrice, 0)
  const actCapRate = purchase > 0 && actNoi > 0 ? actNoi / purchase : null
  const uwCapRate = purchase > 0 && uwNoi > 0 ? uwNoi / purchase : null

  return {
    actGpr,
    uwGpr,
    actVacancy,
    uwVacancy,
    actOtherInc,
    uwOtherInc,
    actEgi,
    uwEgi,
    actOpexBase,
    uwOpexBase,
    actMgmtFee,
    uwMgmtFee,
    actTotalOpex,
    uwTotalOpex,
    actNoi,
    uwNoi,
    impliedValue,
    expenseRatio,
    actNoiPerUnit: actNoi / u,
    uwNoiPerUnit: uwNoi / u,
    actCapRate,
    uwCapRate,
  }
}

export function fmtCurrency(n: number): string {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n)
}

export function fmtShort(n: number): string {
  if (Math.abs(n) >= 1e6) return `$${(n / 1e6).toFixed(2)}M`
  if (Math.abs(n) >= 1e3) return `$${(n / 1e3).toFixed(0)}k`
  return fmtCurrency(n)
}

export function fmtPct(n: number | null): string {
  if (n === null || Number.isNaN(n)) return "—"
  return `${(n * 100).toFixed(2)}%`
}
