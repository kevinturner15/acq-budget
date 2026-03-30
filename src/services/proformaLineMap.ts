import type { COAAccount } from "@/types"

/** Human-readable proforma bucket for UI + aggregation keys. */
export function getProformaLineForAccount(account: COAAccount): string {
  const { category, subcategory } = account
  if (category === "_Uncategorized_") return "Other / Uncategorized"
  if (category === "Market Rent" && subcategory === "Gross Rent") return "Gross Potential Rent"
  if (category === "Economic Vacancy" && subcategory === "Rent Adjustments") return "Loss to Lease / Gain to Lease"
  if (category === "Vacancy Loss" && subcategory === "Physical Vacancy") return "Physical Vacancy"
  if (category === "Economic Vacancy" && ["Concessions", "Bad Debt", "Other"].includes(subcategory)) {
    return "Economic Vacancy / Concessions"
  }
  if (category === "Economic Vacancy" && ["Model Units", "Employee Units"].includes(subcategory)) {
    return "Model / Employee Units"
  }
  if (category === "Other Resident Income") return "Other Income"
  if (category === "RUBS") return "RUBS / Utility Reimbursement"
  if (category === "Commercial Income") return "Commercial Income"
  if (category === "Management Fee") return "Management Fee"

  if (category === "Payroll") return "Payroll"
  if (category === "Utility Expense") return "Utilities"
  if (category === "Leasing & Advertising") return "Leasing & Advertising"
  if (category === "General & Administrative") return "General & Administrative"
  if (category === "Repairs & Maintenance" || category === "Turnover" || category === "Contracts") {
    return "Repairs & Maintenance"
  }
  if (category === "Property Insurance") return "Property Insurance"
  if (category === "Property Tax") return "Property Tax"
  if (category === "Replacements" || category === "CapEx") return "CapEx / Reserves"
  if (category === "Asset Management Fee") return "Asset Management Fee"
  if (category === "Debt Service") return "Debt Service"

  return "Other / Uncategorized"
}
