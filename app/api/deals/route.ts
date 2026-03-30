import { getDeals, createDeal } from "@/lib/storage"

export async function GET() {
  return Response.json(getDeals())
}

export async function POST(req: Request) {
  const { name, market, units } = await req.json()
  if (!name || !market) {
    return Response.json({ error: "name and market are required" }, { status: 400 })
  }
  const deal = createDeal({ name, market, units: units ?? null })
  return Response.json(deal, { status: 201 })
}
