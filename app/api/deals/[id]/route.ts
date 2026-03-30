import { deleteDeal, getDeal, updateDeal } from "@/lib/storage"
import type { Deal } from "@/lib/types"

type PatchBody = Partial<Omit<Deal, "id" | "createdAt">>

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params
  const deal = getDeal(id)
  if (!deal) return Response.json({ error: "Not found" }, { status: 404 })
  return Response.json(deal)
}

export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params
  const body = (await req.json()) as PatchBody
  const updated = updateDeal(id, body)
  if (!updated) return Response.json({ error: "Not found" }, { status: 404 })
  return Response.json(updated)
}

export async function DELETE(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params
  const ok = deleteDeal(id)
  if (!ok) return Response.json({ error: "Not found" }, { status: 404 })
  return new Response(null, { status: 204 })
}
