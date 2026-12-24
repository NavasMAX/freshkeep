import { useState } from 'react'
import {
  ArrowRight,
  Pencil,
  Plus,
  Search,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react'
import {
  formatQuantity,
  QUANTITY_UNITS,
  type PantryItem,
  type QuantityUnit,
  type ShoppingItem,
  type StorageZone,
} from '../types'
import {
  diffDaysFromToday,
  formatDaysLeftLabel,
  getUrgencyPillClasses,
} from '../utils/dateUtils'

interface ShopSearchTabProps {
  pantryItems: PantryItem[]
  shoppingItems: ShoppingItem[]
  onAddShoppingItem: (
    name: string,
    quantity?: number,
    unit?: QuantityUnit,
  ) => void
  onUpdateShoppingItem: (item: ShoppingItem) => void
  onDeleteShoppingItem: (id: string) => void
  onMoveToPantry: (item: ShoppingItem) => void
}

const STORAGE_ZONES: StorageZone[] = ['Fridge', 'Freezer', 'Pantry']

export function ShopSearchTab({
  pantryItems,
  shoppingItems,
  onAddShoppingItem,
  onUpdateShoppingItem,
  onDeleteShoppingItem,
  onMoveToPantry,
}: ShopSearchTabProps) {
  const [query, setQuery] = useState('')
  const [newItemName, setNewItemName] = useState('')
  const [newQty, setNewQty] = useState('1')
  const [newUnit, setNewUnit] = useState<QuantityUnit>('pack')

  const [editing, setEditing] = useState<ShoppingItem | null>(null)
  const [editQty, setEditQty] = useState('')
  const [editUnit, setEditUnit] = useState<QuantityUnit>('pack')

  const trimmedQuery = query.trim().toLowerCase()
  const matchingPantryItems = trimmedQuery
    ? pantryItems
        .filter(
          (item) =>
            item.name.toLowerCase().includes(trimmedQuery) ||
            item.category.toLowerCase().includes(trimmedQuery) ||
            item.storageZone.toLowerCase().includes(trimmedQuery),
        )
        .sort((a, b) => a.expiryDate.localeCompare(b.expiryDate))
    : []

  const handleQuickAdd = (e: React.FormEvent) => {
    e.preventDefault()
    const trimmed = newItemName.trim()
    if (!trimmed) return
    const parsedQty = Number(newQty)
    const hasQty = Number.isFinite(parsedQty) && parsedQty > 0
    onAddShoppingItem(
      trimmed,
      hasQty ? parsedQty : undefined,
      hasQty ? newUnit : undefined,
    )
    setNewItemName('')
    setNewQty('1')
    setNewUnit('pack')
  }

  const startEditing = (item: ShoppingItem) => {
    setEditing({ ...item })
    setEditQty(item.quantity ? String(item.quantity) : '')
    setEditUnit(item.unit ?? 'pack')
  }

  const saveEdit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!editing || !editing.name.trim()) return
    const parsedQty = Number(editQty)
    const hasQty = Number.isFinite(parsedQty) && parsedQty > 0
    onUpdateShoppingItem({
      ...editing,
      name: editing.name.trim(),
      quantity: hasQty ? parsedQty : undefined,
      unit: hasQty ? editUnit : undefined,
      defaultShelfLifeDays: Math.max(1, Number(editing.defaultShelfLifeDays) || 7),
    })
    setEditing(null)
  }

  return (
    <div className="space-y-5">
      <header className="rounded-3xl border border-[#DCEADF] bg-gradient-to-br from-[#EDF5EF] via-[#F7FBF8] to-white p-4 dark:border-[#2A3B31] dark:from-[#1A2620] dark:via-[#17201C] dark:to-[#1B2320]">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[#4A7C59] text-white">
            <Search className="h-4 w-4" />
          </span>
          <h1 className="text-xl font-bold tracking-tight text-[#1F2933] dark:text-[#F1F5F3]">
            Grocery List
          </h1>
        </div>
        <p className="mt-1.5 text-sm text-[#5F6C7B] dark:text-[#9CA8A3]">
          Check what you already have at home and manage items to buy.
        </p>
      </header>

      {/* Live Pantry Search */}
      <section className="rounded-2xl border border-[#EAE7DF] bg-white p-4 shadow-[0_1px_2px_rgba(31,41,51,0.03)] dark:border-[#2A3530] dark:bg-[#1B2320]">
        <label
          htmlFor="pantry-search"
          className="mb-2 block text-xs font-semibold uppercase tracking-wider text-[#5F6C7B] dark:text-[#9CA8A3]"
        >
          Do I already have this at home?
        </label>
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9AA5B1]" />
          <input
            id="pantry-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search milk, spinach, chicken..."
            className="h-11 w-full rounded-xl border border-[#E6E4DD] bg-[#FAF9F6] pl-9 pr-3 text-base text-[#1F2933] placeholder:text-[#9AA5B1] focus:border-[#4A7C59] focus:bg-white focus:outline-none dark:border-[#2E3A34] dark:bg-[#141A18] dark:text-[#F1F5F3] dark:focus:bg-[#1B2320]"
          />
        </div>

        {trimmedQuery && (
          <div className="mt-3">
            {matchingPantryItems.length === 0 ? (
              <p className="rounded-xl bg-[#FAF9F6] px-3 py-2.5 text-sm text-[#5F6C7B] dark:bg-[#141A18] dark:text-[#9CA8A3]">
                No matching items found at home for &ldquo;{query.trim()}&rdquo;.
              </p>
            ) : (
              <ul className="space-y-2">
                {matchingPantryItems.map((item) => {
                  const daysLeft = diffDaysFromToday(item.expiryDate)
                  const qtyLabel = formatQuantity(item.quantity, item.unit)
                  return (
                    <li
                      key={item.id}
                      className="flex items-center justify-between gap-2 rounded-xl bg-[#FAF9F6] px-3 py-2.5 dark:bg-[#141A18]"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-white text-xl dark:bg-[#1B2320]">
                          {item.photoUrl ? (
                            <img
                              src={item.photoUrl}
                              alt={item.name}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            item.emoji
                          )}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-base font-medium text-[#1F2933] dark:text-[#F1F5F3]">
                            {item.name}
                          </p>
                          <p className="text-xs text-[#5F6C7B] dark:text-[#9CA8A3]">
                            {item.storageZone}
                            {qtyLabel ? ` · ${qtyLabel}` : ''}
                            {item.openedDate ? ' · Opened' : ''}
                          </p>
                        </div>
                      </div>
                      <span
                        className={`shrink-0 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${getUrgencyPillClasses(
                          daysLeft,
                        )}`}
                      >
                        {formatDaysLeftLabel(daysLeft)}
                      </span>
                    </li>
                  )
                })}
              </ul>
            )}
          </div>
        )}
      </section>

      {/* Restock / Shopping List */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-[#5F6C7B] dark:text-[#9CA8A3]">
            Needed Grocery List
          </h2>
          <span className="text-xs font-medium text-[#5F6C7B] dark:text-[#9CA8A3]">
            {shoppingItems.length}{' '}
            {shoppingItems.length === 1 ? 'item' : 'items'}
          </span>
        </div>

        {/* Inline Quick-Add with Quantity & Unit */}
        <form
          onSubmit={handleQuickAdd}
          className="space-y-2 rounded-2xl border border-[#EAE7DF] bg-white p-3 dark:border-[#2A3530] dark:bg-[#1B2320]"
        >
          <input
            type="text"
            value={newItemName}
            onChange={(e) => setNewItemName(e.target.value)}
            placeholder="Add item to restock..."
            className="h-11 w-full rounded-xl border border-[#E6E4DD] bg-[#FAF9F6] px-3 text-base text-[#1F2933] placeholder:text-[#9AA5B1] focus:border-[#4A7C59] focus:bg-white focus:outline-none dark:border-[#2E3A34] dark:bg-[#141A18] dark:text-[#F1F5F3]"
          />
          <div className="grid grid-cols-[1fr_1.3fr_auto] gap-2">
            <input
              type="number"
              min={0.1}
              step="any"
              inputMode="decimal"
              aria-label="Quantity"
              value={newQty}
              onChange={(e) => setNewQty(e.target.value)}
              placeholder="Qty"
              className="h-11 w-full rounded-xl border border-[#E6E4DD] bg-[#FAF9F6] px-3 text-base text-[#1F2933] focus:border-[#4A7C59] focus:outline-none dark:border-[#2E3A34] dark:bg-[#141A18] dark:text-[#F1F5F3]"
            />
            <select
              aria-label="Unit"
              value={newUnit}
              onChange={(e) => setNewUnit(e.target.value as QuantityUnit)}
              className="h-11 w-full rounded-xl border border-[#E6E4DD] bg-[#FAF9F6] px-2.5 text-sm font-medium text-[#1F2933] focus:border-[#4A7C59] focus:outline-none dark:border-[#2E3A34] dark:bg-[#141A18] dark:text-[#F1F5F3]"
            >
              {QUANTITY_UNITS.map((u) => (
                <option key={u.value} value={u.value}>
                  {u.label}
                </option>
              ))}
            </select>
            <button
              type="submit"
              disabled={!newItemName.trim()}
              aria-label="Add to shopping list"
              className="inline-flex h-11 items-center gap-1 rounded-xl bg-[#4A7C59] px-4 text-sm font-semibold text-white transition-opacity hover:opacity-95 disabled:opacity-45"
            >
              <Plus className="h-4 w-4" />
              Add
            </button>
          </div>
        </form>

        {shoppingItems.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#DAD7CE] bg-white/70 px-6 py-8 text-center dark:border-[#2D3832] dark:bg-[#1B2320]/80">
            <div className="mx-auto mb-2.5 flex h-11 w-11 items-center justify-center rounded-full bg-[#EAF3ED] text-[#4A7C59] dark:bg-[#233329] dark:text-[#9FD0AE]">
              <ShoppingBag className="h-5 w-5" />
            </div>
            <p className="text-base font-medium text-[#1F2933] dark:text-[#F1F5F3]">
              Your restock list is clear
            </p>
            <p className="mt-1 text-sm text-[#5F6C7B] dark:text-[#9CA8A3]">
              Items you mark as Used can be sent right here.
            </p>
          </div>
        ) : (
          <ul className="space-y-2.5">
            {shoppingItems.map((item) => {
              const qtyLabel = formatQuantity(item.quantity, item.unit)
              return (
                <li
                  key={item.id}
                  className="flex flex-col gap-2.5 rounded-2xl border border-[#EAE7DF] bg-white p-3.5 shadow-[0_1px_2px_rgba(31,41,51,0.03)] dark:border-[#2A3530] dark:bg-[#1B2320]"
                >
                  <div className="flex items-center gap-3">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#FAF9F6] text-2xl dark:bg-[#141A18]">
                      {item.emoji}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <p className="truncate text-base font-semibold text-[#1F2933] dark:text-[#F1F5F3]">
                          {item.name}
                        </p>
                        {qtyLabel && (
                          <span className="rounded-md bg-[#E6F2F5] px-2 py-0.5 text-xs font-semibold text-[#1E5F6E] dark:bg-[#1B3137] dark:text-[#8CD4E6]">
                            {qtyLabel}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[#5F6C7B] dark:text-[#9CA8A3]">
                        {item.storageZone} · ~{item.defaultShelfLifeDays}d shelf life
                      </p>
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
                      onClick={() => onMoveToPantry(item)}
                      className="inline-flex items-center gap-1 rounded-full bg-[#EAF3ED] px-3.5 py-1.5 text-xs font-semibold text-[#3B6849] transition-colors hover:bg-[#DCECE1] dark:bg-[#23362B] dark:text-[#9FD0AE]"
                    >
                      Move to Pantry
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteShoppingItem(item.id)}
                      aria-label={`Delete ${item.name}`}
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
      </section>

      {/* Edit Shopping Item Modal */}
      {editing && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 p-3 sm:items-center"
          role="dialog"
          aria-modal="true"
          aria-label="Edit grocery list item"
        >
          <form
            onSubmit={saveEdit}
            className="w-full max-w-md space-y-3.5 rounded-3xl border border-[#E6E4DD] bg-white p-5 shadow-2xl dark:border-[#2D3832] dark:bg-[#1B2320]"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-[#1F2933] dark:text-[#F1F5F3]">
                Edit Grocery Item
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

            <div>
              <label className="mb-1 block text-sm font-medium text-[#5F6C7B] dark:text-[#9CA8A3]">
                Default shelf life (days)
              </label>
              <input
                type="number"
                min={1}
                max={730}
                value={editing.defaultShelfLifeDays}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    defaultShelfLifeDays: Number(e.target.value),
                  })
                }
                className="h-11 w-full rounded-xl border border-[#E6E4DD] bg-[#FAF9F6] px-3 text-base text-[#1F2933] dark:border-[#2E3A34] dark:bg-[#141A18] dark:text-[#F1F5F3]"
              />
            </div>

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
