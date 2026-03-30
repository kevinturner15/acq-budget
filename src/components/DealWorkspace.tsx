"use client"

import { useCallback, useEffect, useState } from "react"
import Link from "next/link"
import type { Deal, ProformaData } from "@/lib/types"
import ProformaTab from "@/components/workspace/ProformaTab"
import FileUpload from "@/components/FileUpload"
import MappingReview from "@/components/MappingReview"
import ProformaView from "@/components/ProformaView"
import PropertyDashboard, { PropertyDashboardEmpty } from "@/components/PropertyDashboard"
import { useUploadPipelineStore } from "@/stores/uploadPipelineStore"

type Tab = "dashboard" | "upload" | "t12" | "operating"

export default function DealWorkspace({ deal: initial }: { deal: Deal }) {
  const [deal, setDeal] = useState(initial)
  const [tab, setTab] = useState<Tab>(() => (initial.proformaT12 ? "dashboard" : "upload"))
  const resetUpload = useUploadPipelineStore((s) => s.reset)
  const buildProformaFromMapped = useUploadPipelineStore((s) => s.buildProformaFromMapped)

  useEffect(() => {
    resetUpload()
  }, [deal.id, resetUpload])

  useEffect(() => {
    if (deal.proformaT12) {
      useUploadPipelineStore.setState({ proformaData: deal.proformaT12 })
    }
  }, [deal.id, deal.proformaT12])

  const patchDeal = useCallback(
    async (patch: Partial<Omit<Deal, "id" | "createdAt">>) => {
      const res = await fetch(`/api/deals/${deal.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      })
      if (!res.ok) return
      const next: Deal = await res.json()
      setDeal(next)
    },
    [deal.id]
  )

  const handleProformaFromT12 = useCallback(
    async (data: ProformaData) => {
      await patchDeal({ proformaT12: data })
      setTab("dashboard")
    },
    [patchDeal]
  )

  const onProceedClick = useCallback(() => {
    buildProformaFromMapped({
      unitCount: deal.units ?? undefined,
      propertyName: deal.name,
    })
    const p = useUploadPipelineStore.getState().proformaData
    if (p) void handleProformaFromT12(p)
  }, [buildProformaFromMapped, deal.name, deal.units, handleProformaFromT12])

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <header className="bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between gap-4">
        <div>
          <Link href="/" className="text-xs text-gray-400 hover:text-gray-600">
            ← Deals
          </Link>
          <h1 className="text-lg font-semibold text-gray-900 mt-1">{deal.name}</h1>
          <p className="text-sm text-gray-500">
            {deal.market}
            {deal.units != null && ` · ${deal.units} units`}
          </p>
        </div>
        <nav className="flex flex-wrap gap-1 rounded-lg bg-gray-100 p-1 justify-end">
          {(
            [
              ["dashboard", "Dashboard"],
              ["upload", "Upload & map"],
              ["t12", "T12 detail"],
              ["operating", "Operating proforma"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`px-3 py-1.5 text-sm font-medium rounded-md transition-colors ${
                tab === id ? "bg-white text-gray-900 shadow-sm" : "text-gray-500 hover:text-gray-800"
              }`}
            >
              {label}
            </button>
          ))}
        </nav>
      </header>

      <main
        className={`flex-1 w-full mx-auto py-8 ${
          tab === "operating"
            ? "max-w-none px-4 lg:px-8 w-full"
            : tab === "dashboard"
              ? "max-w-7xl px-6"
              : tab === "upload"
                ? "max-w-7xl px-6"
                : "max-w-5xl px-6"
        }`}
      >
        {tab === "dashboard" && (
          <div>
            <h2 className="text-sm font-medium text-slate-400 uppercase tracking-wide mb-6">Performance</h2>
            {deal.proformaT12 ? (
              <PropertyDashboard
                proforma={deal.proformaT12}
                propertyName={deal.name}
                units={deal.units}
                onGoToUpload={() => setTab("upload")}
              />
            ) : (
              <PropertyDashboardEmpty propertyName={deal.name} onGoToUpload={() => setTab("upload")} />
            )}
          </div>
        )}
        {tab === "upload" && (
          <div className="space-y-10">
            <section>
              <h2 className="text-sm font-medium text-gray-500 uppercase tracking-wide mb-4">Document</h2>
              <FileUpload />
            </section>
            <section>
              <h2 className="text-sm font-medium text-gray-500 uppercase tracking-wide mb-4">Mapping review</h2>
              <MappingReview onProceed={onProceedClick} />
            </section>
          </div>
        )}
        {tab === "t12" && (
          <div>
            <h2 className="text-sm font-medium text-gray-500 uppercase tracking-wide mb-4">T12 proforma (from upload)</h2>
            <ProformaView />
            {deal.proformaT12 && (
              <p className="mt-4 text-xs text-gray-400">Saved to this deal. Re-run mapping from the Upload tab to replace.</p>
            )}
          </div>
        )}
        {tab === "operating" && (
          <div className="h-[calc(100vh-8rem)] w-full min-w-0 border border-gray-200 rounded-xl overflow-hidden bg-white">
            <ProformaTab deal={deal} onUpdate={patchDeal} />
          </div>
        )}
      </main>
    </div>
  )
}
