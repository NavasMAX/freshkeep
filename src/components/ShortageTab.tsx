import { useState } from 'react'
import { AlertCircle, Plus, ShoppingCart, Trash2 } from 'lucide-react'
import type { ShortageItem, StockStatus } from '../types'
import { findItemIcon } from '../utils/itemIconFinder'

interface ShortageTabProps {
  items: ShortageItem[]
  onAddShortageItem: (name: string, status: StockStatus, note?: string) => void
  onOrderNow: (item: ShortageItem) => void
  onDeleteShortageItem: (id: string) => void
}

export function ShortageTab({
  items,
  onAddShortageItem,
  onOrderNow,
  onDeleteShortageItem,
}: ShortageTabProps) {
  const [name, setName] = useState('')
  const [status, setStatus] = useState<StockStatus>('Low Stock')
  const [note, setNote] = useState('')

  const previewIcon = findItemIcon(name)?.emoji ?? '📦'

  const sortedItems = [...items].sort((a, b) => {
    if (a.status !== b.status) {
      return a.status === 'Out of Stock' ? -1 : 1
    }
    return a.name.localeCompare(b.name)
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const trimmed = name.trim()
    if (!trimmed) return
    onAddShortageItem(trimmed, status, note.trim() || undefined)
    setName('')
    setNote('')
  }

  return (
    <div className="space-y-4">
      <header className="rounded-3xl border border-[#DCEADF] bg-gradient-to-br from-[#EDF5EF] via-[#F7FBF8] to-white p-4 dark:border-[#2A3B31] dark:from-[#1A2620] dark:via-[#17201C] dark:to-[#1B2320]">
        <div className="flex items-center gap-2">
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-xl bg-[#4A7C59] text-white">
            <AlertCircle className="h-3.5 w-3.5" />
          </span>
          <h1 className="text-lg font-semibold tracking-tight text-[#1F2933] dark:text-[#F1F5F3]">
            Pantry Shortage
          </h1>
        </div>
        <p className="mt-1 text-xs text-[#5F6C7B] dark:text-[#9CA8A3]">
          Track low or out-of-stock food items and tap Order Now to move them to your Grocery List.
        </p>
      </header>

      {/* Add Shortage Item Form */}
      <form
        onSubmit={handleSubmit}
        className="space-y-3 rounded-2xl border border-[#EAE7DF] bg-white p-3.5 shadow-[0_2px_8px_rgba(31,41,51,0.03)] dark:border-[#2A3530] dark:bg-[#1B2320]"
      >
        <div className="flex items-center gap-2">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#E6E4DD] bg-[#FAF9F6] text-xl dark:border-[#2E3A34] dark:bg-[#141A18]">
            {previewIcon}
          </span>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Item running low or out of stock..."
            className="h-10 w-full rounded-xl border border-[#E6E4DD] bg-[#FAF9F6] px-3 text-sm text-[#1F2933] placeholder:text-[#9AA5B1] focus:border-[#4A7C59] focus:bg-white focus:outline-none dark:border-[#2E3A34] dark:bg-[#141A18] dark:text-[#F1F5F3] dark:focus:bg-[#1B2320]"
          />
        </div>

        <div className="grid grid-cols-2 gap-2">
          {(['Low Stock', 'Out of Stock'] as StockStatus[]).map((option) => {
            const active = status === option
            return (
              <button
                key={option}
                type="button"
                onClick={() => setStatus(option)}
                className={`rounded-xl border py-2 text-xs font-medium transition-colors ${
                  active
                    ? option === 'Out of Stock'
                      ? 'border-[#F5CACA] bg-[#FDECEC] text-[#A63A3A]'
                      : 'border-[#F7DEC0] bg-[#FEF3E2] text-[#9A5B13]'
                    : 'border-[#E6E4DD] bg-[#FAF9F6] text-[#5F6C7B] hover:text-[#1F2933]'
                }`}
              >
                {option}
              </button>
            )
          })}
        </div>

        <div className="flex gap-2">
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Note (e.g., Need 2 packs)"
            className="h-9 flex-1 rounded-xl border border-[#E6E4DD] bg-[#FAF9F6] px-3 text-xs text-[#1F2933] placeholder:text-[#9AA5B1] focus:border-[#4A7C59] focus:bg-white focus:outline-none"
          />
          <button
            type="submit"
            disabled={!name.trim()}
            className="inline-flex h-9 items-center gap-1 rounded-xl bg-[#4A7C59] px-3.5 text-xs font-semibold text-white transition-opacity hover:opacity-95 disabled:opacity-45"
          >
            <Plus className="h-3.5 w-3.5" />
            Add
          </button>
        </div>
      </form>

      {/* Shortage List */}
      {sortedItems.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#DAD7CE] bg-white/80 px-6 py-8 text-center">
          <p className="text-sm font-medium text-[#1F2933]">
            No shortages right now
          </p>
          <p className="mt-1 text-xs text-[#5F6C7B]">
            Add items running low above to keep your kitchen stocked.
          </p>
        </div>
      ) : (
        <ul className="space-y-2.5">
          {sortedItems.map((item) => {
            const isOut = item.status === 'Out of Stock'
            return (
              <li
                key={item.id}
                className="flex items-center justify-between gap-2.5 rounded-2xl border border-[#EAE7DF] bg-white p-3 shadow-[0_1px_4px_rgba(31,41,51,0.03)] dark:border-[#2A3530] dark:bg-[#1B2320]"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#EFECE4] bg-[#FAF9F6] text-2xl dark:border-[#2E3A34] dark:bg-[#141A18]">
                    {item.emoji}
                  </span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <p className="truncate text-sm font-semibold text-[#1F2933] dark:text-[#F1F5F3]">
                        {item.name}
                      </p>
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                          isOut
                            ? 'border-[#F5CACA] bg-[#FDECEC] text-[#A63A3A]'
                            : 'border-[#F7DEC0] bg-[#FEF3E2] text-[#9A5B13]'
                        }`}
                      >
                        {item.status}
                      </span>
                    </div>
                    <p className="mt-0.5 truncate text-[11px] text-[#5F6C7B]">
                      {item.storageZone}
                      {item.note ? ` · ${item.note}` : ''}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={() => onOrderNow(item)}
                    className="inline-flex items-center gap-1 rounded-full bg-[#4A7C59] px-3 py-1.5 text-xs font-semibold text-white transition-opacity hover:opacity-90"
                  >
                    <ShoppingCart className="h-3 w-3" />
                    Order Now
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteShortageItem(item.id)}
                    aria-label={`Remove ${item.name}`}
                    className="flex h-8 w-8 items-center justify-center rounded-full text-[#9AA5B1] transition-colors hover:bg-[#FDECEC] hover:text-[#A63A3A]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
