import { useRef, useState } from 'react'
import {
  AlertTriangle,
  Calendar,
  Check,
  Cloud,
  ImagePlus,
  Leaf,
  Minus,
  Moon,
  PackageOpen,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Settings,
  Sparkles,
  Sun,
  Trash2,
  Type,
  X,
} from 'lucide-react'
import {
  formatQuantity,
  QUANTITY_UNITS,
  type PantryItem,
  type QuantityUnit,
  type StorageZone,
} from '../types'
import {
  addDaysToDateString,
  diffDaysBetween,
  diffDaysFromToday,
  formatDaysLeftLabel,
  formatShortDate,
  getTodayString,
  getUrgencyLevel,
  getUrgencyPillClasses,
} from '../utils/dateUtils'
import { createCompactThumbnail, FOOD_ICON_CHOICES } from '../utils/itemIconFinder'

interface UseSoonTabProps {
  items: PantryItem[]
  onMarkOpened: (id: string) => void
  onMarkUsed: (item: PantryItem) => void
  onUpdateItem: (item: PantryItem) => void
  onDeleteItem: (item: PantryItem) => void
  onResetDemoData: () => void
  onGoToQuickAdd: () => void
  darkMode: boolean
  onToggleDarkMode: () => void
  largeFont: boolean
  onToggleLargeFont: () => void
  cloudSyncEnabled: boolean
  onOpenCloudSync: () => void
}

type ZoneFilter = 'All' | StorageZone

const ZONE_FILTERS: ZoneFilter[] = ['All', 'Fridge', 'Freezer', 'Pantry']
const STORAGE_ZONES: StorageZone[] = ['Fridge', 'Freezer', 'Pantry']
const QUICK_DAY_CHIPS = [2, 4, 7, 14, 30]

function getAccentBarClass(daysLeft: number): string {
  switch (getUrgencyLevel(daysLeft)) {
    case 'overdue':
      return 'bg-[#D97777]'
    case 'soon':
      return 'bg-[#DDA15E]'
    case 'upcoming':
      return 'bg-[#E2C044]'
    case 'fresh':
      return 'bg-[#4A7C59]'
  }
}

function getExpiryProgress(
  addedDate: string,
  expiryDate: string,
  daysLeft: number,
): number {
  if (daysLeft <= 0) return 100
  const totalSpan = Math.max(1, diffDaysBetween(addedDate, expiryDate))
  const elapsed = totalSpan - daysLeft
  const pct = Math.round((elapsed / totalSpan) * 100)
  return Math.min(96, Math.max(10, pct))
}

export function UseSoonTab({
  items,
  onMarkOpened,
  onMarkUsed,
  onUpdateItem,
  onDeleteItem,
  onResetDemoData,
  onGoToQuickAdd,
  darkMode,
  onToggleDarkMode,
  largeFont,
  onToggleLargeFont,
  cloudSyncEnabled,
  onOpenCloudSync,
}: UseSoonTabProps) {
  const [zoneFilter, setZoneFilter] = useState<ZoneFilter>('All')
  const [searchQuery, setSearchQuery] = useState('')
  const [settingsOpen, setSettingsOpen] = useState(false)

  // Edit modal state
  const [editing, setEditing] = useState<PantryItem | null>(null)
  const [editQty, setEditQty] = useState('')
  const [editUnit, setEditUnit] = useState<QuantityUnit>('pack')
  const [editOpenedDays, setEditOpenedDays] = useState('')
  const [editIconOpen, setEditIconOpen] = useState(false)
  const editPhotoRef = useRef<HTMLInputElement | null>(null)

  const sortedItems = [...items].sort((a, b) => {
    const dateCmp = a.expiryDate.localeCompare(b.expiryDate)
    if (dateCmp !== 0) return dateCmp
    return a.name.localeCompare(b.name)
  })

  const zoneFilteredItems =
    zoneFilter === 'All'
      ? sortedItems
      : sortedItems.filter((item) => item.storageZone === zoneFilter)

  const trimmedSearch = searchQuery.trim().toLowerCase()
  const filteredItems = trimmedSearch
    ? zoneFilteredItems.filter(
        (item) =>
          item.name.toLowerCase().includes(trimmedSearch) ||
          item.category.toLowerCase().includes(trimmedSearch) ||
          item.storageZone.toLowerCase().includes(trimmedSearch) ||
          (item.notes && item.notes.toLowerCase().includes(trimmedSearch)),
      )
    : zoneFilteredItems

  const expiredCount = items.filter(
    (item) => diffDaysFromToday(item.expiryDate) < 0,
  ).length
  const soonCount = items.filter((item) => {
    const d = diffDaysFromToday(item.expiryDate)
    return d >= 0 && d <= 3
  }).length
  const urgentCount = expiredCount + soonCount
  const freshCount = items.length - urgentCount

  const summaryText =
    items.length === 0
      ? 'Your pantry list is empty'
      : urgentCount === 0
        ? 'Everything in your kitchen is fresh'
        : urgentCount === 1
          ? '1 item to use in the next 3 days'
          : `${urgentCount} items to use in the next 3 days`

  const startEditing = (item: PantryItem) => {
    setEditing({ ...item })
    setEditQty(item.quantity ? String(item.quantity) : '')
    setEditUnit(item.unit ?? 'pack')
    setEditOpenedDays(item.openedShelfLifeDays ? String(item.openedShelfLifeDays) : '')
    setEditIconOpen(false)
  }

  const adjustEditQty = (delta: number) => {
    const step = editUnit === 'g' || editUnit === 'ml' ? 50 : editUnit === 'kg' || editUnit === 'L' ? 0.5 : 1
    const current = Number(editQty) || 0
    const next = Math.max(0.1, Number((current + delta * step).toFixed(2)))
    setEditQty(Number.isInteger(next) ? String(next) : String(next))
  }

  const handleEditPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file || !editing) return
    try {
      const thumb = await createCompactThumbnail(file)
      setEditing((cur) => (cur ? { ...cur, photoUrl: thumb } : null))
      setEditIconOpen(false)
    } catch {
      // ignore invalid image
    } finally {
      if (editPhotoRef.current) editPhotoRef.current.value = ''
    }
  }

  const saveEdit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!editing || !editing.name.trim() || !editing.expiryDate) return
    const parsedQty = Number(editQty)
    const hasQty = Number.isFinite(parsedQty) && parsedQty > 0
    const parsedOpened = Number(editOpenedDays)
    onUpdateItem({
      ...editing,
      name: editing.name.trim(),
      category: editing.category.trim() || 'Groceries',
      quantity: hasQty ? parsedQty : undefined,
      unit: hasQty ? editUnit : undefined,
      openedDate: editing.openedDate || undefined,
      openedShelfLifeDays:
        editOpenedDays && parsedOpened > 0 ? Math.round(parsedOpened) : undefined,
      notes: editing.notes?.trim() || undefined,
    })
    setEditing(null)
  }

  return (
    <div className="space-y-3.5">
      {/* Fresh Header Card */}
      <header className="relative rounded-3xl border border-[#DCEADF] bg-gradient-to-br from-[#EDF5EF] via-[#F7FBF8] to-white p-4 shadow-[0_2px_10px_rgba(74,124,89,0.06)] dark:border-[#2A3B31] dark:from-[#1A2620] dark:via-[#17201C] dark:to-[#1B2320]">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-[#4A7C59] text-white shadow-sm">
                <Leaf className="h-5 w-5" />
              </span>
              <h1 className="text-2xl font-bold tracking-tight text-[#1F2933] dark:text-[#F1F5F3]">
                FreshKeep
              </h1>
            </div>
            <p className="mt-1.5 text-sm font-medium text-[#2F3E46] dark:text-[#C8D3CE]">
              {summaryText}
            </p>
            {items.length > 0 && (
              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                <span className="inline-flex items-center rounded-full bg-white/90 px-2.5 py-0.5 text-xs font-medium text-[#3B6849] ring-1 ring-[#D4E6D9] dark:bg-[#233229] dark:text-[#9FD0AE] dark:ring-[#32473B]">
                  {freshCount} fresh
                </span>
                {soonCount > 0 && (
                  <span className="inline-flex items-center rounded-full bg-[#FEF3E2] px-2.5 py-0.5 text-xs font-medium text-[#9A5B13] ring-1 ring-[#F7DEC0] dark:bg-[#4A2810] dark:text-[#FFB36B] dark:ring-[#7C4319]">
                    {soonCount} use soon
                  </span>
                )}
                {expiredCount > 0 && (
                  <span className="inline-flex items-center rounded-full bg-[#FDECEC] px-2.5 py-0.5 text-xs font-semibold text-[#A63A3A] ring-1 ring-[#F5CACA] dark:bg-[#3D1D1D] dark:text-[#F49C9C] dark:ring-[#622D2D]">
                    {expiredCount} expired
                  </span>
                )}
              </div>
            )}
          </div>

          <div className="relative flex items-center gap-1.5">
            <button
              type="button"
              onClick={onToggleDarkMode}
              aria-label={
                darkMode ? 'Switch to light mode' : 'Switch to dark mode'
              }
              title={darkMode ? 'Light mode' : 'Dark mode'}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-[#DCEADF] bg-white/90 text-[#5F6C7B] transition-colors hover:bg-white hover:text-[#1F2933] dark:border-[#2E3C34] dark:bg-[#222D28] dark:text-[#C8D3CE] dark:hover:text-white"
            >
              {darkMode ? (
                <Sun className="h-4 w-4 text-[#F3C677]" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setSettingsOpen((prev) => !prev)}
              aria-label="Settings"
              aria-expanded={settingsOpen}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-[#DCEADF] bg-white/90 text-[#5F6C7B] transition-colors hover:bg-white hover:text-[#1F2933] dark:border-[#2E3C34] dark:bg-[#222D28] dark:text-[#C8D3CE] dark:hover:text-white"
            >
              <Settings className="h-4 w-4" />
            </button>

            {settingsOpen && (
              <>
                <div
                  className="fixed inset-0 z-20"
                  onClick={() => setSettingsOpen(false)}
                />
                <div className="absolute right-0 top-11 z-30 w-60 rounded-2xl border border-[#E6E4DD] bg-white p-2 shadow-lg dark:border-[#2D3832] dark:bg-[#1E2622]">
                  <div className="px-3 py-1.5 text-xs font-medium text-[#5F6C7B] dark:text-[#9CA8A3]">
                    Display &amp; Storage
                  </div>

                  <button
                    type="button"
                    onClick={onToggleDarkMode}
                    className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-sm font-medium text-[#1F2933] transition-colors hover:bg-[#FAF9F6] dark:text-[#F1F5F3] dark:hover:bg-[#26312C]"
                  >
                    <span className="flex items-center gap-2.5">
                      {darkMode ? (
                        <Sun className="h-4 w-4 text-[#F3C677]" />
                      ) : (
                        <Moon className="h-4 w-4 text-[#4A7C59]" />
                      )}
                      Dark Mode
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                        darkMode
                          ? 'bg-[#4A7C59] text-white'
                          : 'bg-[#EEF0F2] text-[#5F6C7B]'
                      }`}
                    >
                      {darkMode ? 'ON' : 'OFF'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={onToggleLargeFont}
                    className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-sm font-medium text-[#1F2933] transition-colors hover:bg-[#FAF9F6] dark:text-[#F1F5F3] dark:hover:bg-[#26312C]"
                  >
                    <span className="flex items-center gap-2.5">
                      <Type className="h-4 w-4 text-[#4A7C59]" />
                      Extra Large Font
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                        largeFont
                          ? 'bg-[#4A7C59] text-white'
                          : 'bg-[#EEF0F2] text-[#5F6C7B]'
                      }`}
                    >
                      {largeFont ? 'ON' : 'OFF'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setSettingsOpen(false)
                      onOpenCloudSync()
                    }}
                    className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-sm font-medium text-[#1F2933] transition-colors hover:bg-[#FAF9F6] dark:text-[#F1F5F3] dark:hover:bg-[#26312C]"
                  >
                    <span className="flex items-center gap-2.5">
                      <Cloud className="h-4 w-4 text-[#4A7C59]" />
                      Cloud Sync
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                        cloudSyncEnabled
                          ? 'bg-[#4A7C59] text-white'
                          : 'bg-[#EEF0F2] text-[#5F6C7B]'
                      }`}
                    >
                      {cloudSyncEnabled ? 'ON' : 'OFF'}
                    </span>
                  </button>

                  <div className="my-1 border-t border-[#F0EEE8] dark:border-[#2A3530]" />

                  <button
                    type="button"
                    onClick={() => {
                      onResetDemoData()
                      setSettingsOpen(false)
                    }}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm font-medium text-[#1F2933] transition-colors hover:bg-[#FAF9F6] dark:text-[#F1F5F3] dark:hover:bg-[#26312C]"
                  >
                    <RotateCcw className="h-4 w-4 text-[#4A7C59]" />
                    Reset Demo Data
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Search Bar */}
      <div className="relative">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8C96A0]" />
        <input
          type="search"
          aria-label="Search pantry items"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search items in your pantry..."
          className="h-11 w-full rounded-2xl border border-[#E2E4E8] bg-[#F2F3F5] pl-10 pr-9 text-base text-[#1F2933] shadow-[0_1px_2px_rgba(31,41,51,0.03)] placeholder:text-[#7B848E] focus:border-[#4A7C59] focus:bg-[#EAECEF] focus:outline-none dark:border-[#323D37] dark:bg-[#232B27] dark:text-[#F1F5F3] dark:placeholder:text-[#8B9791] dark:focus:bg-[#28322D]"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => setSearchQuery('')}
            aria-label="Clear search"
            className="absolute right-2.5 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-[#8C96A0] hover:bg-[#F2F3F5] hover:text-[#1F2933] dark:hover:bg-[#26312C] dark:hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Zone Filter Chips */}
      <div
        role="tablist"
        aria-label="Filter by storage zone"
        className="no-scrollbar -mx-1 flex gap-1.5 overflow-x-auto px-1 pb-0.5"
      >
        {ZONE_FILTERS.map((zone) => {
          const isSelected = zoneFilter === zone
          const count =
            zone === 'All'
              ? items.length
              : items.filter((i) => i.storageZone === zone).length

          return (
            <button
              key={zone}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => setZoneFilter(zone)}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-sm font-medium transition-all ${
                isSelected
                  ? 'border-[#4A7C59] bg-[#4A7C59] text-white shadow-sm'
                  : 'border-[#E6E4DD] bg-[#F2F3F5] text-[#4B5563] hover:bg-[#E8EAED] hover:text-[#1F2933] dark:border-[#2A3530] dark:bg-[#1E2622] dark:text-[#B5C0BB] dark:hover:bg-[#26312C]'
              }`}
            >
              <span>{zone}</span>
              <span
                className={`rounded-full px-1.5 py-0.5 text-xs leading-none ${
                  isSelected
                    ? 'bg-white/20 text-white'
                    : 'bg-white text-[#4B5563] dark:bg-[#141A18] dark:text-[#B5C0BB]'
                }`}
              >
                {count}
              </span>
            </button>
          )
        })}
      </div>

      {/* Item List */}
      {filteredItems.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-[#DAD7CE] bg-white/80 px-6 py-10 text-center dark:border-[#2D3832] dark:bg-[#1B2320]/80">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[#EAF3ED] text-[#4A7C59] dark:bg-[#233329] dark:text-[#9FD0AE]">
            <Sparkles className="h-5 w-5" />
          </div>
          <p className="text-base font-medium text-[#1F2933] dark:text-[#F1F5F3]">
            {trimmedSearch
              ? `No items matching "${searchQuery.trim()}"`
              : zoneFilter === 'All'
                ? 'No items tracked yet'
                : `Nothing in your ${zoneFilter} right now`}
          </p>
          <p className="mt-1 text-sm text-[#5F6C7B] dark:text-[#9CA8A3]">
            {trimmedSearch
              ? 'Try another search term or clear the filter.'
              : 'Scan a label or tap a preset to add groceries in seconds.'}
          </p>
          {!trimmedSearch && (
            <button
              type="button"
              onClick={onGoToQuickAdd}
              className="mt-4 inline-flex items-center rounded-full bg-[#4A7C59] px-5 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-90"
            >
              Add First Item
            </button>
          )}
        </div>
      ) : (
        <ul className="space-y-3">
          {filteredItems.map((item) => {
            const daysLeft = diffDaysFromToday(item.expiryDate)
            const pillClasses = getUrgencyPillClasses(daysLeft)
            const lightPillClasses = getUrgencyPillClasses(daysLeft, false)
            const daysLabel = formatDaysLeftLabel(daysLeft)
            const accentBar = getAccentBarClass(daysLeft)
            const qtyLabel = formatQuantity(item.quantity, item.unit)
            const progressPct = getExpiryProgress(
              item.addedDate,
              item.expiryDate,
              daysLeft,
            )

            return (
              <li
                key={item.id}
                className="relative overflow-hidden rounded-2xl border border-[#EAE7DF] bg-white px-3.5 py-3 pl-4 shadow-[0_1px_4px_rgba(31,41,51,0.03)] transition-shadow hover:shadow-sm dark:border-[#2A3530] dark:bg-[#1B2320]"
              >
                <span
                  aria-hidden="true"
                  className={`absolute bottom-3 left-0 top-3 w-1 rounded-r-full ${accentBar}`}
                />

                <div className="flex items-start justify-between gap-2.5">
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-[#EFECE4] bg-[#FAF9F6] text-3xl dark:border-[#2E3A34] dark:bg-[#141A18]">
                      {item.photoUrl ? (
                        <img
                          src={item.photoUrl}
                          alt={item.name}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <span>{item.emoji}</span>
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <h2 className="truncate text-base font-semibold leading-tight text-[#1F2933] dark:text-[#F1F5F3]">
                          {item.name}
                        </h2>
                        {qtyLabel && (
                          <span className="inline-flex items-center rounded-md bg-[#E6F2F5] px-2 py-0.5 text-xs font-semibold text-[#1E5F6E] dark:bg-[#1B3137] dark:text-[#8CD4E6]">
                            {qtyLabel}
                          </span>
                        )}
                      </div>
                      <div className="mt-0.5 flex items-center gap-1.5 text-xs text-[#5F6C7B] dark:text-[#9CA8A3]">
                        <span className="font-medium text-[#475569] dark:text-[#C8D3CE]">
                          {item.storageZone}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{item.category}</span>
                      </div>

                      <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                        <span
                          className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs font-semibold ${lightPillClasses} dark:border-[#3A6347] dark:bg-[#233B2C] dark:text-[#8FD1A4]`}
                        >
                          <Calendar className="h-3 w-3 shrink-0" />
                          {formatShortDate(item.expiryDate)}
                        </span>

                        {item.openedDate ? (
                          <span className="inline-flex items-center gap-1 rounded-md border border-[#CBE4EA] bg-[#EDF7F9] px-2 py-0.5 text-xs font-semibold text-[#1E5F6E] dark:border-[#2C4E57] dark:bg-[#1B3137] dark:text-[#8CD4E6]">
                            <PackageOpen className="h-3 w-3 shrink-0" />
                            Opened {formatShortDate(item.openedDate)}
                          </span>
                        ) : item.openedShelfLifeDays ? (
                          <span className="inline-flex items-center rounded-md bg-[#F3F4F6] px-2 py-0.5 text-xs font-medium text-[#5F6C7B] dark:bg-[#242E2A] dark:text-[#A9B5B0]">
                            {item.openedShelfLifeDays}d opened
                          </span>
                        ) : null}

                        {item.notes && (
                          <span className="inline-flex items-center rounded-md bg-[#F3F4F6] px-2 py-0.5 text-xs text-[#475569] dark:bg-[#242E2A] dark:text-[#C8D3CE]">
                            {item.notes}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-col items-end gap-1 self-start">
                    {daysLeft < 0 && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#A63A3A] px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-white shadow-xs">
                        <AlertTriangle className="h-3 w-3" />
                        Expired
                      </span>
                    )}
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${pillClasses}`}
                    >
                      {daysLabel}
                    </span>
                  </div>
                </div>

                {/* Progress + Actions */}
                <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-[#F4F2EC] pt-2.5 dark:border-[#27322D]">
                  <div className="min-w-[60px] flex-1">
                    <div
                      className="h-1.5 w-full overflow-hidden rounded-full bg-[#EFECE4] dark:bg-[#27322D]"
                      title={`Expiry progress: ${progressPct}%`}
                    >
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${accentBar}`}
                        style={{ width: `${progressPct}%` }}
                      />
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => startEditing(item)}
                      className="inline-flex items-center gap-1 rounded-full border border-[#E6E4DD] bg-[#FAF9F6] px-2.5 py-1.5 text-xs font-medium text-[#1F2933] transition-colors hover:bg-[#F0EEE7] dark:border-[#2E3A34] dark:bg-[#141A18] dark:text-[#E2E8E5] dark:hover:bg-[#232D29]"
                    >
                      <Pencil className="h-3.5 w-3.5 text-[#5F6C7B] dark:text-[#9CA8A3]" />
                      Edit
                    </button>
                    {!item.openedDate && (
                      <button
                        type="button"
                        onClick={() => onMarkOpened(item.id)}
                        className="inline-flex items-center gap-1 rounded-full border border-[#E6E4DD] bg-[#FAF9F6] px-2.5 py-1.5 text-xs font-medium text-[#1F2933] transition-colors hover:bg-[#F0EEE7] dark:border-[#2E3A34] dark:bg-[#141A18] dark:text-[#E2E8E5] dark:hover:bg-[#232D29]"
                      >
                        <PackageOpen className="h-3.5 w-3.5 text-[#5F6C7B] dark:text-[#9CA8A3]" />
                        Opened
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onMarkUsed(item)}
                      className="inline-flex items-center gap-1 rounded-full bg-[#EAF3ED] px-3 py-1.5 text-xs font-semibold text-[#3B6849] transition-colors hover:bg-[#DCECE1] dark:bg-[#23362B] dark:text-[#9FD0AE] dark:hover:bg-[#2B4335]"
                    >
                      <Check className="h-3.5 w-3.5" />
                      Used
                    </button>
                  </div>
                </div>
              </li>
            )
          })}
        </ul>
      )}

      {/* Edit Pantry Item Modal */}
      {editing && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center overflow-y-auto bg-black/45 p-3 sm:items-center"
          role="dialog"
          aria-modal="true"
          aria-label="Edit pantry item"
        >
          <form
            onSubmit={saveEdit}
            className="my-auto w-full max-w-md space-y-3.5 rounded-3xl border border-[#E6E4DD] bg-white p-5 shadow-2xl dark:border-[#2D3832] dark:bg-[#1B2320]"
          >
            <input
              ref={editPhotoRef}
              type="file"
              accept="image/*"
              onChange={handleEditPhoto}
              className="hidden"
            />

            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-[#1F2933] dark:text-[#F1F5F3]">
                Edit Pantry Item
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

            {/* Name & Icon */}
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setEditIconOpen((v) => !v)}
                aria-label="Change icon or photo"
                className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#D8E5DC] bg-[#F3F8F4] text-2xl dark:border-[#32473B] dark:bg-[#233229]"
              >
                {editing.photoUrl ? (
                  <img
                    src={editing.photoUrl}
                    alt={editing.name}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <span>{editing.emoji}</span>
                )}
              </button>
              <input
                type="text"
                required
                value={editing.name}
                onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                placeholder="Item name"
                className="h-12 w-full rounded-xl border border-[#E6E4DD] bg-[#FAF9F6] px-3 text-base text-[#1F2933] focus:border-[#4A7C59] focus:outline-none dark:border-[#2E3A34] dark:bg-[#141A18] dark:text-[#F1F5F3]"
              />
            </div>

            {editIconOpen && (
              <div className="rounded-2xl border border-[#E2ECE5] bg-[#F8FBF9] p-2.5 dark:border-[#2E3C34] dark:bg-[#141A18]">
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#1F2933] dark:text-[#F1F5F3]">
                    Pick icon or photo
                  </span>
                  <div className="flex gap-1.5">
                    {editing.photoUrl && (
                      <button
                        type="button"
                        onClick={() => setEditing({ ...editing, photoUrl: undefined })}
                        className="rounded-full bg-[#FDECEC] px-2.5 py-1 text-xs font-medium text-[#A63A3A]"
                      >
                        Remove
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => editPhotoRef.current?.click()}
                      className="inline-flex items-center gap-1 rounded-full bg-[#4A7C59] px-2.5 py-1 text-xs font-medium text-white"
                    >
                      <ImagePlus className="h-3 w-3" /> Photo
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-8 gap-1">
                  {FOOD_ICON_CHOICES.map((choice) => (
                    <button
                      key={choice}
                      type="button"
                      onClick={() => {
                        setEditing({ ...editing, emoji: choice, photoUrl: undefined })
                        setEditIconOpen(false)
                      }}
                      className="flex h-8 items-center justify-center rounded-lg bg-white text-lg hover:bg-[#EAF3ED] dark:bg-[#1B2320]"
                    >
                      {choice}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Quantity & Unit */}
            <div>
              <label className="mb-1 block text-sm font-medium text-[#5F6C7B] dark:text-[#9CA8A3]">
                Quantity (count / kg / pack / box)
              </label>
              <div className="grid grid-cols-[auto_1fr_auto_1.2fr] gap-2">
                <button
                  type="button"
                  onClick={() => adjustEditQty(-1)}
                  aria-label="Decrease quantity"
                  className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#E6E4DD] bg-[#FAF9F6] text-[#1F2933] dark:border-[#2E3A34] dark:bg-[#141A18] dark:text-[#F1F5F3]"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <input
                  type="number"
                  min={0.1}
                  step="any"
                  inputMode="decimal"
                  value={editQty}
                  onChange={(e) => setEditQty(e.target.value)}
                  placeholder="Qty"
                  className="h-11 w-full rounded-xl border border-[#E6E4DD] bg-[#FAF9F6] px-2 text-center text-base font-semibold text-[#1F2933] dark:border-[#2E3A34] dark:bg-[#141A18] dark:text-[#F1F5F3]"
                />
                <button
                  type="button"
                  onClick={() => adjustEditQty(1)}
                  aria-label="Increase quantity"
                  className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#E6E4DD] bg-[#FAF9F6] text-[#1F2933] dark:border-[#2E3A34] dark:bg-[#141A18] dark:text-[#F1F5F3]"
                >
                  <Plus className="h-4 w-4" />
                </button>
                <select
                  value={editUnit}
                  onChange={(e) => setEditUnit(e.target.value as QuantityUnit)}
                  className="h-11 w-full rounded-xl border border-[#E6E4DD] bg-[#FAF9F6] px-2 text-sm font-medium text-[#1F2933] dark:border-[#2E3A34] dark:bg-[#141A18] dark:text-[#F1F5F3]"
                >
                  {QUANTITY_UNITS.map((u) => (
                    <option key={u.value} value={u.value}>
                      {u.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Storage Zone */}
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

            {/* Expiry Date */}
            <div>
              <label className="mb-1 block text-sm font-medium text-[#5F6C7B] dark:text-[#9CA8A3]">
                Expiry date
              </label>
              <input
                type="date"
                required
                value={editing.expiryDate}
                onChange={(e) => setEditing({ ...editing, expiryDate: e.target.value })}
                className="h-11 w-full rounded-xl border border-[#E6E4DD] bg-[#FAF9F6] px-3 text-base text-[#1F2933] dark:border-[#2E3A34] dark:bg-[#141A18] dark:text-[#F1F5F3]"
              />
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {QUICK_DAY_CHIPS.map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() =>
                      setEditing({
                        ...editing,
                        expiryDate: addDaysToDateString(getTodayString(), d),
                      })
                    }
                    className="rounded-full border border-[#E6E4DD] bg-[#FAF9F6] px-2.5 py-0.5 text-xs font-medium text-[#5F6C7B] hover:border-[#4A7C59] dark:border-[#2E3A34] dark:bg-[#141A18]"
                  >
                    +{d}d
                  </button>
                ))}
              </div>
            </div>

            {/* Opened Date & Category */}
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="mb-1 block text-sm font-medium text-[#5F6C7B] dark:text-[#9CA8A3]">
                  Opened date
                </label>
                <input
                  type="date"
                  value={editing.openedDate ?? ''}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      openedDate: e.target.value || undefined,
                    })
                  }
                  className="h-11 w-full rounded-xl border border-[#E6E4DD] bg-[#FAF9F6] px-2.5 text-sm text-[#1F2933] dark:border-[#2E3A34] dark:bg-[#141A18] dark:text-[#F1F5F3]"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-[#5F6C7B] dark:text-[#9CA8A3]">
                  Days after opening
                </label>
                <input
                  type="number"
                  min={1}
                  max={365}
                  value={editOpenedDays}
                  onChange={(e) => setEditOpenedDays(e.target.value)}
                  placeholder="e.g., 3"
                  className="h-11 w-full rounded-xl border border-[#E6E4DD] bg-[#FAF9F6] px-3 text-base text-[#1F2933] dark:border-[#2E3A34] dark:bg-[#141A18] dark:text-[#F1F5F3]"
                />
              </div>
            </div>

            {/* Category & Notes */}
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="mb-1 block text-sm font-medium text-[#5F6C7B] dark:text-[#9CA8A3]">
                  Category
                </label>
                <input
                  type="text"
                  value={editing.category}
                  onChange={(e) => setEditing({ ...editing, category: e.target.value })}
                  className="h-11 w-full rounded-xl border border-[#E6E4DD] bg-[#FAF9F6] px-3 text-sm text-[#1F2933] dark:border-[#2E3A34] dark:bg-[#141A18] dark:text-[#F1F5F3]"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-[#5F6C7B] dark:text-[#9CA8A3]">
                  Notes
                </label>
                <input
                  type="text"
                  value={editing.notes ?? ''}
                  onChange={(e) => setEditing({ ...editing, notes: e.target.value })}
                  placeholder="Optional note"
                  className="h-11 w-full rounded-xl border border-[#E6E4DD] bg-[#FAF9F6] px-3 text-sm text-[#1F2933] dark:border-[#2E3A34] dark:bg-[#141A18] dark:text-[#F1F5F3]"
                />
              </div>
            </div>

            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  onDeleteItem(editing)
                  setEditing(null)
                }}
                aria-label="Delete item"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#F5CACA] bg-[#FDECEC] text-[#A63A3A] hover:bg-[#FADADA]"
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
