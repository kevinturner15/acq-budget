import Fuse from "fuse.js"
import coaData from "@/data/coa.json"
import { keywordRules } from "@/data/keywordRules"
import type { COAAccount, MappedLineItem, MappedStatus, MatchMethod, RawLineItem } from "@/types"
import { getProformaLineForAccount } from "@/services/proformaLineMap"
import { cleanRawLabel } from "@/services/lineLabelSanitizer"
import { v4 as uuidv4 } from "uuid"

const GL_CODE_RE = /\b(\d{4}-\d{4})\b/

/** Auto-accepted fuzzy matches (Fuse score must be below this — lower = stricter). */
const FUZZY_AUTO_MAX = 0.34
/** Borderline fuzzy — still matched but user can spot-check in “needs input” if we ever surface it; currently auto-accept at lower confidence. */
const FUZZY_REVIEW_MAX = 0.48

function normalizeName(s: string): string {
  return s
    .toLowerCase()
    .replace(/[^\w\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
}

function extractGlCode(text: string): string | null {
  const m = text.match(GL_CODE_RE)
  return m?.[1] ?? null
}

function findByCode(accounts: COAAccount[], code: string): COAAccount | undefined {
  return accounts.find((a) => a.code === code)
}

function findByKeywordCategory(accounts: COAAccount[], category: string, subcategory: string): COAAccount | null {
  const hit = accounts.find((a) => a.category === category && a.subcategory === subcategory)
  if (hit) return hit
  return {
    code: "—",
    name: `${category} — ${subcategory}`,
    category,
    subcategory,
  }
}

function fuseConfidence(score: number | undefined): number {
  if (score === undefined) return 0
  return Math.max(0, Math.min(1, 1 - score))
}

export function loadCoaAccounts(): COAAccount[] {
  return coaData as COAAccount[]
}

function resolveStatus(method: MatchMethod, fuzzyScore: number | undefined): MappedStatus {
  if (method === "unmatched") return "unmatched"
  if (method === "fuzzy" && fuzzyScore !== undefined && fuzzyScore >= FUZZY_AUTO_MAX) return "review"
  return "matched"
}

export function mapItems(rawItems: RawLineItem[], accounts: COAAccount[]): MappedLineItem[] {
  const fuse = new Fuse(accounts, {
    keys: ["name"],
    threshold: 0.48,
    ignoreLocation: true,
    minMatchCharLength: 2,
  })

  return rawItems.map((item) => {
    const rawName = item.rawName
    const displayLabel = cleanRawLabel(rawName)
    const matchText = displayLabel || rawName
    const code = extractGlCode(rawName) ?? extractGlCode(matchText)

    let matched: COAAccount | null = null
    let method: MatchMethod = "unmatched"
    let confidence = 0
    let fuzzyScore: number | undefined

    if (code) {
      const byCode = findByCode(accounts, code)
      if (byCode) {
        matched = byCode
        method = "code"
        confidence = 1
      }
    }

    if (!matched) {
      const norm = normalizeName(matchText)
      const exact = accounts.find((a) => normalizeName(a.name) === norm)
      if (exact) {
        matched = exact
        method = "exact"
        confidence = 0.96
      }
    }

    if (!matched) {
      const lower = matchText.toLowerCase()
      for (const rule of keywordRules) {
        if (rule.keywords.some((k) => lower.includes(k))) {
          matched = findByKeywordCategory(accounts, rule.category, rule.subcategory)
          method = "keyword"
          confidence = 0.9
          break
        }
      }
    }

    if (!matched) {
      const norm = normalizeName(matchText)
      const results = fuse.search(norm, { limit: 1 })
      const top = results[0]
      if (top?.score !== undefined && top.score < FUZZY_REVIEW_MAX) {
        matched = top.item
        method = "fuzzy"
        fuzzyScore = top.score
        confidence = fuseConfidence(top.score)
        if (top.score < FUZZY_AUTO_MAX) {
          confidence = Math.max(confidence, 0.88)
        }
      }
    }

    if (!matched) {
      return {
        id: uuidv4(),
        rawName,
        displayLabel,
        value: item.value,
        matchedAccount: null,
        proformaLine: "Unmatched",
        matchMethod: "unmatched",
        confidence: 0,
        status: "unmatched",
      }
    }

    const proformaLine = getProformaLineForAccount(matched)
    const status = resolveStatus(method, fuzzyScore)

    return {
      id: uuidv4(),
      rawName,
      displayLabel,
      value: item.value,
      matchedAccount: matched,
      proformaLine,
      matchMethod: method,
      confidence,
      status,
    }
  })
}
