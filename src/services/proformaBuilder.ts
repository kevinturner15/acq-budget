import type { COAAccount, MappedLineItem, ProformaData } from "@/types"

export type BuildProformaOptions = {
  /** Include borderline fuzzy matches so preview totals update before user clicks Accept. */
  includeReviewMatches?: boolean
}

function activeMappedForProforma(items: MappedLineItem[], opts?: BuildProformaOptions): MappedLineItem[] {
  return items.filter((i) => {
    if (i.excluded || !i.matchedAccount) return false
    if (i.status === "matched") return true
    if (opts?.includeReviewMatches && i.status === "review") return true
    return false
  })
}

export function buildProforma(
  items: MappedLineItem[],
  meta?: Partial<Pick<ProformaData, "propertyName" | "period" | "unitCount">>,
  opts?: BuildProformaOptions
): ProformaData {
  const active = activeMappedForProforma(items, opts)

  const sums = new Map<string, number>()

  for (const row of active) {
    const line = row.proformaLine
    const v = row.value
    if (line === "Unmatched" || line === "Other / Uncategorized") continue
    sums.set(line, (sums.get(line) ?? 0) + v)
  }

  const get = (k: string) => sums.get(k) ?? 0

  const grossPotentialRent = get("Gross Potential Rent")
  const lossToLease = get("Loss to Lease / Gain to Lease")
  const physicalVacancy = get("Physical Vacancy")
  const economicVacancy = get("Economic Vacancy / Concessions")
  const modelEmployeeUnits = get("Model / Employee Units")

  const effectiveGrossRent =
    grossPotentialRent -
    lossToLease -
    physicalVacancy -
    economicVacancy -
    modelEmployeeUnits

  const otherIncome = get("Other Income")
  const rubs = get("RUBS / Utility Reimbursement")
  const commercialIncome = get("Commercial Income")

  const totalIncome = effectiveGrossRent + otherIncome + rubs + commercialIncome

  const payroll = get("Payroll")
  const utilities = get("Utilities")
  const leasingAdvertising = get("Leasing & Advertising")
  const generalAdministrative = get("General & Administrative")
  const repairsMaintenance = get("Repairs & Maintenance")
  const propertyInsurance = get("Property Insurance")
  const managementFee = get("Management Fee")
  const propertyTax = get("Property Tax")

  const totalOperatingExpenses =
    payroll +
    utilities +
    leasingAdvertising +
    generalAdministrative +
    repairsMaintenance +
    propertyInsurance +
    managementFee +
    propertyTax

  const noi = totalIncome - totalOperatingExpenses

  const capexReserves = get("CapEx / Reserves")
  const assetManagementFee = get("Asset Management Fee")
  const debtService = get("Debt Service")

  return {
    grossPotentialRent,
    lossToLease,
    physicalVacancy,
    economicVacancy,
    modelEmployeeUnits,
    effectiveGrossRent,
    otherIncome,
    rubs,
    commercialIncome,
    totalIncome,
    payroll,
    utilities,
    leasingAdvertising,
    generalAdministrative,
    repairsMaintenance,
    propertyInsurance,
    managementFee,
    propertyTax,
    totalOperatingExpenses,
    noi,
    capexReserves,
    assetManagementFee,
    debtService,
    propertyName: meta?.propertyName,
    period: meta?.period,
    unitCount: meta?.unitCount,
    source: "upload",
  }
}

/** Same math as build proforma, but counts review (borderline) rows so mapping UI can show live checks. */
export function buildMappingPreviewProforma(items: MappedLineItem[]): ProformaData {
  return buildProforma(items, {}, { includeReviewMatches: true })
}

/** Roll up running totals by proforma line label for the review table. */
export function runningTotalsByProformaLine(items: MappedLineItem[]): Map<string, number> {
  const m = new Map<string, number>()
  for (const row of items) {
    if (row.excluded || row.status !== "matched") continue
    const line = row.proformaLine
    m.set(line, (m.get(line) ?? 0) + row.value)
  }
  return m
}

export function accountPickerGroups(accounts: COAAccount[]): { category: string; accounts: COAAccount[] }[] {
  const byCat = new Map<string, COAAccount[]>()
  for (const a of accounts) {
    const list = byCat.get(a.category) ?? []
    list.push(a)
    byCat.set(a.category, list)
  }
  return [...byCat.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([category, accs]) => ({
      category,
      accounts: accs.sort((x, y) => x.code.localeCompare(y.code)),
    }))
}
