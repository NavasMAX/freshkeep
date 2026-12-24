import { useEffect, useRef, useState } from 'react'
import { RotateCcw, ShoppingBag } from 'lucide-react'
import { BottomNav } from './components/BottomNav'
import { QuickAddTab } from './components/QuickAddTab'
import { ShopSearchTab } from './components/ShopSearchTab'
import { ShortageTab } from './components/ShortageTab'
import { UseSoonTab } from './components/UseSoonTab'
import {
  createSeedPantryItems,
  createSeedShoppingItems,
  createSeedShortageItems,
  GROCERY_PRESETS,
} from './data/seedData'
import type {
  PantryItem,
  QuantityUnit,
  ShoppingItem,
  ShortageItem,
  StockStatus,
  TabId,
} from './types'
import {
  addDaysToDateString,
  diffDaysFromToday,
  formatShortDate,
  getTodayString,
} from './utils/dateUtils'
import { findItemIcon } from './utils/itemIconFinder'

const PANTRY_STORAGE_KEY = 'freshkeep_pantry_v1'
const SHOPPING_STORAGE_KEY = 'freshkeep_shopping_v1'
const SHORTAGE_STORAGE_KEY = 'freshkeep_shortage_v1'
const THEME_STORAGE_KEY = 'freshkeep_theme_v1'
const FONT_SIZE_STORAGE_KEY = 'freshkeep_font_size_v1'

function loadFromStorage<T>(key: string, fallback: () => T): T {
  try {
    const raw = localStorage.getItem(key)
    if (raw === null) return fallback()
    return JSON.parse(raw) as T
  } catch {
    return fallback()
  }
}

function generateId(prefix: string): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return `${prefix}-${crypto.randomUUID()}`
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
}

interface ToastState {
  id: number
  message: string
  usedItem?: PantryItem
}

export function App() {
  const [activeTab, setActiveTab] = useState<TabId>('use-soon')

  const [pantryItems, setPantryItems] = useState<PantryItem[]>(() =>
    loadFromStorage(PANTRY_STORAGE_KEY, createSeedPantryItems),
  )

  const [shoppingItems, setShoppingItems] = useState<ShoppingItem[]>(() =>
    loadFromStorage(SHOPPING_STORAGE_KEY, createSeedShoppingItems),
  )

  const [shortageItems, setShortageItems] = useState<ShortageItem[]>(() =>
    loadFromStorage(SHORTAGE_STORAGE_KEY, createSeedShortageItems),
  )

  const [darkMode, setDarkMode] = useState<boolean>(() =>
    loadFromStorage(THEME_STORAGE_KEY, () => false),
  )

  const [largeFont, setLargeFont] = useState<boolean>(() =>
    loadFromStorage(FONT_SIZE_STORAGE_KEY, () => false),
  )

  const [toast, setToast] = useState<ToastState | null>(null)
  const toastTimerRef = useRef<number | null>(null)

  useEffect(() => {
    try {
      localStorage.setItem(PANTRY_STORAGE_KEY, JSON.stringify(pantryItems))
    } catch {
      // Ignore storage quota errors gracefully
    }
  }, [pantryItems])

  useEffect(() => {
    try {
      localStorage.setItem(SHOPPING_STORAGE_KEY, JSON.stringify(shoppingItems))
    } catch {
      // Ignore storage quota errors gracefully
    }
  }, [shoppingItems])

  useEffect(() => {
    try {
      localStorage.setItem(SHORTAGE_STORAGE_KEY, JSON.stringify(shortageItems))
    } catch {
      // Ignore storage quota errors gracefully
    }
  }, [shortageItems])

  useEffect(() => {
    const root = document.documentElement
    root.classList.toggle('dark', darkMode)
    const themeMeta = document.querySelector('meta[name="theme-color"]')
    if (themeMeta) {
      themeMeta.setAttribute('content', darkMode ? '#111615' : '#FAF9F6')
    }
    try {
      localStorage.setItem(THEME_STORAGE_KEY, JSON.stringify(darkMode))
    } catch {
      // Ignore storage quota errors gracefully
    }
  }, [darkMode])

  useEffect(() => {
    document.documentElement.classList.toggle('font-large', largeFont)
    try {
      localStorage.setItem(FONT_SIZE_STORAGE_KEY, JSON.stringify(largeFont))
    } catch {
      // Ignore storage quota errors gracefully
    }
  }, [largeFont])

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current)
      }
    }
  }, [])

  const showToast = (message: string, durationMs = 2800, usedItem?: PantryItem) => {
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current)
    }
    const id = Date.now()
    setToast({ id, message, usedItem })
    toastTimerRef.current = window.setTimeout(() => {
      setToast((current) => (current?.id === id ? null : current))
    }, durationMs)
  }

  const handleMarkOpened = (id: string) => {
    const today = getTodayString()
    let toastMsg = 'Marked as opened'

    setPantryItems((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item

        let nextExpiry = item.expiryDate
        if (item.openedShelfLifeDays && item.openedShelfLifeDays > 0) {
          const openedExpiry = addDaysToDateString(
            today,
            item.openedShelfLifeDays,
          )
          if (openedExpiry < item.expiryDate) {
            nextExpiry = openedExpiry
          }
        }

        toastMsg =
          nextExpiry !== item.expiryDate
            ? `${item.name} opened · use by ${formatShortDate(nextExpiry)}`
            : `${item.name} marked as opened`

        return {
          ...item,
          openedDate: today,
          expiryDate: nextExpiry,
        }
      }),
    )

    showToast(toastMsg)
  }

  const handleMarkUsed = (item: PantryItem) => {
    setPantryItems((prev) => prev.filter((p) => p.id !== item.id))
    showToast(`Finished ${item.name}`, 4000, item)
  }

  const handleUndoUsed = (item: PantryItem) => {
    setPantryItems((prev) => {
      if (prev.some((p) => p.id === item.id)) return prev
      return [...prev, item]
    })
    setToast(null)
  }

  const handleSendUsedToShopping = (item: PantryItem) => {
    const newShopping: ShoppingItem = {
      id: generateId('shop'),
      name: item.name,
      emoji: item.emoji,
      category: item.category,
      storageZone: item.storageZone,
      quantity: item.quantity,
      unit: item.unit,
      defaultShelfLifeDays: 7,
      openedShelfLifeDays: item.openedShelfLifeDays,
      addedDate: getTodayString(),
    }
    setShoppingItems((prev) => [newShopping, ...prev])
    showToast(`Added ${item.name} to Restock List`)
  }

  const handleAddItem = (
    draft: Omit<PantryItem, 'id' | 'addedDate'>,
  ) => {
    const newItem: PantryItem = {
      ...draft,
      id: generateId('item'),
      addedDate: getTodayString(),
    }
    setPantryItems((prev) => [...prev, newItem])
    setActiveTab('use-soon')
    showToast(`Saved ${newItem.name}`)
  }

  const handleUpdatePantryItem = (updated: PantryItem) => {
    setPantryItems((prev) =>
      prev.map((item) => (item.id === updated.id ? updated : item)),
    )
    showToast(`Updated ${updated.name}`)
  }

  const handleDeletePantryItem = (item: PantryItem) => {
    setPantryItems((prev) => prev.filter((p) => p.id !== item.id))
    showToast(`Deleted ${item.name}`, 4000, item)
  }

  const handleAddShoppingItem = (
    name: string,
    quantity?: number,
    unit?: QuantityUnit,
  ) => {
    const lower = name.toLowerCase()
    const matchedPreset = GROCERY_PRESETS.find(
      (p) => p.name.toLowerCase() === lower || lower.includes(p.name.toLowerCase()),
    )
    const matchedIcon = matchedPreset ? null : findItemIcon(name)

    const newItem: ShoppingItem = {
      id: generateId('shop'),
      name,
      emoji: matchedPreset?.emoji ?? matchedIcon?.emoji ?? '🛒',
      category: matchedPreset?.category ?? matchedIcon?.category ?? 'Groceries',
      storageZone:
        matchedPreset?.storageZone ?? matchedIcon?.defaultZone ?? 'Pantry',
      quantity,
      unit,
      defaultShelfLifeDays: matchedPreset?.unopenedDays ?? 7,
      openedShelfLifeDays: matchedPreset?.openedShelfLifeDays,
      addedDate: getTodayString(),
    }
    setShoppingItems((prev) => [newItem, ...prev])
  }

  const handleUpdateShoppingItem = (updated: ShoppingItem) => {
    setShoppingItems((prev) =>
      prev.map((item) => (item.id === updated.id ? updated : item)),
    )
    showToast(`Updated ${updated.name}`)
  }

  const handleDeleteShoppingItem = (id: string) => {
    setShoppingItems((prev) => prev.filter((item) => item.id !== id))
  }

  const handleMoveToPantry = (item: ShoppingItem) => {
    const today = getTodayString()
    const newPantryItem: PantryItem = {
      id: generateId('item'),
      name: item.name,
      emoji: item.emoji,
      category: item.category,
      storageZone: item.storageZone,
      quantity: item.quantity,
      unit: item.unit,
      expiryDate: addDaysToDateString(today, item.defaultShelfLifeDays || 7),
      openedShelfLifeDays: item.openedShelfLifeDays,
      addedDate: today,
    }

    setPantryItems((prev) => [...prev, newPantryItem])
    setShoppingItems((prev) => prev.filter((s) => s.id !== item.id))
    showToast(`Moved ${item.name} to ${item.storageZone}`)
  }

  const handleAddShortageItem = (
    name: string,
    status: StockStatus,
    note?: string,
    quantity?: number,
    unit?: QuantityUnit,
  ) => {
    const lower = name.toLowerCase()
    const matchedPreset = GROCERY_PRESETS.find(
      (p) => p.name.toLowerCase() === lower || lower.includes(p.name.toLowerCase()),
    )
    const matchedIcon = matchedPreset ? null : findItemIcon(name)

    const newItem: ShortageItem = {
      id: generateId('short'),
      name,
      emoji: matchedPreset?.emoji ?? matchedIcon?.emoji ?? '📦',
      category: matchedPreset?.category ?? matchedIcon?.category ?? 'Groceries',
      storageZone:
        matchedPreset?.storageZone ?? matchedIcon?.defaultZone ?? 'Pantry',
      quantity,
      unit,
      status,
      note,
      addedDate: getTodayString(),
    }
    setShortageItems((prev) => [newItem, ...prev])
    showToast(`Added ${name} (${status})`)
  }

  const handleUpdateShortageItem = (updated: ShortageItem) => {
    setShortageItems((prev) =>
      prev.map((item) => (item.id === updated.id ? updated : item)),
    )
    showToast(`Updated ${updated.name}`)
  }

  const handleOrderNow = (item: ShortageItem) => {
    const matchedPreset = GROCERY_PRESETS.find(
      (p) => p.name.toLowerCase() === item.name.toLowerCase(),
    )
    const newShopping: ShoppingItem = {
      id: generateId('shop'),
      name: item.name,
      emoji: item.emoji,
      category: item.category,
      storageZone: item.storageZone,
      quantity: item.quantity,
      unit: item.unit,
      defaultShelfLifeDays: matchedPreset?.unopenedDays ?? 7,
      openedShelfLifeDays: matchedPreset?.openedShelfLifeDays,
      addedDate: getTodayString(),
    }
    setShoppingItems((prev) => [newShopping, ...prev])
    setShortageItems((prev) => prev.filter((s) => s.id !== item.id))
    showToast(`Moved ${item.name} to Grocery List`)
  }

  const handleDeleteShortageItem = (id: string) => {
    setShortageItems((prev) => prev.filter((item) => item.id !== id))
  }

  const handleResetDemoData = () => {
    setPantryItems(createSeedPantryItems())
    setShoppingItems(createSeedShoppingItems())
    setShortageItems(createSeedShortageItems())
    showToast('Demo data restored')
  }

  const useSoonBadgeCount = pantryItems.filter(
    (item) => diffDaysFromToday(item.expiryDate) <= 3,
  ).length

  return (
    <div className="min-h-dvh bg-[#FAF9F6] text-[#1F2933] transition-colors dark:bg-[#111615] dark:text-[#F1F5F3]">
      <main className="mx-auto max-w-md px-4 pt-safe pb-28">
        <div className="pt-2">
          {activeTab === 'use-soon' && (
            <UseSoonTab
              items={pantryItems}
              onMarkOpened={handleMarkOpened}
              onMarkUsed={handleMarkUsed}
              onUpdateItem={handleUpdatePantryItem}
              onDeleteItem={handleDeletePantryItem}
              onResetDemoData={handleResetDemoData}
              onGoToQuickAdd={() => setActiveTab('quick-add')}
              darkMode={darkMode}
              onToggleDarkMode={() => setDarkMode((d) => !d)}
              largeFont={largeFont}
              onToggleLargeFont={() => setLargeFont((f) => !f)}
            />
          )}

          {activeTab === 'quick-add' && (
            <QuickAddTab onAddItem={handleAddItem} />
          )}

          {activeTab === 'shortage' && (
            <ShortageTab
              items={shortageItems}
              onAddShortageItem={handleAddShortageItem}
              onUpdateShortageItem={handleUpdateShortageItem}
              onOrderNow={handleOrderNow}
              onDeleteShortageItem={handleDeleteShortageItem}
            />
          )}

          {activeTab === 'shop-search' && (
            <ShopSearchTab
              pantryItems={pantryItems}
              shoppingItems={shoppingItems}
              onAddShoppingItem={handleAddShoppingItem}
              onUpdateShoppingItem={handleUpdateShoppingItem}
              onDeleteShoppingItem={handleDeleteShoppingItem}
              onMoveToPantry={handleMoveToPantry}
            />
          )}
        </div>
      </main>

      {/* Floating Toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 left-0 right-0 z-40 mx-auto max-w-md px-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-[#1F2933] px-4 py-3 text-sm text-white shadow-lg dark:border dark:border-[#2E3A34] dark:bg-[#222D28]">
            <span className="font-medium">{toast.message}</span>
            {toast.usedItem && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleSendUsedToShopping(toast.usedItem!)}
                  className="inline-flex items-center gap-1 rounded-full bg-white/15 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-white/25"
                >
                  <ShoppingBag className="h-3.5 w-3.5" />
                  Add to Shopping List
                </button>
                <button
                  type="button"
                  onClick={() => handleUndoUsed(toast.usedItem!)}
                  className="inline-flex items-center gap-1 rounded-full bg-[#4A7C59] px-3 py-1.5 text-xs font-semibold text-white transition-opacity hover:opacity-90"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Undo
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      <BottomNav
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        useSoonBadgeCount={useSoonBadgeCount}
        shortageCount={shortageItems.length}
        shoppingCount={shoppingItems.length}
      />
    </div>
  )
}

export default App
