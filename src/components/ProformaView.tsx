"use client"

import { useUploadPipelineStore } from "@/stores/uploadPipelineStore"

function fmt(n: number): string {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n)
}

type Row = { label: string; val: number; bold?: boolean; highlight?: boolean }

export default function ProformaView() {
  const proformaData = useUploadPipelineStore((s) => s.proformaData)

  if (!proformaData) {
    return (
      <p className="text-sm text-gray-500 py-8 text-center">
        Complete mapping review and click &quot;Proceed to proforma&quot; to see totals.
      </p>
    )
  }

  const p = proformaData

  const incomeRows: Row[] = [
    { label: "Gross potential rent", val: p.grossPotentialRent },
    { label: "Loss to lease / gain to lease (deducted in EGR)", val: p.lossToLease },
    { label: "Physical vacancy (deducted in EGR)", val: p.physicalVacancy },
    { label: "Economic vacancy / concessions (deducted in EGR)", val: p.economicVacancy },
    { label: "Model / employee units (deducted in EGR)", val: p.modelEmployeeUnits },
    { label: "Effective gross rent", val: p.effectiveGrossRent, bold: true },
    { label: "Other income", val: p.otherIncome },
    { label: "RUBS / utility reimbursement", val: p.rubs },
    { label: "Commercial income", val: p.commercialIncome },
    { label: "Total income", val: p.totalIncome, bold: true },
  ]

  const expRows: Row[] = [
    { label: "Payroll", val: p.payroll },
    { label: "Utilities", val: p.utilities },
    { label: "Leasing & advertising", val: p.leasingAdvertising },
    { label: "General & administrative", val: p.generalAdministrative },
    { label: "Repairs & maintenance (incl. turnover & contracts)", val: p.repairsMaintenance },
    { label: "Property insurance", val: p.propertyInsurance },
    { label: "Management fee", val: p.managementFee },
    { label: "Property tax", val: p.propertyTax },
    { label: "Total operating expenses", val: p.totalOperatingExpenses, bold: true },
    { label: "Net operating income", val: p.noi, bold: true, highlight: true },
    { label: "CapEx / reserves", val: p.capexReserves },
    { label: "Asset management fee", val: p.assetManagementFee },
    { label: "Debt service", val: p.debtService },
  ]

  return (
    <div className="space-y-4">
      {(p.propertyName || p.period) && (
        <div className="text-sm text-gray-600">
          {p.propertyName && <span className="font-medium text-gray-900">{p.propertyName}</span>}
          {p.period && <span className="ml-2">{p.period}</span>}
        </div>
      )}
      <div className="card overflow-hidden mb-4">
        <div className="px-5 py-2.5 bg-gray-50 border-b border-gray-100">
          <span className="text-xs font-medium text-gray-400 uppercase tracking-wide">Income</span>
        </div>
        {incomeRows.map((r) => (
          <div
            key={r.label}
            className={`grid grid-cols-[2fr_1fr] px-5 py-2 border-b border-gray-50 last:border-0 ${r.highlight ? "bg-blue-50 py-3" : ""}`}
          >
            <span className={`text-sm ${r.bold ? "font-medium" : ""} text-gray-800`}>{r.label}</span>
            <span className={`text-sm text-right tabular-nums ${r.bold ? "font-medium" : ""} ${r.highlight ? "text-blue-700" : "text-gray-800"}`}>
              {fmt(r.val)}
            </span>
          </div>
        ))}
      </div>
      <div className="card overflow-hidden">
        <div className="px-5 py-2.5 bg-gray-50 border-b border-gray-100">
          <span className="text-xs font-medium text-gray-400 uppercase tracking-wide">Expenses &amp; below NOI</span>
        </div>
        {expRows.map((r) => (
          <div
            key={r.label}
            className={`grid grid-cols-[2fr_1fr] px-5 py-2 border-b border-gray-50 last:border-0 ${r.highlight ? "bg-blue-50 py-3" : ""}`}
          >
            <span className={`text-sm ${r.bold ? "font-medium" : ""} text-gray-800`}>{r.label}</span>
            <span className={`text-sm text-right tabular-nums ${r.bold ? "font-medium" : ""} ${r.highlight ? "text-blue-700" : "text-gray-800"}`}>
              {fmt(r.val)}
            </span>
          </div>
        ))}
      </div>
      <p className="text-xs text-gray-400">Source: {p.source}. Values are stored as positive magnitudes from the T12.</p>
    </div>
  )
}
