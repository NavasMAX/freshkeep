import { useState } from 'react'
import {
  AlertCircle,
  Pencil,
  Plus,
  ShoppingCart,
  Trash2,
  X,
} from 'lucide-react'
import {
  formatQuantity,
  QUANTITY_UNITS,
  type QuantityUnit,
  type ShortageItem,
  type StockStatus,
  type StorageZone,
} from '../types'
import { findItemIcon } from '../utils/itemIconFinder'

interface ShortageTabProps {
  items: ShortageItem[]
  onAddShortageItem: (
    name: string,
    status: StockStatus,
    note?: string,
    quantity?: number,
    unit?: QuantityUnit,
  ) => void
  onUpdateShortageItem: (item: ShortageItem) => void
  onOrderNow: (item: ShortageItem) => void
  onDeleteShortageItem: (id: string) => void
}

const STORAGE_ZONES: StorageZone[] = ['Fridge', 'Freezer', 'Pantry']

export function ShortageTab({
  items,
  onAddShortageItem,
  onUpdateShortageItem,
  onOrderNow,
  onDeleteShortageItem,
}: ShortageTabProps) {
  const [name, setName] = useState('')
  const [status, setStatus] = useState<StockStatus>('Low Stock')
  const [quantity, setQuantity] = useState('1')
  const [unit, setUnit] = useState<QuantityUnit>('pack')
  const [note, setNote] = useState('')

  const [editing, setEditing] = useState<ShortageItem | null>(null)
  const [editQty, setEditQty] = useState('')
  const [editUnit, setEditUnit] = useState<QuantityUnit>('pack')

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
    const parsedQty = Number(quantity)
    const hasQty = Number.isFinite(parsedQty) && parsedQty > 0
    onAddShortageItem(
      trimmed,
      status,
      note.trim() || undefined,
      hasQty ? parsedQty : undefined,
      hasQty ? unit : undefined,
    )
    setName('')
    setQuantity('1')
    setUnit('pack')
    setNote('')
  }

  const startEditing = (item: ShortageItem) => {
    setEditing({ ...item })
    setEditQty(item.quantity ? String(item.quantity) : '')
    setEditUnit(item.unit ?? 'pack')
  }

  const saveEdit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!editing || !editing.name.trim()) return
    const parsedQty = Number(editQty)
    const hasQty = Number.isFinite(parsedQty) && parsedQty > 0
    onUpdateShortageItem({
      ...editing,
      name: editing.name.trim(),
      quantity: hasQty ? parsedQty : undefined,
      unit: hasQty ? editUnit : undefined,
      note: editing.note?.trim() || undefined,
    })
    setEditing(null)
  }

  return (
    <div className="space-y-4">
      <header className="rounded-3xl border border-[#DCEADF] bg-gradient-to-br from-[#EDF5EF] via-[#F7FBF8] to-white p-4 dark:border-[#2A3B31] dark:from-[#1A2620] dark:via-[#17201C] dark:to-[#1B2320]">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[#4A7C59] text-white">
            <AlertCircle className="h-4 w-4" />
          </span>
          <h1 className="text-xl font-bold tracking-tight text-[#1F2933] dark:text-[#F1F5F3]">
            Pantry Shortage
          </h1>
        </div>
        <p className="mt-1.5 text-sm text-[#5F6C7B] dark:text-[#9CA8A3]">
          Track low or out-of-stock items with the count/weight you need to buy.
        </p>
      </header>

      {/* Add Shortage Item Form */}
      <form
        onSubmit={handleSubmit}
        className="space-y-3 rounded-2xl border border-[#EAE7DF] bg-white p-4 shadow-[0_2px_8px_rgba(31,41,51,0.03)] dark:border-[#2A3530] dark:bg-[#1B2320]"
      >
        <div className="flex items-center gap-2.5">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#E6E4DD] bg-[#FAF9F6] text-2xl dark:border-[#2E3A34] dark:bg-[#141A18]">
            {previewIcon}
          </span>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Item running low or out of stock..."
            className="h-11 w-full rounded-xl border border-[#E6E4DD] bg-[#FAF9F6] px-3 text-base text-[#1F2933] placeholder:text-[#9AA5B1] focus:border-[#4A7C59] focus:bg-white focus:outline-none dark:border-[#2E3A34] dark:bg-[#141A18] dark:text-[#F1F5F3] dark:focus:bg-[#1B2320]"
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
                className={`rounded-xl border py-2.5 text-sm font-medium transition-colors ${
                  active
                    ? option === 'Out of Stock'
                      ? 'border-[#F5CACA] bg-[#FDECEC] text-[#A63A3A]'
                      : 'border-[#F7DEC0] bg-[#FEF3E2] text-[#9A5B13]'
                    : 'border-[#E6E4DD] bg-[#FAF9F6] text-[#5F6C7B] hover:text-[#1F2933] dark:border-[#2E3A34] dark:bg-[#141A18] dark:text-[#9CA8A3]'
                }`}
              >
                {option}
              </button>
            )
          })}
        </div>

        <div className="grid grid-cols-[1fr_1.3fr] gap-2">
          <input
            type="number"
            min={0.1}
            step="any"
            inputMode="decimal"
            aria-label="Quantity needed"
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
            placeholder="Qty (e.g., 2)"
            className="h-11 w-full rounded-xl border border-[#E6E4DD] bg-[#FAF9F6] px-3 text-base text-[#1F2933] focus:border-[#4A7C59] focus:bg-white focus:outline-none dark:border-[#2E3A34] dark:bg-[#141A18] dark:text-[#F1F5F3]"
          />
          <select
            aria-label="Quantity unit"
            value={unit}
            onChange={(e) => setUnit(e.target.value as QuantityUnit)}
            className="h-11 w-full rounded-xl border border-[#E6E4DD] bg-[#FAF9F6] px-2.5 text-sm font-medium text-[#1F2933] focus:border-[#4A7C59] focus:bg-white focus:outline-none dark:border-[#2E3A34] dark:bg-[#141A18] dark:text-[#F1F5F3]"
          >
            {QUANTITY_UNITS.map((u) => (
              <option key={u.value} value={u.value}>
                {u.label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex gap-2">
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Note (e.g., Brand preference)"
            className="h-11 flex-1 rounded-xl border border-[#E6E4DD] bg-[#FAF9F6] px-3 text-sm text-[#1F2933] placeholder:text-[#9AA5B1] focus:border-[#4A7C59] focus:bg-white focus:outline-none dark:border-[#2E3A34] dark:bg-[#141A18] dark:text-[#F1F5F3]"
          />
          <button
            type="submit"
            disabled={!name.trim()}
            className="inline-flex h-11 items-center gap-1 rounded-xl bg-[#4A7C59] px-4 text-sm font-semibold text-white transition-opacity hover:opacity-95 disabled:opacity-45"
          >
            <Plus className="h-4 w-4" />
            Add
          </button>
        </div>
      </form>

      {/* Shortage List */}
      {sortedItems.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#DAD7CE] bg-white/80 px-6 py-8 text-center dark:border-[#2D3832] dark:bg-[#1B2320]/80">
          <p className="text-base font-medium text-[#1F2933] dark:text-[#F1F5F3]">
            No shortages right now
          </p>
          <p className="mt-1 text-sm text-[#5F6C7B] dark:text-[#9CA8A3]">
            Add items running low above to keep your kitchen stocked.
          </p>
        </div>
      ) : (
        <ul className="space-y-2.5">
          {sortedItems.map((item) => {
            const isOut = item.status === 'Out of Stock'
            const qtyLabel = formatQuantity(item.quantity, item.unit)
            return (
              <li
                key={item.id}
                className="flex flex-col gap-2.5 rounded-2xl border border-[#EAE7DF] bg-white p-3.5 shadow-[0_1px_4px_rgba(31,41,51,0.03)] dark:border-[#2A3530] dark:bg-[#1B2320]"
              >
                <div className="flex items-start justify-between gap-2.5">
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[#EFECE4] bg-[#FAF9F6] text-2xl dark:border-[#2E3A34] dark:bg-[#141A18]">
                      {item.emoji}
                    </span>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <p className="truncate text-base font-semibold text-[#1F2933] dark:text-[#F1F5F3]">
                          {item.name}
                        </p>
                        <span
                          className={`rounded-full border px-2 py-0.5 text-xs font-semibold ${
                            isOut
                              ? 'border-[#F5CACA] bg-[#FDECEC] text-[#A63A3A]'
                              : 'border-[#F7DEC0] bg-[#FEF3E2] text-[#9A5B13]'
                          }`}
                        >
                          {item.status}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-[#5F6C7B] dark:text-[#9CA8A3]">
                        {item.storageZone}
                        {qtyLabel ? ` · ${qtyLabel}` : ''}
                        {item.note ? ` · ${item.note}` : ''}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 border-t border-[#F4F2EC] pt-2 dark:border-[#27322D]">
                  <button
                    type="button"
                    onClick={() => startEditing(item)}
                    className="inline-flex items-center gap-1 rounded-full border border-[#E6E4DD] bg-[#FAF9F6] px-3 py-1.5 text-xs font-medium text-[#1F2933] hover:bg-[#EFECE4] dark:border-[#2E3A34] dark:bg-[#141A18] dark:text-[#E2E8E5]"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => onOrderNow(item)}
                    className="inline-flex items-center gap-1 rounded-full bg-[#4A7C59] px-3.5 py-1.5 text-xs font-semibold text-white transition-opacity hover:opacity-90"
                  >
                    <ShoppingCart className="h-3.5 w-3.5" />
                    Order Now
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteShortageItem(item.id)}
                    aria-label={`Remove ${item.name}`}
                    className="flex h-8 w-8 items-center justify-center rounded-full text-[#9AA5B1] transition-colors hover:bg-[#FDECEC] hover:text-[#A63A3A]"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </li>
            )
          })}
        </ul>
      )}

      {/* Edit Shortage Modal */}
      {editing && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 p-3 sm:items-center"
          role="dialog"
          aria-modal="true"
          aria-label="Edit shortage item"
        >
          <form
            onSubmit={saveEdit}
            className="w-full max-w-md space-y-3.5 rounded-3xl border border-[#E6E4DD] bg-white p-5 shadow-2xl dark:border-[#2D3832] dark:bg-[#1B2320]"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-[#1F2933] dark:text-[#F1F5F3]">
                Edit Shortage Item
              </h2>
              <button
                type="button"
                onClick={() => setEditing(null)}
                aria-label="Close editor"
                className="flex h-8 w-8 items-center justify-center rounded-full text-[#5F6C7B] hover:bg-[#F2F3F5] dark:hover:bg-[#26312C]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-[#5F6C7B] dark:text-[#9CA8A3]">
                Item name
              </label>
              <input
                type="text"
                required
                value={editing.name}
                onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                className="h-11 w-full rounded-xl border border-[#E6E4DD] bg-[#FAF9F6] px-3 text-base text-[#1F2933] focus:border-[#4A7C59] focus:outline-none dark:border-[#2E3A34] dark:bg-[#141A18] dark:text-[#F1F5F3]"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              {(['Low Stock', 'Out of Stock'] as StockStatus[]).map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setEditing({ ...editing, status: opt })}
                  className={`rounded-xl border py-2 text-sm font-medium ${
                    editing.status === opt
                      ? opt === 'Out of Stock'
                        ? 'border-[#F5CACA] bg-[#FDECEC] text-[#A63A3A]'
                        : 'border-[#F7DEC0] bg-[#FEF3E2] text-[#9A5B13]'
                      : 'border-[#E6E4DD] bg-[#FAF9F6] text-[#5F6C7B] dark:border-[#2E3A34] dark:bg-[#141A18]'
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-[1fr_1.3fr] gap-2">
              <input
                type="number"
                min={0.1}
                step="any"
                inputMode="decimal"
                placeholder="Qty"
                value={editQty}
                onChange={(e) => setEditQty(e.target.value)}
                className="h-11 w-full rounded-xl border border-[#E6E4DD] bg-[#FAF9F6] px-3 text-base text-[#1F2933] dark:border-[#2E3A34] dark:bg-[#141A18] dark:text-[#F1F5F3]"
              />
              <select
                value={editUnit}
                onChange={(e) => setEditUnit(e.target.value as QuantityUnit)}
                className="h-11 w-full rounded-xl border border-[#E6E4DD] bg-[#FAF9F6] px-2.5 text-sm font-medium text-[#1F2933] dark:border-[#2E3A34] dark:bg-[#141A18] dark:text-[#F1F5F3]"
              >
                {QUANTITY_UNITS.map((u) => (
                  <option key={u.value} value={u.value}>
                    {u.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {STORAGE_ZONES.map((z) => (
                <button
                  key={z}
                  type="button"
                  onClick={() => setEditing({ ...editing, storageZone: z })}
                  className={`rounded-xl border py-2 text-sm font-medium ${
                    editing.storageZone === z
                      ? 'border-[#4A7C59] bg-[#EAF3ED] text-[#3B6849] dark:bg-[#23362B] dark:text-[#9FD0AE]'
                      : 'border-[#E6E4DD] bg-[#FAF9F6] text-[#5F6C7B] dark:border-[#2E3A34] dark:bg-[#141A18]'
                  }`}
                >
                  {z}
                </button>
              ))}
            </div>

            <input
              type="text"
              placeholder="Note (optional)"
              value={editing.note ?? ''}
              onChange={(e) => setEditing({ ...editing, note: e.target.value })}
              className="h-11 w-full rounded-xl border border-[#E6E4DD] bg-[#FAF9F6] px-3 text-base text-[#1F2933] dark:border-[#2E3A34] dark:bg-[#141A18] dark:text-[#F1F5F3]"
            />

            <div className="flex gap-2 pt-1">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="flex-1 rounded-xl border border-[#E6E4DD] py-2.5 text-sm font-semibold text-[#5F6C7B] dark:border-[#2E3A34] dark:text-[#B5C0BB]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="flex-1 rounded-xl bg-[#4A7C59] py-2.5 text-sm font-semibold text-white hover:bg-[#3F6B4C]"
              >
                Save Changes
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}
