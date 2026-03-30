"use client"

import { useMemo } from "react"
import type { MappedLineItem } from "@/types"
import { buildMappingPreviewProforma } from "@/services/proformaBuilder"

function fmtMoney(n: number): string {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n)
}

type RowProps = {
  label: string
  sublabel?: string
  amount: number
  strong?: boolean
  muted?: boolean
}

function Row({ label, sublabel, amount, strong, muted }: RowProps) {
  return (
    <tr className={muted ? "text-gray-400" : ""}>
      <td className="py-1 pr-2 align-top">
        <div className={`text-[11px] leading-snug ${strong ? "font-semibold text-gray-900" : "text-gray-700"}`}>{label}</div>
        {sublabel && <div className="text-[9px] text-gray-500 leading-tight mt-0.5">{sublabel}</div>}
      </td>
      <td
        className={`py-1 text-right tabular-nums whitespace-nowrap align-top ${strong ? "font-semibold text-gray-900" : "text-gray-800"}`}
      >
        {fmtMoney(amount)}
      </td>
    </tr>
  )
}

type Props = {
  mappedItems: MappedLineItem[]
}

export default function MiniT12Sidebar({ mappedItems }: Props) {
  const p = useMemo(() => buildMappingPreviewProforma(mappedItems), [mappedItems])
  const otherIncomeCombined = p.otherIncome + p.rubs + p.commercialIncome

  return (
    <aside className="w-full max-w-md mx-auto lg:mx-0 lg:max-w-none lg:w-full rounded-xl border border-slate-200 bg-slate-100 overflow-hidden relative z-0">
      <div className="px-3 py-2.5 border-b border-slate-200/80 bg-white/90">
        <h3 className="text-xs font-semibold text-slate-800 tracking-tight">T-12 check</h3>
        <p className="text-[10px] text-slate-500 mt-0.5 leading-snug">
          Live totals from categorized lines (incl. borderline matches). Excludes excluded and unmatched rows.
        </p>
      </div>
      <div className="px-2 py-2 max-h-[calc(100vh-8rem)] overflow-y-auto">
        <table className="w-full border-collapse">
          <tbody>
            <Row label="Market rent" amount={p.grossPotentialRent} />
            <Row
              label="Total rents"
              sublabel="Market rent less physical and economic vacancy (and loss-to-lease / model units in import)"
              amount={p.effectiveGrossRent}
            />
            <Row
              label="Other income"
              sublabel={
                p.rubs + p.commercialIncome > 0
                  ? "Includes other resident, RUBS, and commercial lines"
                  : "Other resident income"
              }
              amount={otherIncomeCombined}
            />
            <Row label="Total income" amount={p.totalIncome} strong />
            <tr>
              <td colSpan={2} className="py-1.5">
                <div className="border-t border-slate-200/90" />
              </td>
            </tr>
            <Row label="Leasing and advertising" amount={p.leasingAdvertising} />
            <Row label="General and administrative" amount={p.generalAdministrative} />
            <Row label="Payroll" amount={p.payroll} />
            <Row label="Maintenance and grounds" amount={p.repairsMaintenance} />
            <Row label="Utility expense" amount={p.utilities} />
            <Row label="Property insurance" amount={p.propertyInsurance} />
            <Row label="Management fee" amount={p.managementFee} />
            <Row label="Property tax" amount={p.propertyTax} />
            <tr>
              <td colSpan={2} className="py-1.5">
                <div className="border-t border-slate-200/90" />
              </td>
            </tr>
            <Row label="Total expenses" amount={p.totalOperatingExpenses} strong />
            <Row label="Net operating income" amount={p.noi} strong />
          </tbody>
        </table>
      </div>
    </aside>
  )
}
