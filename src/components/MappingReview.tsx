"use client"

import { useMemo, useState } from "react"
import type { COAAccount, MappedLineItem } from "@/types"
import { runningTotalsByProformaLine } from "@/services/proformaBuilder"
import { getProformaLineForAccount } from "@/services/proformaLineMap"
import { majorCategorySelectOptions } from "@/data/majorCategories"
import { useUploadPipelineStore } from "@/stores/uploadPipelineStore"
import MiniT12Sidebar from "@/components/MiniT12Sidebar"

function fmtMoney(n: number): string {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n)
}

function rowResolved(row: MappedLineItem): boolean {
  if (row.excluded) return true
  return row.status === "matched"
}

type Props = {
  onProceed?: () => void
}

export default function MappingReview({ onProceed }: Props) {
  const { mappedItems, setMappedItems, acceptAllBorderlineMatches, buildProformaFromMapped } =
    useUploadPipelineStore()
  const [showAutoMatched, setShowAutoMatched] = useState(false)

  const majorOptions = useMemo(() => majorCategorySelectOptions(), [])

  const { matchedRows, needsInputRows } = useMemo(() => {
    const matched: MappedLineItem[] = []
    const needs: MappedLineItem[] = []
    for (const r of mappedItems) {
      if (r.excluded) continue
      if (r.status === "matched") matched.push(r)
      else needs.push(r)
    }
    return { matchedRows: matched, needsInputRows: needs }
  }, [mappedItems])

  const autoMatchedOnly = matchedRows

  const matchedTotalValue = useMemo(
    () => autoMatchedOnly.reduce((s, r) => s + r.value, 0),
    [autoMatchedOnly]
  )

  const totals = useMemo(() => runningTotalsByProformaLine(mappedItems), [mappedItems])
  const totalLines = [...totals.entries()].sort(([a], [b]) => a.localeCompare(b))

  const allResolved = mappedItems.length > 0 && mappedItems.every(rowResolved)

  const patchRow = (id: string, patch: Partial<MappedLineItem>) => {
    setMappedItems((prev) => prev.map((r) => (r.id === id ? { ...r, ...patch } : r)))
  }

  const applyMajorCategory = (id: string, account: COAAccount) => {
    patchRow(id, {
      matchedAccount: account,
      proformaLine: getProformaLineForAccount(account),
      matchMethod: "manual",
      confidence: 0.99,
      status: "matched",
    })
  }

  if (mappedItems.length === 0) {
    return (
      <p className="text-sm text-gray-500 py-8 text-center">Parse a T-12 to categorize line items.</p>
    )
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_min(18rem,100%)] gap-6 lg:gap-8 items-start">
      <div className="min-w-0 max-w-full space-y-6 order-2 lg:order-1">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-sm text-gray-700">
            <span className="font-semibold text-emerald-700">{autoMatchedOnly.length}</span> lines auto-categorized
            {needsInputRows.length > 0 && (
              <>
                {" "}
                · <span className="font-semibold text-amber-700">{needsInputRows.length}</span> need a category or
                exclude
              </>
            )}
          </p>
          <p className="text-xs text-gray-500 mt-1">
            We map to major underwriting buckets (not individual GL codes). Only the short list below needs your input.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {needsInputRows.some((r) => r.status === "review") && (
            <button
              type="button"
              className="px-3 py-2 text-xs font-medium rounded-lg border border-gray-200 bg-white text-gray-700 hover:bg-gray-50"
              onClick={() => acceptAllBorderlineMatches()}
            >
              Accept all borderline matches
            </button>
          )}
          <button
            type="button"
            className="px-4 py-2 text-sm font-medium rounded-lg bg-gray-900 text-white disabled:opacity-40"
            disabled={!allResolved}
            onClick={() => (onProceed ? onProceed() : buildProformaFromMapped())}
          >
            Build proforma
          </button>
        </div>
      </div>

      {needsInputRows.length > 0 && (
        <div className="rounded-xl border border-amber-200 bg-amber-50/40 overflow-hidden min-w-0 max-w-full">
          <div className="px-4 py-3 border-b border-amber-100 bg-amber-50/80">
            <h3 className="text-sm font-semibold text-amber-900">Needs your input</h3>
            <p className="text-xs text-amber-800/80 mt-0.5">
              Pick a major category or exclude the line. Raw text from the PDF is cleaned for display.
            </p>
          </div>
          <div className="overflow-x-auto bg-white max-w-full min-w-0 touch-pan-x">
            <table className="min-w-full w-max max-w-none text-sm">
              <thead>
                <tr className="border-b border-gray-100 bg-gray-50 text-left text-xs uppercase tracking-wide text-gray-400">
                  <th className="px-3 py-2">Line description</th>
                  <th className="px-3 py-2 text-right">Amount</th>
                  <th className="px-3 py-2">Suggested category</th>
                  <th className="px-3 py-2">Assign category</th>
                  <th className="px-3 py-2">Exclude</th>
                </tr>
              </thead>
              <tbody>
                {needsInputRows.map((row) => (
                  <tr key={row.id} className="border-b border-gray-50">
                    <td className="px-3 py-2 max-w-xs">
                      <p className="text-gray-900 font-medium">{row.displayLabel}</p>
                      {row.displayLabel !== row.rawName && row.rawName.length > row.displayLabel.length + 5 && (
                        <p className="text-[10px] text-gray-400 mt-1 line-clamp-2" title={row.rawName}>
                          Source: {row.rawName.slice(0, 120)}
                          {row.rawName.length > 120 ? "…" : ""}
                        </p>
                      )}
                    </td>
                    <td className="px-3 py-2 text-right tabular-nums text-gray-800">{fmtMoney(row.value)}</td>
                    <td className="px-3 py-2 text-xs text-gray-600">
                      {row.matchedAccount ? row.proformaLine : "—"}
                      {row.status === "review" && (
                        <span className="block text-amber-700 mt-0.5">Borderline match — confirm or change</span>
                      )}
                    </td>
                    <td className="px-3 py-2 min-w-[14rem]">
                      <select
                        className="w-full border border-gray-200 rounded-md px-2 py-1.5 text-xs"
                        value=""
                        onChange={(e) => {
                          const pl = e.target.value
                          if (!pl) return
                          const opt = majorOptions.find((o) => o.proformaLine === pl)
                          if (opt) applyMajorCategory(row.id, opt.account)
                          e.target.value = ""
                        }}
                      >
                        <option value="">Choose major category…</option>
                        {majorOptions.map((o) => (
                          <option key={o.proformaLine} value={o.proformaLine}>
                            {o.label}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-3 py-2">
                      <label className="flex items-center gap-2 text-xs text-gray-600 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={!!row.excluded}
                          onChange={(e) => patchRow(row.id, { excluded: e.target.checked })}
                        />
                        Exclude
                      </label>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div className="rounded-xl border border-gray-200 bg-white overflow-hidden">
        <button
          type="button"
          className="w-full px-4 py-3 flex items-center justify-between text-left text-sm font-medium text-gray-800 hover:bg-gray-50"
          onClick={() => setShowAutoMatched((v) => !v)}
        >
          <span>
            Auto-matched lines ({autoMatchedOnly.length}) · {fmtMoney(matchedTotalValue)} total
          </span>
          <span className="text-gray-400">{showAutoMatched ? "▼" : "▶"}</span>
        </button>
        {showAutoMatched && (
          <div className="border-t border-gray-100 max-h-80 overflow-y-auto">
            <table className="min-w-full text-xs">
              <thead className="sticky top-0 bg-gray-50 text-gray-400 uppercase tracking-wide">
                <tr>
                  <th className="px-3 py-2 text-left">Description</th>
                  <th className="px-3 py-2 text-right">Amount</th>
                  <th className="px-3 py-2 text-left">Category</th>
                </tr>
              </thead>
              <tbody>
                {autoMatchedOnly.map((row) => (
                  <tr key={row.id} className="border-t border-gray-50">
                    <td className="px-3 py-1.5 text-gray-800 max-w-[14rem] truncate" title={row.displayLabel}>
                      {row.displayLabel}
                    </td>
                    <td className="px-3 py-1.5 text-right tabular-nums text-gray-600">{fmtMoney(row.value)}</td>
                    <td className="px-3 py-1.5 text-gray-600">{row.proformaLine}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div>
        <p className="text-xs font-medium text-gray-400 uppercase tracking-wide mb-2">Totals by category (matched only)</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
          {totalLines.map(([line, val]) => (
            <div
              key={line}
              className="rounded-lg border border-gray-100 bg-gray-50 px-3 py-2 text-sm flex justify-between gap-2"
            >
              <span className="text-gray-600 truncate">{line}</span>
              <span className="font-medium tabular-nums">{fmtMoney(val)}</span>
            </div>
          ))}
        </div>
      </div>
      </div>
      <div className="order-1 lg:order-2 min-w-0 w-full">
        <MiniT12Sidebar mappedItems={mappedItems} />
      </div>
    </div>
  )
}
