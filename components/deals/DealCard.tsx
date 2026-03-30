import { Deal } from "@/lib/types"

type Props = {
  deal: Deal
  onClick: () => void
  onDelete: () => void
}

export default function DealCard({ deal, onClick, onDelete }: Props) {
  return (
    <div
      className="bg-white border border-gray-200 rounded-lg p-4 cursor-pointer hover:border-gray-300 transition-colors"
      onClick={onClick}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="text-sm font-medium text-gray-900 truncate">{deal.name}</h3>
          <p className="text-sm text-gray-500 mt-0.5">{deal.market}</p>
          {deal.units != null && (
            <p className="text-xs text-gray-400 mt-1">{deal.units} units</p>
          )}
        </div>
        <button
          onClick={e => { e.stopPropagation(); onDelete() }}
          className="text-gray-300 hover:text-red-400 text-lg leading-none flex-shrink-0"
          aria-label="Delete deal"
        >
          ×
        </button>
      </div>
    </div>
  )
}
