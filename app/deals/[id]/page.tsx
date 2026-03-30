import { notFound } from "next/navigation"
import DealWorkspace from "@/components/DealWorkspace"
import { getDeal } from "@/lib/storage"

export default async function DealPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const deal = getDeal(id)
  if (!deal) notFound()
  return <DealWorkspace deal={deal} />
}
