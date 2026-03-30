import * as XLSX from "xlsx"
import type { RawLineItem } from "@/types"
import { isRollupOrStatementTotalLabel } from "@/services/t12LineFilters"

const SHEET_HINTS = [
  "t12", "trailing", "operating", "p&l", "pnl", "profit", "income",
  "statement", "summary", "rent roll", "financial", "budget",
]
/** Rows that look like column headers for the line-item grid */
const HEADER_KEYWORDS = [
  "description", "account", "line item", "category", "name", "gl", "memo",
  "particular", "item", "detail", "revenue", "expense", "income statement",
  "chart of accounts", "acct", "code", "activity", "reference",
]
const MONTH_KEYS = [
  "jan", "feb", "mar", "apr", "may", "jun",
  "jul", "aug", "sep", "oct", "nov", "dec",
]
/** Headers that indicate numeric / period columns */
const VALUE_HEADER_HINTS = [
  "total", "annual", "ttm", "t12", "ytd", "year", "amount", "actual",
  "current", "balance", "variance", "budget", "prior", "period",
  "ending", "change", "%", "percent",
]

function normalizeHeaderCell(v: unknown): string {
  return String(v ?? "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim()
}

function parseMoney(value: unknown): number | null {
  if (value === null || value === undefined || value === "") return null
  if (typeof value === "number" && !Number.isNaN(value)) {
    return Math.abs(value)
  }
  if (typeof value === "string") {
    const s = value.trim()
    const neg = /^\(.*\)$/.test(s) || /^-/.test(s)
    const cleaned = s.replace(/[$€£]/g, "").replace(/^\(|\)$/g, "").replace(/,/g, "").replace(/^-/, "")
    const n = parseFloat(cleaned)
    if (Number.isNaN(n)) return null
    return Math.abs(n) * (neg ? 1 : 1)
  }
  return null
}

function isSubtotalLabel(label: string): boolean {
  const t = label.toLowerCase().trim()
  if (t.length < 2) return true
  if (/\b(total|subtotal|sum)\b/i.test(t) && t.length < 80) return true
  if (/^total\b/i.test(t)) return true
  if (/^(net income|gross income|net operating income)\b/i.test(t)) return true
  return false
}

function rowCells(sheet: XLSX.WorkSheet, row0: number): string[] {
  const range = XLSX.utils.decode_range(sheet["!ref"] ?? "A1")
  const out: string[] = []
  for (let c = range.s.c; c <= range.e.c; c++) {
    const addr = XLSX.utils.encode_cell({ r: row0, c })
    const cell = sheet[addr]
    out.push(cell ? String(cell.v ?? "") : "")
  }
  return out
}

function expandSheetRange(sheet: XLSX.WorkSheet): XLSX.Range {
  if (sheet["!ref"]) return XLSX.utils.decode_range(sheet["!ref"])
  return { s: { r: 0, c: 0 }, e: { r: 0, c: 0 } }
}

function isValueColumnHeader(h: string): boolean {
  const x = normalizeHeaderCell(h)
  if (!x) return false
  if (VALUE_HEADER_HINTS.some((t) => x.includes(t))) return true
  if (MONTH_KEYS.some((m) => x === m || x.startsWith(`${m} `) || x.startsWith(`${m}.`) || x.includes(` ${m}`)))
    return true
  if (/^20\d{2}$/.test(x.trim())) return true
  if (/^q[1-4]\s*20\d{2}$/.test(x)) return true
  return false
}

/** Score how likely row `r` is the header row for a financial table */
function scoreHeaderRow(cells: string[]): number {
  const norm = cells.map(normalizeHeaderCell)
  const joined = norm.join(" | ")
  let score = 0
  for (const c of norm) {
    if (HEADER_KEYWORDS.some((k) => c.includes(k))) score += 3
    if (isValueColumnHeader(c)) score += 2
    if (MONTH_KEYS.some((m) => c.includes(m))) score += 2
  }
  const nonEmpty = norm.filter((c) => c.length > 0).length
  if (nonEmpty >= 3 && nonEmpty <= 25) score += 1
  if (/statement|operations|income|expense/.test(joined)) score += 2
  return score
}

function findHeaderRow(sheet: XLSX.WorkSheet, maxScan: number): number {
  const range = expandSheetRange(sheet)
  const last = Math.min(range.e.r, maxScan)
  let bestR = 0
  let bestScore = -1
  for (let r = range.s.r; r <= last; r++) {
    const cells = rowCells(sheet, r)
    const s = scoreHeaderRow(cells)
    if (s > bestScore) {
      bestScore = s
      bestR = r
    }
  }
  if (bestScore >= 4) return bestR
  for (let r = range.s.r; r <= last; r++) {
    const cells = rowCells(sheet, r).map(normalizeHeaderCell)
    const joined = cells.join(" ")
    if (cells.some((c) => HEADER_KEYWORDS.some((k) => c.includes(k)))) return r
    if (MONTH_KEYS.some((m) => joined.includes(m)) && VALUE_HEADER_HINTS.some((t) => joined.includes(t))) return r
  }
  return bestR
}

function findLabelColumn(headerRow: string[]): number {
  let best = 0
  let score = -1
  headerRow.forEach((h, i) => {
    const x = normalizeHeaderCell(h)
    let s = 0
    if (HEADER_KEYWORDS.some((k) => x.includes(k))) s += 4
    if (x.includes("code") || x.includes("gl") || x.includes("acct")) s += 3
    if (x.length > 2 && !isValueColumnHeader(h) && !parseMoney(h)) s += 2
    if (s > score) {
      score = s
      best = i
    }
  })
  if (score < 2) {
    for (let i = 0; i < Math.min(headerRow.length, 4); i++) {
      const x = normalizeHeaderCell(headerRow[i] ?? "")
      if (x && !isValueColumnHeader(headerRow[i] ?? "") && parseMoney(headerRow[i]) === null) return i
    }
  }
  return best
}

function collectValueColumnIndices(header: string[], labelCol: number): number[] {
  const valueCols: number[] = []
  header.forEach((h, i) => {
    if (i === labelCol) return
    if (isValueColumnHeader(h) || parseMoney(h) !== null) valueCols.push(i)
  })
  if (valueCols.length === 0) {
    header.forEach((_, i) => {
      if (i !== labelCol) valueCols.push(i)
    })
  }
  return valueCols
}

function rowNumericSum(cells: string[], header: string[], valueCols: number[]): { annual: number; any: boolean } {
  const hAt = (i: number) => normalizeHeaderCell(header[i] ?? "")

  const isMonthCol = (i: number) => MONTH_KEYS.some((m) => hAt(i).includes(m))
  const isYtdTotalCol = (i: number) => {
    const h = hAt(i)
    return ["total", "annual", "ttm", "t12", "ytd", "year to date", "year"].some((t) => h.includes(t))
  }
  const isAmountCol = (i: number) => {
    const h = hAt(i)
    if (isMonthCol(i)) return false
    return ["amount", "actual", "current", "balance", "ending"].some((t) => h.includes(t))
  }

  const ytdCols = valueCols.filter((i) => isYtdTotalCol(i))
  const amountCols = valueCols.filter((i) => isAmountCol(i))
  const monthCols = valueCols.filter((i) => isMonthCol(i))

  for (const i of ytdCols) {
    const v = parseMoney(cells[i])
    if (v != null && v !== 0) return { annual: v, any: true }
  }
  for (const i of amountCols) {
    const v = parseMoney(cells[i])
    if (v != null && v !== 0) return { annual: v, any: true }
  }
  if (monthCols.length > 0) {
    let sum = 0
    let any = false
    for (const i of monthCols) {
      const v = parseMoney(cells[i])
      if (v != null) {
        sum += v
        any = true
      }
    }
    if (any && sum !== 0) return { annual: sum, any: true }
  }
  let annual = 0
  let any = false
  for (const i of valueCols) {
    const v = parseMoney(cells[i])
    if (v != null) {
      annual += v
      any = true
    }
  }
  if (any && annual === 0) {
    for (const i of valueCols) {
      const v = parseMoney(cells[i])
      if (v != null && v !== 0) return { annual: v, any: true }
    }
  }
  return { annual, any }
}

/** When structured parse fails: rows with label text + number (uses rightmost number after first text column) */
function parseExcelFallback(sheet: XLSX.WorkSheet): RawLineItem[] {
  const range = expandSheetRange(sheet)
  const out: RawLineItem[] = []
  const maxR = Math.min(range.e.r, 500)

  for (let r = 0; r <= maxR; r++) {
    const cells = rowCells(sheet, r)
    const texts: { i: number; t: string }[] = []
    const nums: { i: number; val: number }[] = []
    cells.forEach((cell, i) => {
      const t = String(cell ?? "").trim()
      if (!t) return
      const m = parseMoney(t)
      if (m != null && m !== 0 && !/^\d{3,5}-\d{3,5}$/.test(t)) {
        nums.push({ i, val: m })
      } else if (t.length >= 2 && /[a-zA-Z]/.test(t)) {
        texts.push({ i, t })
      }
    })
    if (texts.length === 0 || nums.length === 0) continue
    texts.sort((a, b) => a.i - b.i)
    const label = texts.map((x) => x.t).join(" ").replace(/\s+/g, " ").trim()
    if (!label || isSubtotalLabel(label) || isRollupOrStatementTotalLabel(label)) continue
    const firstTextCol = texts[0].i
    const numsAfter = nums.filter((n) => n.i > firstTextCol)
    const pick = numsAfter.length ? numsAfter[numsAfter.length - 1] : nums[nums.length - 1]
    if (!pick || pick.val === 0) continue
    out.push({ rawName: label, value: pick.val, sourceRow: r + 1 })
  }
  return dedupeByRow(out)
}

function dedupeByRow(items: RawLineItem[]): RawLineItem[] {
  const seen = new Set<number>()
  return items.filter((x) => {
    const k = x.sourceRow ?? 0
    if (seen.has(k)) return false
    seen.add(k)
    return true
  })
}

function sheetDataScore(sheet: XLSX.WorkSheet): number {
  if (!sheet["!ref"]) return 0
  const range = expandSheetRange(sheet)
  let score = 0
  const maxR = Math.min(range.e.r, 80)
  for (let r = 0; r <= maxR; r++) {
    const cells = rowCells(sheet, r)
    const hasText = cells.some((c) => String(c).trim().length > 3 && /[a-zA-Z]/.test(String(c)))
    const hasNum = cells.some((c) => parseMoney(c) != null && parseMoney(c)! !== 0)
    if (hasText && hasNum) score++
  }
  return score
}

function pickSheetName(wb: XLSX.WorkBook): string {
  const names = wb.SheetNames
  if (names.length === 0) return ""
  const lower = names.map((n) => ({ n, l: n.toLowerCase() }))
  for (const hint of SHEET_HINTS) {
    const hit = lower.find((x) => x.l.includes(hint))
    if (hit) return hit.n
  }
  let best = names[0]
  let bestScore = -1
  for (const n of names) {
    const s = sheetDataScore(wb.Sheets[n]!)
    if (s > bestScore) {
      bestScore = s
      best = n
    }
  }
  return best
}

export async function parseExcel(file: File): Promise<RawLineItem[]> {
  const buf = await file.arrayBuffer()
  const wb = XLSX.read(buf, { type: "array", cellDates: true, cellNF: true })
  const sheetName = pickSheetName(wb)
  const sheet = wb.Sheets[sheetName]
  if (!sheet["!ref"]) return []

  const headerRowIdx = findHeaderRow(sheet, 55)
  const header = rowCells(sheet, headerRowIdx)
  const labelCol = findLabelColumn(header)
  const valueCols = collectValueColumnIndices(header, labelCol)

  const range = expandSheetRange(sheet)
  const out: RawLineItem[] = []
  for (let r = headerRowIdx + 1; r <= range.e.r; r++) {
    const cells = rowCells(sheet, r)
    const rawName = String(cells[labelCol] ?? "").trim()
    if (!rawName) continue
    if (isSubtotalLabel(rawName) || isRollupOrStatementTotalLabel(rawName)) continue

    const { annual, any } = rowNumericSum(cells, header, valueCols)
    if (!any || annual === 0) continue
    out.push({ rawName, value: annual, sourceRow: r + 1 })
  }

  if (out.length > 0) return out

  const fallback = parseExcelFallback(sheet)
  if (fallback.length > 0) return fallback

  for (const name of wb.SheetNames) {
    if (name === sheetName) continue
    const sh = wb.Sheets[name]
    if (!sh?.["!ref"]) continue
    const alt = parseExcelFallback(sh)
    if (alt.length > 0) return alt
  }

  return []
}

const DOLLAR_LINE = /\$?\(?([\d,]+\.?\d*)\)?\s*$/

export async function parsePDF(file: File): Promise<RawLineItem[]> {
  const pdfjs = await import("pdfjs-dist")
  pdfjs.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`

  const buf = await file.arrayBuffer()
  const doc = await pdfjs.getDocument({ data: buf }).promise
  const lines: string[] = []
  for (let p = 1; p <= doc.numPages; p++) {
    const page = await doc.getPage(p)
    const text = await page.getTextContent()
    let y = -1
    let bufLine = ""
    for (const it of text.items) {
      const s = "str" in it ? it.str : ""
      if (!s) continue
      const tr = "transform" in it && Array.isArray(it.transform) ? it.transform : [0, 0, 0, 0, 0, 0]
      const ny = tr[5] ?? 0
      if (y >= 0 && Math.abs(ny - y) > 3) {
        if (bufLine.trim()) lines.push(bufLine.trim())
        bufLine = ""
      }
      y = ny
      bufLine += s + (s.endsWith(" ") ? "" : " ")
    }
    if (bufLine.trim()) lines.push(bufLine.trim())
  }

  const out: RawLineItem[] = []
  lines.forEach((line, idx) => {
    const m = line.match(DOLLAR_LINE)
    if (!m) return
    const rawNum = m[1]?.replace(/,/g, "") ?? ""
    const n = parseFloat(rawNum)
    if (Number.isNaN(n) || n === 0) return
    const label = line.slice(0, m.index).replace(/\s+/g, " ").trim()
    if (!label || isSubtotalLabel(label) || isRollupOrStatementTotalLabel(label)) return
    out.push({ rawName: label, value: Math.abs(n), sourceLine: idx + 1 })
  })

  return out
}
