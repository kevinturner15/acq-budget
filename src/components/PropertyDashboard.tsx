"use client"

import type { ProformaData } from "@/types"
import { buildDashboardSnapshot } from "@/lib/dashboardMetrics"

const BLUE = "#1e3a5f"
const BLUE_MID = "#2563eb"
const GREEN = "#059669"
const GREEN_LIGHT = "#10b981"
const MUTED = "#e2e8f0"

function fmtCurrency(n: number): string {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n)
}

function fmtCompact(n: number): string {
  if (Math.abs(n) >= 1_000_000) return `$${(n / 1_000_000).toFixed(1)}M`
  if (Math.abs(n) >= 1_000) return `$${(n / 1_000).toFixed(0)}k`
  return fmtCurrency(n)
}

function DonutGauge({
  pct,
  label,
  accent,
  sublabel,
}: {
  pct: number
  label: string
  accent: string
  sublabel?: string
}) {
  const p = Math.min(100, Math.max(0, pct))
  const deg = (p / 100) * 360
  return (
    <div className="flex flex-col items-center text-center px-2">
      <div className="relative h-[7.5rem] w-[7.5rem]">
        <div
          className="absolute inset-0 rounded-full"
          style={{
            background: `conic-gradient(${accent} ${deg}deg, ${MUTED} ${deg}deg)`,
          }}
        />
        <div className="absolute inset-[14px] flex flex-col items-center justify-center rounded-full bg-white shadow-inner">
          <span className="text-xl font-semibold tabular-nums" style={{ color: BLUE }}>
            {p.toFixed(0)}%
          </span>
          {sublabel && <span className="text-[10px] text-slate-400 leading-tight mt-0.5">{sublabel}</span>}
        </div>
      </div>
      <p className="mt-3 text-xs font-medium text-slate-600 max-w-[9rem] leading-snug">{label}</p>
    </div>
  )
}

function HorizontalBars({
  title,
  subtitle,
  rows,
  barColor,
}: {
  title: string
  subtitle: string
  rows: { label: string; value: number }[]
  barColor: string
}) {
  const max = Math.max(...rows.map((r) => r.value), 1)
  return (
    <div className="rounded-2xl bg-white p-5 shadow-sm border border-slate-100 h-full">
      <h3 className="text-sm font-semibold text-slate-800">{title}</h3>
      <p className="text-xs text-slate-400 mt-0.5 mb-4">{subtitle}</p>
      <div className="space-y-3">
        {rows.map((r) => (
          <div key={r.label}>
            <div className="flex justify-between text-xs mb-1">
              <span className="text-slate-600 truncate pr-2">{r.label}</span>
              <span className="text-slate-800 font-medium tabular-nums shrink-0">{fmtCompact(r.value)}</span>
            </div>
            <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
              <div
                className="h-full rounded-full transition-all"
                style={{
                  width: `${Math.min(100, (r.value / max) * 100)}%`,
                  backgroundColor: barColor,
                }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

function StackedOpex({ slices, total }: { slices: { label: string; value: number; color: string }[]; total: number }) {
  if (slices.length === 0) {
    return (
      <div className="rounded-2xl bg-white p-5 shadow-sm border border-slate-100 h-full flex items-center justify-center text-sm text-slate-400">
        No operating expense detail
      </div>
    )
  }
  return (
    <div className="rounded-2xl bg-white p-5 shadow-sm border border-slate-100 h-full">
      <h3 className="text-sm font-semibold text-slate-800">OPEX composition</h3>
      <p className="text-xs text-slate-400 mt-0.5 mb-4">Share of total operating expenses</p>
      <div className="h-8 rounded-lg overflow-hidden flex mb-4">
        {slices.map((s) => (
          <div
            key={s.label}
            title={`${s.label}: ${fmtCurrency(s.value)}`}
            style={{
              width: `${(s.value / total) * 100}%`,
              backgroundColor: s.color,
              minWidth: s.value > 0 ? "4px" : 0,
            }}
          />
        ))}
      </div>
      <ul className="space-y-2 text-xs">
        {slices.map((s) => (
          <li key={s.label} className="flex justify-between gap-2">
            <span className="flex items-center gap-2 text-slate-600 truncate">
              <span className="w-2 h-2 rounded-sm shrink-0" style={{ backgroundColor: s.color }} />
              {s.label}
            </span>
            <span className="text-slate-800 tabular-nums shrink-0">{((s.value / total) * 100).toFixed(0)}%</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

function IncomeStatementPanel({
  rows,
  period,
}: {
  rows: { label: string; value: number }[]
  period: string
}) {
  const emphasis = new Set(["Total income", "Total operating expenses", "Net operating income"])
  return (
    <div className="rounded-2xl bg-white p-5 shadow-sm border border-slate-100 h-full flex flex-col">
      <h3 className="text-sm font-semibold text-slate-800">Income statement</h3>
      <p className="text-xs text-slate-400 mt-0.5 mb-4">{period}</p>
      <div className="flex-1 overflow-y-auto max-h-[420px] pr-1">
        <table className="w-full text-xs">
          <tbody>
            {rows.map((r) => {
              const bold = emphasis.has(r.label)
              return (
                <tr key={r.label} className={bold ? "border-t border-slate-100" : ""}>
                  <td className={`py-2 pr-2 text-slate-600 ${bold ? "font-semibold text-slate-800 pt-3" : ""}`}>
                    {r.label}
                  </td>
                  <td
                    className={`py-2 text-right tabular-nums ${bold ? "font-semibold text-slate-900 pt-3" : "text-slate-800"}`}
                  >
                    {fmtCurrency(r.value)}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export default function PropertyDashboard({
  proforma,
  propertyName,
  units,
  onGoToUpload,
}: {
  proforma: ProformaData
  propertyName: string
  units: number | null
  onGoToUpload?: () => void
}) {
  const snap = buildDashboardSnapshot(proforma, units)

  const incomeTrendRows = snap.incomeRows.filter((r) => r.label !== "Total income")
  const topExpenseRows = snap.expenseRows
    .filter((r) => !["Total operating expenses", "Net operating income", "CapEx / reserves", "Asset management", "Debt service"].includes(r.label))
    .slice(0, 6)

  return (
    <div className="space-y-6">
      <div className="rounded-2xl bg-gradient-to-br from-slate-50 to-white border border-slate-100 px-6 py-5 shadow-sm">
        <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400">Property performance</p>
        <h2 className="text-xl font-semibold text-slate-900 mt-1">{propertyName}</h2>
        <p className="text-sm text-slate-500 mt-0.5">{snap.periodLabel}</p>
        <div className="flex flex-wrap gap-6 mt-4 text-xs text-slate-600">
          {snap.incomePerUnit != null && (
            <div>
              <span className="text-slate-400">Income / unit </span>
              <span className="font-semibold text-slate-800">{fmtCurrency(snap.incomePerUnit)}</span>
            </div>
          )}
          {snap.noiPerUnit != null && (
            <div>
              <span className="text-slate-400">NOI / unit </span>
              <span className="font-semibold text-emerald-700">{fmtCurrency(snap.noiPerUnit)}</span>
            </div>
          )}
          <div>
            <span className="text-slate-400">Total income </span>
            <span className="font-semibold text-slate-800">{fmtCurrency(snap.totalIncome)}</span>
          </div>
          <div>
            <span className="text-slate-400">NOI </span>
            <span className="font-semibold text-emerald-700">{fmtCurrency(snap.noi)}</span>
          </div>
        </div>
      </div>

      <div className="rounded-2xl bg-white border border-slate-100 shadow-sm px-4 py-8 sm:px-8">
        <p className="text-center text-xs font-medium text-slate-400 uppercase tracking-wide mb-6">Key metrics</p>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 justify-items-center">
          <DonutGauge pct={snap.noiMarginPct} label="NOI margin" accent={GREEN} sublabel="of income" />
          <DonutGauge pct={snap.opexRatioPct} label="Operating expense ratio" accent={BLUE_MID} sublabel="of income" />
          <DonutGauge pct={snap.incomeCapturePct} label="Income capture" accent={GREEN_LIGHT} sublabel="vs GPR" />
          <DonutGauge pct={snap.belowLinePct} label="Below-the-line load" accent="#64748b" sublabel="CapEx + AM + debt" />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <HorizontalBars
          title="Income build-up"
          subtitle="T12 amounts (largest category normalized)"
          rows={incomeTrendRows}
          barColor={BLUE}
        />
        <StackedOpex slices={snap.opexSlices} total={snap.totalOpex || 1} />
        <IncomeStatementPanel rows={snap.expenseRows} period={snap.periodLabel} />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <HorizontalBars
          title="Largest operating expenses"
          subtitle="Absolute T12 spend"
          rows={topExpenseRows}
          barColor={BLUE_MID}
        />
        <div className="rounded-2xl bg-white p-5 shadow-sm border border-slate-100 border-dashed">
          <h3 className="text-sm font-semibold text-slate-800">Rent roll &amp; occupancy</h3>
          <p className="text-xs text-slate-400 mt-1 mb-4">Upload a rent roll to unlock unit mix, occupancy trend, and lease expiration exposure.</p>
          <div className="rounded-xl bg-slate-50 border border-slate-100 p-6 text-center">
            <p className="text-sm text-slate-500">Coming next: rent roll parse → dashboard KPIs</p>
            {onGoToUpload && (
              <button
                type="button"
                onClick={onGoToUpload}
                className="mt-4 text-xs font-medium text-blue-600 hover:text-blue-800"
              >
                Go to Upload &amp; map →
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export function PropertyDashboardEmpty({
  propertyName,
  onGoToUpload,
}: {
  propertyName: string
  onGoToUpload?: () => void
}) {
  return (
    <div className="rounded-2xl border-2 border-dashed border-slate-200 bg-gradient-to-b from-slate-50 to-white px-8 py-16 text-center">
      <p className="text-sm font-medium text-slate-700">{propertyName}</p>
      <p className="text-sm text-slate-500 mt-2 max-w-md mx-auto">
        Upload and map a T-12 or operating statement to populate your performance dashboard—NOI margin, OPEX mix, and a full income statement summary.
      </p>
      <button
        type="button"
        className="mt-6 px-4 py-2 text-sm font-medium rounded-lg text-white shadow-sm"
        style={{ backgroundColor: BLUE_MID }}
        onClick={onGoToUpload}
      >
        Upload documents
      </button>
    </div>
  )
}
