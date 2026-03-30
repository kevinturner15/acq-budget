import { create } from "zustand"
import type { COAAccount, MappedLineItem, ProformaData, RawLineItem } from "@/types"
import { loadCoaAccounts, mapItems } from "@/services/coaMapper"
import { parseExcel, parsePDF } from "@/services/documentParser"
import { buildProforma } from "@/services/proformaBuilder"

type UploadState = {
  coaAccounts: COAAccount[]
  rawItems: RawLineItem[]
  mappedItems: MappedLineItem[]
  proformaData: ProformaData | null
  parseError: string | null
  parsing: boolean
  lastFile: { name: string; size: number; type: string } | null
  setMappedItems: (updater: MappedLineItem[] | ((prev: MappedLineItem[]) => MappedLineItem[])) => void
  parseFile: (file: File) => Promise<void>
  acceptAllBorderlineMatches: () => void
  buildProformaFromMapped: (meta?: Partial<Pick<ProformaData, "propertyName" | "period" | "unitCount">>) => void
  reset: () => void
}

const initial = () => ({
  coaAccounts: loadCoaAccounts(),
  rawItems: [] as RawLineItem[],
  mappedItems: [] as MappedLineItem[],
  proformaData: null as ProformaData | null,
  parseError: null as string | null,
  parsing: false,
  lastFile: null as { name: string; size: number; type: string } | null,
})

export const useUploadPipelineStore = create<UploadState>((set, get) => ({
  ...initial(),

  setMappedItems: (updater) =>
    set((s) => ({
      mappedItems: typeof updater === "function" ? (updater as (p: MappedLineItem[]) => MappedLineItem[])(s.mappedItems) : updater,
    })),

  parseFile: async (file) => {
    const name = file.name.toLowerCase()
    const ext = name.endsWith(".xlsx") || name.endsWith(".xls")
    const pdf = name.endsWith(".pdf")
    if (!ext && !pdf) {
      set({ parseError: "Unsupported format. Use PDF, XLSX, or XLS.", lastFile: null })
      return
    }
    set({
      parsing: true,
      parseError: null,
      lastFile: { name: file.name, size: file.size, type: file.type || (pdf ? "application/pdf" : "spreadsheet") },
    })
    try {
      const rawItems = ext ? await parseExcel(file) : await parsePDF(file)
      if (rawItems.length === 0) {
        set({
          parsing: false,
          parseError: "No line items found. Check that the sheet has a header row and numeric columns.",
          rawItems: [],
          mappedItems: [],
        })
        return
      }
      const coaAccounts = get().coaAccounts.length ? get().coaAccounts : loadCoaAccounts()
      const mappedItems = mapItems(rawItems, coaAccounts)
      set({ rawItems, mappedItems, coaAccounts, parsing: false, proformaData: null })
    } catch (e) {
      set({
        parsing: false,
        parseError: e instanceof Error ? e.message : "Parse failed.",
        rawItems: [],
        mappedItems: [],
      })
    }
  },

  acceptAllBorderlineMatches: () =>
    set((s) => ({
      mappedItems: s.mappedItems.map((row) =>
        row.status === "review" && !row.excluded ? { ...row, status: "matched" as const } : row
      ),
    })),

  buildProformaFromMapped: (meta) =>
    set((s) => ({
      proformaData: buildProforma(s.mappedItems, { ...meta, unitCount: meta?.unitCount }),
    })),

  reset: () => set(initial()),
}))
