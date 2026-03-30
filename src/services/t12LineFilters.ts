import { cleanRawLabel } from "@/services/lineLabelSanitizer"

/**
 * Rows that are section/statement totals. Keeping them alongside detail lines double-counts
 * when we sum into the proforma (e.g. EGI + Pickleball Income).
 *
 * Uses cleaned labels (pipe paths, crumbs) so we match the T-12 caption, not merged PDF hierarchy.
 */
export function isRollupOrStatementTotalLabel(label: string): boolean {
  const t = cleanRawLabel(label)
    .toLowerCase()
    .replace(/\s+/g, " ")
    .replace(/\|/g, " ")
    .trim()
  if (t.length < 2) return true

  if (t === "property cash flow" || t === "net property cash flow") return true

  const rollups: RegExp[] = [
    /\beffective gross income\b/,
    /\btotal income\b/,
    /\btotal rents\b/,
    /\btotal rental income\b/,
    /\btotal operating expenses?\b/,
    /\btotal expenses\b/,
    /\btotal opex\b/,
    /\bnet operating income\b/,
    /\bnet property cash flow\b/,
    /\bcash flow from operations\b/,
    /\boperating income\b/,
    /\bebitda\b/,
    /\bebit\b/,
    /\bnet income\b/,
    /\bprofit \(loss\)/i,
    /\brevenue before/i,
    /\bgrand total\b/,
    /\btotal revenue\b/,
    /\btotal for\b/i,
  ]

  if (rollups.some((re) => re.test(t))) return true
  if (t === "noi" || t.startsWith("noi ")) return true
  if (t === "egi" || t.startsWith("egi ")) return true

  return false
}
