import { useState } from 'react'
import { ArrowRight, Plus, Search, ShoppingBag, Trash2 } from 'lucide-react'
import type { PantryItem, ShoppingItem } from '../types'
import {
  diffDaysFromToday,
  formatDaysLeftLabel,
  getUrgencyPillClasses,
} from '../utils/dateUtils'

interface ShopSearchTabProps {
  pantryItems: PantryItem[]
  shoppingItems: ShoppingItem[]
  onAddShoppingItem: (name: string) => void
  onDeleteShoppingItem: (id: string) => void
  onMoveToPantry: (item: ShoppingItem) => void
}

export function ShopSearchTab({
  pantryItems,
  shoppingItems,
  onAddShoppingItem,
  onDeleteShoppingItem,
  onMoveToPantry,
}: ShopSearchTabProps) {
  const [query, setQuery] = useState('')
  const [newItemName, setNewItemName] = useState('')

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
    onAddShoppingItem(trimmed)
    setNewItemName('')
  }

  return (
    <div className="space-y-6">
      <header className="rounded-3xl border border-[#DCEADF] bg-gradient-to-br from-[#EDF5EF] via-[#F7FBF8] to-white p-4 dark:border-[#2A3B31] dark:from-[#1A2620] dark:via-[#17201C] dark:to-[#1B2320]">
        <div className="flex items-center gap-2">
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-xl bg-[#4A7C59] text-white">
            <Search className="h-3.5 w-3.5" />
          </span>
          <h1 className="text-lg font-semibold tracking-tight text-[#1F2933] dark:text-[#F1F5F3]">
            Grocery List
          </h1>
        </div>
        <p className="mt-1 text-xs text-[#5F6C7B] dark:text-[#9CA8A3]">
          Check what you already have at home and buy items needed for your kitchen.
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
            className="h-10 w-full rounded-xl border border-[#E6E4DD] bg-[#FAF9F6] pl-9 pr-3 text-sm text-[#1F2933] placeholder:text-[#9AA5B1] focus:border-[#4A7C59] focus:bg-white focus:outline-none dark:border-[#2E3A34] dark:bg-[#141A18] dark:text-[#F1F5F3] dark:focus:bg-[#1B2320]"
          />
        </div>

        {trimmedQuery && (
          <div className="mt-3">
            {matchingPantryItems.length === 0 ? (
              <p className="rounded-xl bg-[#FAF9F6] px-3 py-2.5 text-xs text-[#5F6C7B]">
                No matching items found at home for &ldquo;{query.trim()}&rdquo;.
              </p>
            ) : (
              <ul className="space-y-2">
                {matchingPantryItems.map((item) => {
                  const daysLeft = diffDaysFromToday(item.expiryDate)
                  return (
                    <li
                      key={item.id}
                      className="flex items-center justify-between gap-2 rounded-xl bg-[#FAF9F6] px-3 py-2"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-white text-lg">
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
                          <p className="truncate text-sm font-medium text-[#1F2933]">
                            {item.name}
                          </p>
                          <p className="text-[11px] text-[#5F6C7B]">
                            {item.storageZone}
                            {item.openedDate ? ' · Opened' : ''}
                          </p>
                        </div>
                      </div>
                      <span
                        className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${getUrgencyPillClasses(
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
          <h2 className="text-xs font-semibold uppercase tracking-wider text-[#5F6C7B]">
            Needed Grocery List
          </h2>
          <span className="text-xs text-[#5F6C7B]">
            {shoppingItems.length}{' '}
            {shoppingItems.length === 1 ? 'item' : 'items'}
          </span>
        </div>

        {/* Inline Quick-Add */}
        <form onSubmit={handleQuickAdd} className="flex gap-2">
          <input
            type="text"
            value={newItemName}
            onChange={(e) => setNewItemName(e.target.value)}
            placeholder="Add item to restock..."
            className="h-10 flex-1 rounded-xl border border-[#E6E4DD] bg-white px-3 text-sm text-[#1F2933] placeholder:text-[#9AA5B1] focus:border-[#4A7C59] focus:outline-none"
          />
          <button
            type="submit"
            disabled={!newItemName.trim()}
            aria-label="Add to shopping list"
            className="inline-flex h-10 items-center gap-1 rounded-xl bg-[#4A7C59] px-3.5 text-xs font-semibold text-white transition-opacity hover:opacity-95 disabled:opacity-45"
          >
            <Plus className="h-4 w-4" />
            Add
          </button>
        </form>

        {shoppingItems.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#DAD7CE] bg-white/70 px-6 py-8 text-center">
            <div className="mx-auto mb-2.5 flex h-10 w-10 items-center justify-center rounded-full bg-[#EAF3ED] text-[#4A7C59]">
              <ShoppingBag className="h-4 w-4" />
            </div>
            <p className="text-sm font-medium text-[#1F2933]">
              Your restock list is clear
            </p>
            <p className="mt-1 text-xs text-[#5F6C7B]">
              Items you mark as Used can be sent right here.
            </p>
          </div>
        ) : (
          <ul className="space-y-2.5">
            {shoppingItems.map((item) => (
              <li
                key={item.id}
                className="flex items-center justify-between gap-2 rounded-2xl border border-[#EAE7DF] bg-white p-3 shadow-[0_1px_2px_rgba(31,41,51,0.03)] dark:border-[#2A3530] dark:bg-[#1B2320]"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#FAF9F6] text-lg dark:bg-[#141A18]">
                    {item.emoji}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-[#1F2933] dark:text-[#F1F5F3]">
                      {item.name}
                    </p>
                    <p className="text-[11px] text-[#5F6C7B] dark:text-[#9CA8A3]">
                      {item.storageZone} · ~{item.defaultShelfLifeDays}d
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onMoveToPantry(item)}
                    className="inline-flex items-center gap-1 rounded-full bg-[#EAF3ED] px-3 py-1.5 text-xs font-medium text-[#3B6849] transition-colors hover:bg-[#DCECE1]"
                  >
                    Move to Pantry
                    <ArrowRight className="h-3 w-3" />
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
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
