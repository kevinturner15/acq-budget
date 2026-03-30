"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { Deal } from "@/lib/types"
import NewDealModal from "@/components/deals/NewDealModal"
import DealCard from "@/components/deals/DealCard"

export default function Dashboard() {
  const router = useRouter()
  const [deals, setDeals] = useState<Deal[]>([])
  const [loading, setLoading] = useState(true)
  const [showNew, setShowNew] = useState(false)

  const fetchDeals = async () => {
    const res = await fetch("/api/deals")
    if (res.ok) setDeals(await res.json())
    setLoading(false)
  }

  useEffect(() => { fetchDeals() }, [])

  const handleCreate = async (data: { name: string; market: string; units: number | null }) => {
    const res = await fetch("/api/deals", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    })
    if (res.ok) {
      const deal: Deal = await res.json()
      setShowNew(false)
      router.push(`/deals/${deal.id}`)
    }
  }

  const handleDelete = async (id: string) => {
    await fetch(`/api/deals/${id}`, { method: "DELETE" })
    setDeals(prev => prev.filter(d => d.id !== id))
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200 px-8 py-4 flex items-center justify-between">
        <div>
          <h1 className="text-lg font-semibold text-gray-900">Underwriting</h1>
          <p className="text-sm text-gray-500">Multifamily &amp; student housing</p>
        </div>
        <button className="btn-primary" onClick={() => setShowNew(true)}>
          + New deal
        </button>
      </header>

      <main className="px-8 py-8 max-w-6xl mx-auto">
        {loading ? (
          <div className="text-sm text-gray-400">Loading deals…</div>
        ) : deals.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-24 text-center">
            <div className="text-4xl mb-4">◻</div>
            <p className="text-gray-500 text-sm mb-6">
              No deals yet. Create your first one to get started.
            </p>
            <button className="btn-primary" onClick={() => setShowNew(true)}>
              + New deal
            </button>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-sm font-medium text-gray-500 uppercase tracking-wide">
                {deals.length} deal{deals.length !== 1 ? "s" : ""}
              </h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {deals.map(d => (
                <DealCard
                  key={d.id}
                  deal={d}
                  onClick={() => router.push(`/deals/${d.id}`)}
                  onDelete={() => handleDelete(d.id)}
                />
              ))}
            </div>
          </>
        )}
      </main>

      {showNew && (
        <NewDealModal onSubmit={handleCreate} onClose={() => setShowNew(false)} />
      )}
    </div>
  )
}