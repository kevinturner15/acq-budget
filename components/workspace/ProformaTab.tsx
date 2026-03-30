"use client"

import { Deal, Assumptions } from "@/lib/types"
import {
  buildOperatingYearGrid,
  calcProforma,
  fmtCurrency,
  fmtPct,
  fmtShort,
  type OperatingLineSnapshot,
} from "@/lib/proforma"

interface Props {
  deal: Deal
  onUpdate: (patch: Partial<Deal>) => Promise<void>
}

const SLIDERS: Array<{
  key: keyof Assumptions
  label: string
  min: number
  max: number
  step: number
  suffix: string
}> = [
  { key: "vacancyPct", label: "Vacancy", min: 0, max: 15, step: 0.5, suffix: "%" },
  { key: "rentGrowth", label: "Rent growth", min: 0, max: 10, step: 0.5, suffix: "%" },
  { key: "expenseGrowth", label: "Expense growth", min: 0, max: 10, step: 0.5, suffix: "%" },
  { key: "mgmtFeePct", label: "Mgmt fee", min: 2, max: 8, step: 0.25, suffix: "%" },
  { key: "capRate", label: "Going-in cap", min: 3, max: 9, step: 0.25, suffix: "%" },
  { key: "exitCapRate", label: "Exit cap", min: 3, max: 10, step: 0.25, suffix: "%" },
]

type LineKey = keyof OperatingLineSnapshot

const LINE_ROWS: Array<{
  key: LineKey
  label: string
  indent: boolean
  bold: boolean
  highlight: boolean
}> = [
  { key: "gpr", label: "Gross potential rent", indent: false, bold: false, highlight: false },
  { key: "vacancy", label: "Vacancy", indent: true, bold: false, highlight: false },
  { key: "otherInc", label: "Other income", indent: true, bold: false, highlight: false },
  { key: "egi", label: "Effective gross income", indent: false, bold: true, highlight: false },
  { key: "opexBase", label: "Operating expenses (excl. mgmt)", indent: false, bold: false, highlight: false },
  { key: "mgmtFee", label: "Management fee", indent: true, bold: false, highlight: false },
  { key: "totalOpex", label: "Total operating expenses", indent: false, bold: true, highlight: false },
  { key: "noi", label: "Net operating income", indent: false, bold: true, highlight: true },
]

function yearHeaderLabel(yearIndex: number): string {
  if (yearIndex === 1) return "Takeover"
  if (yearIndex === 2) return "Stabilization"
  return `Year ${yearIndex}`
}

function pick(s: OperatingLineSnapshot, k: LineKey): number {
  return s[k]
}

export default function ProformaTab({ deal, onUpdate }: Props) {
  const ass = deal.assumptions
  const p = calcProforma(deal)
  const grid = buildOperatingYearGrid(deal)
  const u = grid.units
  const nYears = grid.years.length
  const lastYear = grid.years[nYears - 1]

  const setAss = (key: keyof Assumptions, val: number | null) => {
    onUpdate({ assumptions: { ...ass, [key]: val } })
  }

  const projYearsVal = ass.projectionYears ?? 7
  const dataColShare = 85 / (nYears + 1)

  return (
    <div className="flex h-full overflow-hidden w-full min-w-0">
      <aside className="w-48 lg:w-52 flex-shrink-0 border-r border-gray-200 bg-white p-3 lg:p-4 overflow-y-auto">
        <p className="text-xs font-medium text-gray-400 uppercase tracking-wide mb-4">Assumptions</p>

        <div className="mb-5">
          <label className="block text-xs text-gray-500 mb-1">Projection years</label>
          <select
            className="input-base w-full"
            value={projYearsVal}
            onChange={(e) => setAss("projectionYears", parseInt(e.target.value, 10))}
          >
            {Array.from({ length: 10 }, (_, i) => i + 1).map((y) => (
              <option key={y} value={y}>
                {y} year{y !== 1 ? "s" : ""}
              </option>
            ))}
          </select>
          <p className="text-[10px] text-gray-400 mt-1">Operating proforma columns (max 10).</p>
        </div>

        {SLIDERS.map((s) => (
          <div key={String(s.key)} className="mb-5">
            <div className="flex justify-between mb-1">
              <span className="text-xs text-gray-500">{s.label}</span>
              <span className="text-xs font-medium text-gray-800">
                {Number(ass[s.key] ?? 0).toFixed(s.step < 1 ? 2 : 1)}
                {s.suffix}
              </span>
            </div>
            <input
              type="range"
              min={s.min}
              max={s.max}
              step={s.step}
              value={Number(ass[s.key] ?? 0)}
              onChange={(e) => setAss(s.key, parseFloat(e.target.value))}
              className="w-full accent-blue-600"
            />
          </div>
        ))}
        <div className="border-t border-gray-100 pt-4">
          <label className="block text-xs text-gray-500 mb-1">Purchase price</label>
          <input
            type="number"
            placeholder="e.g. 12500000"
            value={ass.purchasePrice ?? ""}
            onChange={(e) => setAss("purchasePrice", parseFloat(e.target.value) || null)}
            className="input-base text-xs"
          />
        </div>
      </aside>

      <div className="flex-1 overflow-y-auto p-4 lg:p-6 min-w-0 w-full">
        <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4">
          <h2 className="text-sm font-semibold text-gray-900">Operating proforma</h2>
          <p className="text-xs text-gray-500">
            {nYears}-year view · T12 from upload · Year 1 = underwritten · growth compounds annually
          </p>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
          {[
            { label: "Underwritten NOI (Yr 1)", val: fmtCurrency(p.uwNoi) },
            { label: `NOI year ${nYears}`, val: fmtCurrency(lastYear.noi) },
            { label: `Implied value (${Number(ass.capRate).toFixed(2)}% cap)`, val: fmtShort(p.impliedValue) },
            { label: "Expense ratio (Yr 1)", val: fmtPct(p.expenseRatio) },
          ].map((k) => (
            <div key={k.label} className="bg-gray-50 rounded-xl p-4">
              <p className="text-xs text-gray-400 mb-1">{k.label}</p>
              <p className="text-xl font-medium text-gray-900">{k.val}</p>
            </div>
          ))}
        </div>

        <div className="card overflow-hidden mb-4 w-full">
          <div className="w-full max-sm:overflow-x-auto">
            <table className="w-full text-xs sm:text-sm border-collapse table-fixed">
              <colgroup>
                <col style={{ width: "15%" }} />
                <col style={{ width: `${dataColShare}%` }} />
                {grid.years.map((yr) => (
                  <col key={yr.yearIndex} style={{ width: `${dataColShare}%` }} />
                ))}
              </colgroup>
              <thead>
                <tr className="bg-gray-50 border-b border-gray-100">
                  <th className="sticky left-0 z-10 bg-gray-50 px-2 sm:px-3 py-2 sm:py-2.5 text-left text-[10px] sm:text-xs font-medium text-gray-400 uppercase tracking-wide border-r border-gray-100 align-bottom">
                    Line item
                  </th>
                  <th className="px-1 sm:px-2 py-2 sm:py-2.5 text-right text-[10px] sm:text-xs font-medium text-gray-400 uppercase tracking-wide border-r-2 border-gray-200 bg-gray-50 align-bottom">
                    T12
                  </th>
                  {grid.years.map((yr) => (
                    <th
                      key={yr.yearIndex}
                      className="px-1 sm:px-2 py-2 sm:py-2.5 text-right text-[10px] sm:text-xs font-medium text-gray-500 uppercase tracking-wide align-bottom leading-tight"
                    >
                      <span className="text-gray-800">Y{yr.yearIndex}</span>
                      <span className="block font-normal text-[9px] sm:text-[10px] text-gray-400 normal-case tracking-normal line-clamp-2">
                        {yearHeaderLabel(yr.yearIndex)}
                      </span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {LINE_ROWS.map((row) => (
                  <tr
                    key={row.key}
                    className={`border-b border-gray-50 ${row.highlight ? "bg-blue-50/60" : ""}`}
                  >
                    <td
                      className={`sticky left-0 z-10 px-2 sm:px-3 py-1.5 sm:py-2 border-r border-gray-100 text-[11px] sm:text-sm ${
                        row.highlight ? "bg-blue-50/90 font-medium text-blue-800" : "bg-white"
                      } ${row.bold && !row.highlight ? "font-medium text-gray-900" : "text-gray-800"} ${row.indent ? "pl-4 sm:pl-7" : ""}`}
                    >
                      {row.key === "vacancy"
                        ? `${row.label} (${Number(ass.vacancyPct ?? 0).toFixed(1)}%)`
                        : row.key === "mgmtFee"
                          ? `${row.label} (${Number(ass.mgmtFeePct ?? 0).toFixed(2)}%)`
                          : row.label}
                    </td>
                    <td
                      className={`px-1 sm:px-2 py-1.5 sm:py-2 text-right tabular-nums text-[11px] sm:text-sm border-r-2 border-gray-200 ${
                        row.highlight ? "text-blue-800 font-medium" : "text-gray-600"
                      }`}
                    >
                      {fmtCurrency(pick(grid.t12, row.key))}
                    </td>
                    {grid.years.map((yr) => (
                      <td
                        key={`${row.key}-${yr.yearIndex}`}
                        className={`px-1 sm:px-2 py-1.5 sm:py-2 text-right tabular-nums text-[11px] sm:text-sm ${
                          row.highlight ? "text-blue-800 font-medium" : "text-gray-800"
                        }`}
                      >
                        {fmtCurrency(pick(yr, row.key))}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="bg-gray-50 rounded-xl px-5 py-3 flex flex-wrap gap-6 text-sm">
          <div>
            <span className="text-gray-400 text-xs">Actual NOI / unit </span>
            <span className="font-medium text-gray-800">{fmtCurrency(p.actNoiPerUnit)}</span>
          </div>
          <div>
            <span className="text-gray-400 text-xs">UW NOI / unit (Yr 1) </span>
            <span className="font-medium text-gray-800">{fmtCurrency(p.uwNoiPerUnit)}</span>
          </div>
          <div>
            <span className="text-gray-400 text-xs">NOI / unit (Yr {nYears}) </span>
            <span className="font-medium text-gray-800">{fmtCurrency(lastYear.noi / u)}</span>
          </div>
          {p.actCapRate !== null && (
            <div>
              <span className="text-gray-400 text-xs">Actual cap rate </span>
              <span className="font-medium text-gray-800">{fmtPct(p.actCapRate)}</span>
            </div>
          )}
          {p.uwCapRate !== null && (
            <div>
              <span className="text-gray-400 text-xs">UW cap rate </span>
              <span className="font-medium text-gray-800">{fmtPct(p.uwCapRate)}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
