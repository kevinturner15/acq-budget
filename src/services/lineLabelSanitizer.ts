/**
 * Cleans PDF/Excel labels: pipe breadcrumbs, repeated property phrases, trailing "Net Income" crumbs.
 * Goal: show text close to the T-12 line caption, not merged PDF hierarchy noise.
 */

const BREADCRUMB_SEGMENTS = new Set(
  [
    "net income",
    "net operating income",
    "gross income",
    "net property cash flow",
    "property cash flow",
    "cash flow",
    "income",
    "expense",
    "expenses",
    "total",
    "subtotal",
    "operating",
    "operations",
    "statement",
    "summary",
  ].map((s) => s.toLowerCase())
)

function isBreadcrumbSegment(seg: string): boolean {
  const t = seg.trim().toLowerCase()
  if (t.length < 3) return true
  if (BREADCRUMB_SEGMENTS.has(t)) return true
  if (/^(income|expense|cash flow|operating)$/i.test(t)) return true
  return false
}

/** Pick the leftmost concrete segment (typical T-12 account column). */
function bestPipeSegment(parts: string[]): string {
  const concrete = parts.map((p) => p.trim()).filter((p) => p.length > 2 && !isBreadcrumbSegment(p))
  if (concrete.length === 0) {
    const fallback = parts.map((p) => p.trim()).filter((p) => p.length > 2)
    return (fallback[0] ?? parts[0] ?? "").trim()
  }
  return concrete[0].trim()
}

function collapseRepeatedPhrases(s: string): string {
  let t = s
  for (let i = 0; i < 10; i++) {
    const next = t.replace(/(\b[\w']+(?:\s+[\w']+){1,3})\s+\1\b/gi, "$1")
    if (next === t) break
    t = next
  }
  return t
}

function stripTrailingNetIncomeCrumb(s: string): string {
  return s.replace(/\s+net income\s*$/i, "").trim()
}

function stripDuplicateTailWords(s: string): string {
  const words = s.trim().split(/\s+/)
  if (words.length < 4) return s
  for (let n = Math.min(4, Math.floor(words.length / 2)); n >= 2; n--) {
    const tail = words.slice(-n).join(" ").toLowerCase()
    const before = words.slice(0, -n)
    const prev = before.slice(-n).join(" ").toLowerCase()
    if (tail === prev) {
      return before.join(" ").trim()
    }
  }
  return s
}

export function cleanRawLabel(raw: string): string {
  if (!raw?.trim()) return raw ?? ""
  let s = raw.replace(/\s+/g, " ").trim()

  if (s.includes("|")) {
    const parts = s.split("|").map((p) => p.trim()).filter((p) => p.length > 1)
    const dedup: string[] = []
    const seen = new Set<string>()
    for (const p of parts) {
      const k = p.toLowerCase()
      if (!seen.has(k)) {
        seen.add(k)
        dedup.push(p)
      }
    }
    s = bestPipeSegment(dedup.length ? dedup : parts)
  }

  s = collapseRepeatedPhrases(s)
  s = stripTrailingNetIncomeCrumb(s)
  s = stripDuplicateTailWords(s)
  s = collapseRepeatedPhrases(s)

  const tokens = s.split(/\s+/)
  const out: string[] = []
  for (const t of tokens) {
    if (out.length === 0 || out[out.length - 1] !== t) out.push(t)
  }
  s = out.join(" ")

  return s.slice(0, 200).trim()
}
