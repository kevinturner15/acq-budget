import type { COAAccount } from "@/types"
import { getProformaLineForAccount } from "@/services/proformaLineMap"

/** One representative row per major underwriting bucket (manual pick — not a specific property GL). */
export const MAJOR_CATEGORY_ACCOUNTS: COAAccount[] = [
  { code: "—", name: "Gross potential rent", category: "Market Rent", subcategory: "Gross Rent" },
  { code: "—", name: "Loss / gain to lease", category: "Economic Vacancy", subcategory: "Rent Adjustments" },
  { code: "—", name: "Physical vacancy", category: "Vacancy Loss", subcategory: "Physical Vacancy" },
  { code: "—", name: "Economic vacancy & concessions", category: "Economic Vacancy", subcategory: "Concessions" },
  { code: "—", name: "Model / employee units", category: "Economic Vacancy", subcategory: "Model Units" },
  { code: "—", name: "Other resident income", category: "Other Resident Income", subcategory: "Miscellaneous" },
  { code: "—", name: "RUBS / reimbursements", category: "RUBS", subcategory: "Utility Reimbursement" },
  { code: "—", name: "Commercial income", category: "Commercial Income", subcategory: "Commercial Rent" },
  { code: "—", name: "Management fee", category: "Management Fee", subcategory: "Management Fees" },
  { code: "—", name: "Payroll", category: "Payroll", subcategory: "Wages" },
  { code: "—", name: "Utilities", category: "Utility Expense", subcategory: "Electric" },
  { code: "—", name: "Leasing & advertising", category: "Leasing & Advertising", subcategory: "Marketing" },
  { code: "—", name: "General & administrative", category: "General & Administrative", subcategory: "Office Supplies" },
  { code: "—", name: "Repairs & maintenance", category: "Repairs & Maintenance", subcategory: "Building Maintenance" },
  { code: "—", name: "Property insurance", category: "Property Insurance", subcategory: "Property Insurance" },
  { code: "—", name: "Property tax", category: "Property Tax", subcategory: "Real Estate Tax" },
  { code: "—", name: "CapEx / reserves", category: "Replacements", subcategory: "Capital Replacements" },
  { code: "—", name: "Asset management fee", category: "Asset Management Fee", subcategory: "Asset Management" },
  { code: "—", name: "Debt service", category: "Debt Service", subcategory: "Mortgage Interest" },
  { code: "—", name: "Other / uncategorized", category: "_Uncategorized_", subcategory: "_" },
]

export function majorCategorySelectOptions(): { account: COAAccount; proformaLine: string; label: string }[] {
  return MAJOR_CATEGORY_ACCOUNTS.map((account) => ({
    account,
    proformaLine: getProformaLineForAccount(account),
    label: getProformaLineForAccount(account),
  }))
}
