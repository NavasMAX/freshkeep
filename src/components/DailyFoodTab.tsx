import { useState } from 'react'
import {
  Check,
  Pencil,
  Plus,
  Shuffle,
  Trash2,
  UtensilsCrossed,
  X,
} from 'lucide-react'
import { MEAL_CATEGORIES, MEAL_CATEGORY_META } from '../data/keralaMenu'
import type { DailyFoodState, KeralaDish, MealCategory } from '../types'
import { formatShortDate } from '../utils/dateUtils'

interface DailyFoodTabProps {
  state: DailyFoodState
  onToggleDishForToday: (category: MealCategory, dishId: string) => void
  onSuggestTodayMenu: () => void
  onAddDish: (dish: Omit<KeralaDish, 'id' | 'isCustom'>) => void
  onUpdateDish: (dish: KeralaDish) => void
  onDeleteDish: (dishId: string) => void
}

const DISH_EMOJIS = [
  '🍚',
  '🍛',
  '🥞',
  '🫓',
  '🍜',
  '🥣',
  '🐟',
  '🍗',
  '🍖',
  '🥘',
  '🍲',
  '🍌',
  '🧆',
  '🍩',
  '🥟',
  '🍃',
  '🥔',
  '☕',
  '🥚',
  '🥗',
]

export function DailyFoodTab({
  state,
  onToggleDishForToday,
  onSuggestTodayMenu,
  onAddDish,
  onUpdateDish,
  onDeleteDish,
}: DailyFoodTabProps) {
  const [activeCategory, setActiveCategory] = useState<MealCategory>('Breakfast')
  const [newDishName, setNewDishName] = useState('')
  const [newDishNote, setNewDishNote] = useState('')
  const [newDishEmoji, setNewDishEmoji] = useState('🍛')
  const [showAddForm, setShowAddForm] = useState(false)
  const [editing, setEditing] = useState<KeralaDish | null>(null)

  const categoryDishes = state.dishes.filter((d) => d.category === activeCategory)
  const selectedIds = state.todaySelections[activeCategory] ?? []

  const totalSelectedCount = MEAL_CATEGORIES.reduce(
    (sum, cat) => sum + (state.todaySelections[cat]?.length ?? 0),
    0,
  )

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const trimmed = newDishName.trim()
    if (!trimmed) return
    onAddDish({
      name: trimmed,
      emoji: newDishEmoji,
      category: activeCategory,
      note: newDishNote.trim() || undefined,
    })
    setNewDishName('')
    setNewDishNote('')
    setShowAddForm(false)
  }

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!editing || !editing.name.trim()) return
    onUpdateDish({
      ...editing,
      name: editing.name.trim(),
      note: editing.note?.trim() || undefined,
    })
    setEditing(null)
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <header className="rounded-3xl border border-[#DCEADF] bg-gradient-to-br from-[#EDF5EF] via-[#F7FBF8] to-white p-4 dark:border-[#2A3B31] dark:from-[#1A2620] dark:via-[#17201C] dark:to-[#1B2320]">
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[#4A7C59] text-white">
                <UtensilsCrossed className="h-4.5 w-4.5" />
              </span>
              <h1 className="text-xl font-bold tracking-tight text-[#1F2933] dark:text-[#F1F5F3]">
                Daily Food
              </h1>
            </div>
            <p className="mt-1.5 text-sm text-[#5F6C7B] dark:text-[#9CA8A3]">
              Kerala menu planner for {formatShortDate(state.menuDate)} ·{' '}
              {totalSelectedCount} selected today
            </p>
          </div>

          <button
            type="button"
            onClick={onSuggestTodayMenu}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#4A7C59] px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition-opacity hover:opacity-90"
          >
            <Shuffle className="h-3.5 w-3.5" />
            Suggest
          </button>
        </div>

        {/* Today's Menu Summary */}
        <div className="mt-3.5 grid grid-cols-2 gap-2">
          {MEAL_CATEGORIES.map((cat) => {
            const ids = state.todaySelections[cat] ?? []
            const picked = ids
              .map((id) => state.dishes.find((d) => d.id === id))
              .filter(Boolean) as KeralaDish[]
            const meta = MEAL_CATEGORY_META[cat]
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setActiveCategory(cat)}
                className={`rounded-2xl border p-2.5 text-left transition-all ${
                  activeCategory === cat
                    ? 'border-[#4A7C59] bg-white shadow-sm dark:bg-[#223028]'
                    : 'border-[#DCEADF] bg-white/75 hover:bg-white dark:border-[#2E3C34] dark:bg-[#1A241F]'
                }`}
              >
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[#4A7C59] dark:text-[#8EC89F]">
                  <span>{meta.emoji}</span>
                  <span>{cat}</span>
                </div>
                <p className="mt-1 line-clamp-2 text-sm font-medium text-[#1F2933] dark:text-[#F1F5F3]">
                  {picked.length > 0
                    ? picked.map((p) => p.name).join(', ')
                    : 'Tap to choose'}
                </p>
              </button>
            )
          })}
        </div>
      </header>

      {/* 4 Category Tabs */}
      <div
        role="tablist"
        aria-label="Meal categories"
        className="no-scrollbar -mx-1 flex gap-1.5 overflow-x-auto px-1 pb-0.5"
      >
        {MEAL_CATEGORIES.map((cat) => {
          const isSelected = activeCategory === cat
          const count = (state.todaySelections[cat] ?? []).length
          return (
            <button
              key={cat}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => setActiveCategory(cat)}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-2 text-sm font-medium transition-all ${
                isSelected
                  ? 'border-[#4A7C59] bg-[#4A7C59] text-white shadow-sm'
                  : 'border-[#E6E4DD] bg-[#F2F3F5] text-[#4B5563] hover:bg-[#E8EAED] dark:border-[#2A3530] dark:bg-[#1E2622] dark:text-[#B5C0BB]'
              }`}
            >
              <span>{MEAL_CATEGORY_META[cat].emoji}</span>
              <span>{cat}</span>
              {count > 0 && (
                <span
                  className={`rounded-full px-1.5 py-0.5 text-xs leading-none ${
                    isSelected
                      ? 'bg-white/20 text-white'
                      : 'bg-white text-[#4A7C59] dark:bg-[#141A18] dark:text-[#8EC89F]'
                  }`}
                >
                  {count}
                </span>
              )}
            </button>
          )
        })}
      </div>

      {/* Category Heading + Add Dish Toggle */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-bold text-[#1F2933] dark:text-[#F1F5F3]">
            {MEAL_CATEGORY_META[activeCategory].emoji} {activeCategory} Dishes
          </h2>
          <p className="text-xs text-[#5F6C7B] dark:text-[#9CA8A3]">
            Tap any Kerala dish to pick what to make today.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowAddForm((v) => !v)}
          className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#EAF3ED] px-3.5 py-2 text-xs font-semibold text-[#3B6849] transition-colors hover:bg-[#DCECE1] dark:bg-[#23362B] dark:text-[#9FD0AE]"
        >
          <Plus className="h-3.5 w-3.5" />
          Add Dish
        </button>
      </div>

      {/* Add Custom Dish Form */}
      {showAddForm && (
        <form
          onSubmit={handleAddSubmit}
          className="space-y-3 rounded-2xl border border-[#DCEADF] bg-white p-4 shadow-sm dark:border-[#2E3C34] dark:bg-[#1B2320]"
        >
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-[#1F2933] dark:text-[#F1F5F3]">
              New {activeCategory} dish
            </span>
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="text-xs text-[#5F6C7B]"
            >
              Cancel
            </button>
          </div>

          <input
            type="text"
            required
            value={newDishName}
            onChange={(e) => setNewDishName(e.target.value)}
            placeholder="e.g., Neyyappam, Choru & Pulissery..."
            className="h-11 w-full rounded-xl border border-[#E6E4DD] bg-[#FAF9F6] px-3 text-base text-[#1F2933] focus:border-[#4A7C59] focus:outline-none dark:border-[#2E3A34] dark:bg-[#141A18] dark:text-[#F1F5F3]"
          />

          <input
            type="text"
            value={newDishNote}
            onChange={(e) => setNewDishNote(e.target.value)}
            placeholder="Short note (optional, e.g., with coconut chutney)"
            className="h-11 w-full rounded-xl border border-[#E6E4DD] bg-[#FAF9F6] px-3 text-sm text-[#1F2933] focus:border-[#4A7C59] focus:outline-none dark:border-[#2E3A34] dark:bg-[#141A18] dark:text-[#F1F5F3]"
          />

          <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-1">
            {DISH_EMOJIS.map((em) => (
              <button
                key={em}
                type="button"
                onClick={() => setNewDishEmoji(em)}
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-xl ${
                  newDishEmoji === em
                    ? 'bg-[#EAF3ED] ring-2 ring-[#4A7C59]'
                    : 'bg-[#FAF9F6] dark:bg-[#141A18]'
                }`}
              >
                {em}
              </button>
            ))}
          </div>

          <button
            type="submit"
            disabled={!newDishName.trim()}
            className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#4A7C59] py-2.5 text-sm font-semibold text-white disabled:opacity-45"
          >
            <Plus className="h-4 w-4" />
            Save Dish
          </button>
        </form>
      )}

      {/* Dish Cards */}
      <ul className="space-y-2.5">
        {categoryDishes.map((dish) => {
          const isPicked = selectedIds.includes(dish.id)
          return (
            <li
              key={dish.id}
              className={`rounded-2xl border p-3.5 transition-all ${
                isPicked
                  ? 'border-[#4A7C59] bg-[#EDF6EF] shadow-sm dark:border-[#4A7C59] dark:bg-[#1F3127]'
                  : 'border-[#EAE7DF] bg-white hover:border-[#CFCBC0] dark:border-[#2A3530] dark:bg-[#1B2320]'
              }`}
            >
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => onToggleDishForToday(activeCategory, dish.id)}
                  className="flex min-w-0 flex-1 items-center gap-3 text-left"
                >
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-[#EFECE4] bg-white text-2xl dark:border-[#2E3A34] dark:bg-[#141A18]">
                    {dish.emoji}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-base font-semibold leading-tight text-[#1F2933] dark:text-[#F1F5F3]">
                      {dish.name}
                    </p>
                    {dish.note && (
                      <p className="mt-0.5 text-xs text-[#5F6C7B] dark:text-[#9CA8A3]">
                        {dish.note}
                      </p>
                    )}
                  </div>
                </button>

                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setEditing({ ...dish })}
                    aria-label={`Edit ${dish.name}`}
                    className="flex h-9 w-9 items-center justify-center rounded-full text-[#6B7280] hover:bg-black/5 dark:text-[#9CA8A3] dark:hover:bg-white/10"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>

                  <button
                    type="button"
                    onClick={() => onToggleDishForToday(activeCategory, dish.id)}
                    aria-label={isPicked ? `Remove ${dish.name} from today` : `Pick ${dish.name} for today`}
                    className={`flex h-9 w-9 items-center justify-center rounded-full border transition-colors ${
                      isPicked
                        ? 'border-[#4A7C59] bg-[#4A7C59] text-white'
                        : 'border-[#D1D5DB] bg-white text-transparent hover:border-[#4A7C59] dark:border-[#3A4741] dark:bg-[#141A18]'
                    }`}
                  >
                    <Check className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </li>
          )
        })}
      </ul>

      {/* Edit Dish Modal */}
      {editing && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 p-3 sm:items-center"
          role="dialog"
          aria-modal="true"
          aria-label="Edit dish"
        >
          <form
            onSubmit={handleSaveEdit}
            className="w-full max-w-md space-y-3.5 rounded-3xl border border-[#E6E4DD] bg-white p-5 shadow-2xl dark:border-[#2D3832] dark:bg-[#1B2320]"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-[#1F2933] dark:text-[#F1F5F3]">
                Edit Dish
              </h2>
              <button
                type="button"
                onClick={() => setEditing(null)}
                aria-label="Close editor"
                className="flex h-8 w-8 items-center justify-center rounded-full text-[#5F6C7B]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <input
              type="text"
              required
              value={editing.name}
              onChange={(e) => setEditing({ ...editing, name: e.target.value })}
              className="h-11 w-full rounded-xl border border-[#E6E4DD] bg-[#FAF9F6] px-3 text-base text-[#1F2933] focus:border-[#4A7C59] focus:outline-none dark:border-[#2E3A34] dark:bg-[#141A18] dark:text-[#F1F5F3]"
            />

            <input
              type="text"
              placeholder="Note (optional)"
              value={editing.note ?? ''}
              onChange={(e) => setEditing({ ...editing, note: e.target.value })}
              className="h-11 w-full rounded-xl border border-[#E6E4DD] bg-[#FAF9F6] px-3 text-sm text-[#1F2933] focus:border-[#4A7C59] focus:outline-none dark:border-[#2E3A34] dark:bg-[#141A18] dark:text-[#F1F5F3]"
            />

            <select
              aria-label="Meal category"
              value={editing.category}
              onChange={(e) =>
                setEditing({ ...editing, category: e.target.value as MealCategory })
              }
              className="h-11 w-full rounded-xl border border-[#E6E4DD] bg-[#FAF9F6] px-3 text-sm font-medium text-[#1F2933] dark:border-[#2E3A34] dark:bg-[#141A18] dark:text-[#F1F5F3]"
            >
              {MEAL_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>

            <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-1">
              {DISH_EMOJIS.map((em) => (
                <button
                  key={em}
                  type="button"
                  onClick={() => setEditing({ ...editing, emoji: em })}
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-xl ${
                    editing.emoji === em
                      ? 'bg-[#EAF3ED] ring-2 ring-[#4A7C59]'
                      : 'bg-[#FAF9F6] dark:bg-[#141A18]'
                  }`}
                >
                  {em}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  onDeleteDish(editing.id)
                  setEditing(null)
                }}
                aria-label="Delete dish"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#F5CACA] bg-[#FDECEC] text-[#A63A3A]"
              >
                <Trash2 className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="flex-1 rounded-xl border border-[#E6E4DD] py-2.5 text-sm font-semibold text-[#5F6C7B] dark:border-[#2E3A34] dark:text-[#B5C0BB]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="flex-1 rounded-xl bg-[#4A7C59] py-2.5 text-sm font-semibold text-white"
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
