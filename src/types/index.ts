export interface RawLineItem {
  rawName: string
  value: number
  sourceRow?: number
  sourceLine?: number
}

export interface COAAccount {
  code: string
  name: string
  category: string
  subcategory: string
}

export type MatchMethod = "code" | "exact" | "fuzzy" | "keyword" | "manual" | "unmatched"

export type MappedStatus = "matched" | "review" | "unmatched"

export interface MappedLineItem {
  id: string
  /** Original text from the document (may be noisy). */
  rawName: string
  /** Cleaned label for UI and matching. */
  displayLabel: string
  value: number
  matchedAccount: COAAccount | null
  proformaLine: string
  matchMethod: MatchMethod
  confidence: number
  status: MappedStatus
  excluded?: boolean
}

export interface ProformaData {
  grossPotentialRent: number
  lossToLease: number
  physicalVacancy: number
  economicVacancy: number
  modelEmployeeUnits: number
  effectiveGrossRent: number
  otherIncome: number
  rubs: number
  commercialIncome: number
  totalIncome: number

  payroll: number
  utilities: number
  leasingAdvertising: number
  generalAdministrative: number
  repairsMaintenance: number
  propertyInsurance: number
  managementFee: number
  propertyTax: number
  totalOperatingExpenses: number

  noi: number

  capexReserves: number
  assetManagementFee: number
  debtService: number

  propertyName?: string
  period?: string
  unitCount?: number
  source: "upload" | "manual"
}
