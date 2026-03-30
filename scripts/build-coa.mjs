/**
 * One-time / CI: convert gl_accounts_export_20260326.csv → src/data/coa.json
 * Place the CSV in the project root, then: node scripts/build-coa.mjs
 */
import fs from "fs"
import path from "path"
import { fileURLToPath } from "url"

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const root = path.join(__dirname, "..")
const csvPath = path.join(root, "gl_accounts_export_20260326.csv")
const outPath = path.join(root, "src", "data", "coa.json")

function parseCsvLine(line) {
  const out = []
  let cur = ""
  let inQ = false
  for (let i = 0; i < line.length; i++) {
    const c = line[i]
    if (c === '"' && line[i + 1] === '"') {
      cur += '"'
      i++
      continue
    }
    if (c === '"') {
      inQ = !inQ
      continue
    }
    if (!inQ && c === ",") {
      out.push(cur)
      cur = ""
      continue
    }
    cur += c
  }
  out.push(cur)
  return out.map((s) => s.trim())
}

function csvToJson(text) {
  const lines = text.split(/\r?\n/).filter((l) => l.trim())
  if (lines.length < 2) return []
  const header = parseCsvLine(lines[0]).map((h) => h.toLowerCase())
  const codeIdx = header.findIndex((h) => h === "code")
  const nameIdx = header.findIndex((h) => h === "name")
  const catIdx = header.findIndex((h) => h === "category")
  const subIdx = header.findIndex((h) => h === "subcategory")
  if (codeIdx < 0 || nameIdx < 0 || catIdx < 0 || subIdx < 0) {
    throw new Error("CSV must have columns: code, name, category, subcategory")
  }
  const rows = []
  for (let i = 1; i < lines.length; i++) {
    const cols = parseCsvLine(lines[i])
    if (cols.length < 4) continue
    rows.push({
      code: cols[codeIdx] ?? "",
      name: cols[nameIdx] ?? "",
      category: cols[catIdx] ?? "",
      subcategory: cols[subIdx] ?? "",
    })
  }
  return rows
}

const sample = [
  ["4000-0000", "Gross Scheduled Rent", "Market Rent", "Gross Rent"],
  ["4010-0000", "Loss to Lease", "Economic Vacancy", "Rent Adjustments"],
  ["4020-0000", "Physical Vacancy", "Vacancy Loss", "Physical Vacancy"],
  ["4030-0000", "Concessions", "Economic Vacancy", "Concessions"],
  ["4040-0000", "Bad Debt", "Economic Vacancy", "Bad Debt"],
  ["4050-0000", "Model Unit", "Economic Vacancy", "Model Units"],
  ["4060-0000", "Employee Unit", "Economic Vacancy", "Employee Units"],
  ["4100-0000", "Parking Income", "Other Resident Income", "Parking"],
  ["4110-0000", "Storage", "Other Resident Income", "Storage"],
  ["4120-0000", "Pet Fees", "Other Resident Income", "Resident Fees"],
  ["4200-0000", "RUBS Income", "RUBS", "Utility Reimbursement"],
  ["4300-0000", "Commercial Rent", "Commercial Income", "Commercial Rent"],
  ["5000-0000", "Payroll Wages", "Payroll", "Wages"],
  ["5010-0000", "Payroll Taxes", "Payroll", "Payroll Taxes"],
  ["5100-0000", "Electric", "Utility Expense", "Electric"],
  ["5110-0000", "Water", "Utility Expense", "Water"],
  ["5200-0000", "Marketing", "Leasing & Advertising", "Marketing"],
  ["5300-0000", "Office Supplies", "General & Administrative", "Office Supplies"],
  ["5400-0000", "Repairs", "Repairs & Maintenance", "Building Maintenance"],
  ["5410-0000", "Turnover Cleaning", "Turnover", "Cleaning"],
  ["5420-0000", "Landscaping", "Contracts", "Landscaping"],
  ["5500-0000", "Insurance", "Property Insurance", "Property Insurance"],
  ["5600-0000", "Management Fee", "Management Fee", "Management Fees"],
  ["5700-0000", "Real Estate Tax", "Property Tax", "Real Estate Tax"],
  ["5800-0000", "Reserves", "Replacements", "Capital Replacements"],
  ["5900-0000", "Asset Mgmt Fee", "Asset Management Fee", "Asset Management"],
  ["6000-0000", "Mortgage Interest", "Debt Service", "Mortgage Interest"],
  ["6100-0000", "CapEx", "CapEx", "Capital Expenditures"],
]

function sampleToJson() {
  return sample.map(([code, name, category, subcategory]) => ({
    code,
    name,
    category,
    subcategory,
  }))
}

fs.mkdirSync(path.dirname(outPath), { recursive: true })

let data
if (fs.existsSync(csvPath)) {
  const text = fs.readFileSync(csvPath, "utf8")
  data = csvToJson(text)
  console.log(`Imported ${data.length} accounts from ${path.basename(csvPath)}`)
} else {
  data = sampleToJson()
  console.warn(`No ${path.basename(csvPath)} in project root — wrote ${data.length} sample accounts. Add CSV and re-run.`)
}

fs.writeFileSync(outPath, JSON.stringify(data, null, 2))
console.log(`Wrote ${outPath}`)
