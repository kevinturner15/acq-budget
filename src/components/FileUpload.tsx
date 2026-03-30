"use client"

import { useCallback, useRef, useState } from "react"
import { useUploadPipelineStore } from "@/stores/uploadPipelineStore"

function fmtSize(n: number): string {
  if (n < 1024) return `${n} B`
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`
  return `${(n / (1024 * 1024)).toFixed(1)} MB`
}

const ACCEPT_DOCS =
  ".pdf,.xlsx,.xls,application/pdf,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel"

type SlotProps = {
  title: string
  subtitle: string
  formats: string
  selected: File | null
  onFile: (file: File | null) => void
  /** T-12 only: show parse + pipeline status */
  parseSlot?: {
    parsing: boolean
    parseError: string | null
    lineCount: number
    onParse: () => void
  }
  /** Rent roll / OM: short note under drop zone */
  footerNote?: string
}

function UploadSlot({ title, subtitle, formats, selected, onFile, parseSlot, footerNote }: SlotProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [drag, setDrag] = useState(false)

  const onPick = useCallback(() => inputRef.current?.click(), [])

  const onDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault()
      setDrag(false)
      const f = e.dataTransfer.files[0]
      if (f) onFile(f)
    },
    [onFile]
  )

  return (
    <div className="flex flex-col min-w-0">
      <div className="mb-3">
        <h3 className="text-sm font-semibold text-gray-900">{title}</h3>
        <p className="text-xs text-gray-500 mt-0.5 leading-relaxed">{subtitle}</p>
      </div>

      <div
        onDragEnter={(e) => {
          e.preventDefault()
          setDrag(true)
        }}
        onDragLeave={() => setDrag(false)}
        onDragOver={(e) => e.preventDefault()}
        onDrop={onDrop}
        className={`flex-1 rounded-xl border-2 border-dashed px-4 py-8 text-center transition-colors min-h-[140px] flex flex-col justify-center ${
          drag ? "border-blue-500 bg-blue-50/50" : "border-gray-200 bg-white"
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          accept={ACCEPT_DOCS}
          className="hidden"
          onChange={(e) => {
            onFile(e.target.files?.[0] ?? null)
            e.target.value = ""
          }}
        />
        <p className="text-xs text-gray-600 mb-2">Drop file here or</p>
        <button type="button" onClick={onPick} className="btn-primary text-xs py-1.5 px-3 mx-auto">
          Choose file
        </button>
        <p className="text-[11px] text-gray-400 mt-2">{formats}</p>
      </div>

      {footerNote && !selected && (
        <p className="text-[11px] text-gray-400 mt-2 leading-snug">{footerNote}</p>
      )}

      {selected && (
        <div className="mt-3 rounded-lg border border-gray-100 bg-gray-50 px-3 py-2.5 text-xs">
          <div className="flex justify-between gap-2 items-start">
            <div className="min-w-0">
              <p className="font-medium text-gray-900 truncate" title={selected.name}>
                {selected.name}
              </p>
              <p className="text-gray-500 mt-0.5">
                {fmtSize(selected.size)} · {selected.type || "file"}
              </p>
            </div>
            <button
              type="button"
              className="text-gray-400 hover:text-gray-700 shrink-0"
              onClick={() => onFile(null)}
              aria-label="Remove file"
            >
              ×
            </button>
          </div>

          {parseSlot && (
            <div className="mt-3 pt-2 border-t border-gray-100">
              <button
                type="button"
                className="btn-primary text-xs py-1.5 px-3 w-full disabled:opacity-50"
                disabled={parseSlot.parsing}
                onClick={parseSlot.onParse}
              >
                {parseSlot.parsing ? "Parsing…" : "Parse & map"}
              </button>
              {parseSlot.lineCount > 0 && !parseSlot.parsing && (
                <p className="text-[11px] text-emerald-600 mt-2 text-center">
                  {parseSlot.lineCount} line items extracted
                </p>
              )}
            </div>
          )}

          {!parseSlot && (
            <p className="text-[11px] text-gray-400 mt-2">Stored for this session. Parsing will be wired next.</p>
          )}
        </div>
      )}

      {parseSlot?.parseError && (
        <div className="mt-2 rounded-md bg-red-50 border border-red-100 px-2 py-1.5 text-[11px] text-red-800 leading-snug">
          {parseSlot.parseError}
        </div>
      )}
    </div>
  )
}

export default function FileUpload() {
  const [t12File, setT12File] = useState<File | null>(null)
  const [rentRollFile, setRentRollFile] = useState<File | null>(null)
  const [omFile, setOmFile] = useState<File | null>(null)

  const { parseFile, parsing, parseError, rawItems, reset } = useUploadPipelineStore()

  const clearT12 = useCallback(() => {
    setT12File(null)
    reset()
  }, [reset])

  const onT12File = useCallback(
    (file: File | null) => {
      if (file === null) {
        clearT12()
        return
      }
      setT12File(file)
      reset()
    },
    [clearT12, reset]
  )

  const onParseT12 = useCallback(() => {
    if (t12File) void parseFile(t12File)
  }, [parseFile, t12File])

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8">
        <UploadSlot
          title="T-12 / Operating statement"
          subtitle="Trailing twelve or operating P&amp;L for GL mapping and proforma."
          formats="PDF, XLSX, or XLS"
          selected={t12File}
          onFile={onT12File}
          parseSlot={{
            parsing,
            parseError,
            lineCount: rawItems.length,
            onParse: onParseT12,
          }}
        />

        <UploadSlot
          title="Rent roll"
          subtitle="Unit-level rents, leases, and occupancy for the dashboard."
          formats="PDF, XLSX, or XLS"
          selected={rentRollFile}
          onFile={setRentRollFile}
          footerNote="Upload now; unit mix and occupancy charts will use this file in a later release."
        />

        <UploadSlot
          title="Offering memorandum"
          subtitle="OM or pitch deck for deal context (reference alongside underwriting)."
          formats="PDF, XLSX, or XLS"
          selected={omFile}
          onFile={setOmFile}
          footerNote="For your records in the workspace; extraction is not required for the T-12 workflow."
        />
      </div>

    </div>
  )
}
