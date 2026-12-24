import { useCallback, useEffect, useRef, useState } from 'react'
import { RotateCcw, ShoppingBag } from 'lucide-react'
import { BottomNav } from './components/BottomNav'
import { CloudSyncModal, type SyncStatus } from './components/CloudSyncModal'
import { DailyFoodTab } from './components/DailyFoodTab'
import { QuickAddTab } from './components/QuickAddTab'
import { ShopSearchTab } from './components/ShopSearchTab'
import { ShortageTab } from './components/ShortageTab'
import { UseSoonTab } from './components/UseSoonTab'
import {
  createSeedDailyFoodState,
  MEAL_CATEGORIES,
} from './data/keralaMenu'
import {
  createSeedPantryItems,
  createSeedShoppingItems,
  createSeedShortageItems,
  GROCERY_PRESETS,
} from './data/seedData'
import type {
  CloudSyncConfig,
  CloudSyncPayload,
  DailyFoodState,
  KeralaDish,
  MealCategory,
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
import {
  CLOUD_SYNC_CONFIG_KEY,
  getDefaultCloudSyncConfig,
  isCloudConfigValid,
  pullCloudState,
  pushCloudState,
  subscribeToCloudState,
} from './utils/supabaseSync'

const PANTRY_STORAGE_KEY = 'freshkeep_pantry_v1'
const SHOPPING_STORAGE_KEY = 'freshkeep_shopping_v1'
const SHORTAGE_STORAGE_KEY = 'freshkeep_shortage_v1'
const DAILY_FOOD_STORAGE_KEY = 'freshkeep_daily_food_v1'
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

  const [dailyFood, setDailyFood] = useState<DailyFoodState>(() => {
    const loaded = loadFromStorage(DAILY_FOOD_STORAGE_KEY, createSeedDailyFoodState)
    const today = getTodayString()
    if (loaded.menuDate !== today) {
      return {
        ...loaded,
        menuDate: today,
      }
    }
    return loaded
  })

  const [darkMode, setDarkMode] = useState<boolean>(() =>
    loadFromStorage(THEME_STORAGE_KEY, () => false),
  )

  const [largeFont, setLargeFont] = useState<boolean>(() =>
    loadFromStorage(FONT_SIZE_STORAGE_KEY, () => false),
  )

  // Centralized Supabase Cloud Sync state
  const [cloudConfig, setCloudConfig] = useState<CloudSyncConfig>(() =>
    loadFromStorage(CLOUD_SYNC_CONFIG_KEY, getDefaultCloudSyncConfig),
  )
  const [cloudModalOpen, setCloudModalOpen] = useState(false)
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('off')
  const [syncMessage, setSyncMessage] = useState(
    'Not connected — add Supabase URL & key to sync across devices.',
  )
  const isApplyingRemoteRef = useRef(false)
  const lastPushedAtRef = useRef<string>('')
  const pushTimerRef = useRef<number | null>(null)
  const hasHydratedCloudRef = useRef(false)

  const [toast, setToast] = useState<ToastState | null>(null)
  const toastTimerRef = useRef<number | null>(null)

  // Local cache fallback persistence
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
    try {
      localStorage.setItem(DAILY_FOOD_STORAGE_KEY, JSON.stringify(dailyFood))
    } catch {
      // Ignore storage quota errors gracefully
    }
  }, [dailyFood])

  useEffect(() => {
    try {
      localStorage.setItem(CLOUD_SYNC_CONFIG_KEY, JSON.stringify(cloudConfig))
    } catch {
      // Ignore storage quota errors gracefully
    }
  }, [cloudConfig])

  useEffect(() => {
    const root = document.documentElement
    root.classList.toggle('dark', darkMode)
    const themeMeta = document.querySelector('meta[name="theme-color"]')
    if (themeMeta) {
      themeMeta.setAttribute('content', darkMode ? '#111615' : '#E6F2E9')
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
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current)
      if (pushTimerRef.current) window.clearTimeout(pushTimerRef.current)
    }
  }, [])

  const applyRemotePayload = useCallback((payload: CloudSyncPayload) => {
    if (payload.updatedAt && payload.updatedAt === lastPushedAtRef.current) {
      return
    }
    isApplyingRemoteRef.current = true
    if (Array.isArray(payload.pantryItems)) setPantryItems(payload.pantryItems)
    if (Array.isArray(payload.shoppingItems)) setShoppingItems(payload.shoppingItems)
    if (Array.isArray(payload.shortageItems)) setShortageItems(payload.shortageItems)
    if (payload.dailyFood?.dishes) setDailyFood(payload.dailyFood)
    setSyncStatus('synced')
    setSyncMessage(
      `Synced (${new Date(payload.updatedAt || Date.now()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })})`,
    )
    window.setTimeout(() => {
      isApplyingRemoteRef.current = false
    }, 100)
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

  const handlePullNow = useCallback(
    async (cfg: CloudSyncConfig = cloudConfig) => {
      if (!isCloudConfigValid(cfg)) return
      setSyncStatus('syncing')
      setSyncMessage('Pulling latest data from Supabase...')
      try {
        const remote = await pullCloudState(cfg)
        if (remote) {
          applyRemotePayload(remote)
        } else {
          setSyncStatus('synced')
          setSyncMessage('Connected — no cloud data yet. Next change will upload.')
        }
      } catch (err) {
        setSyncStatus('error')
        setSyncMessage(
          `Sync error: ${err instanceof Error ? err.message : 'Unable to reach Supabase'}`,
        )
      }
    },
    [applyRemotePayload, cloudConfig],
  )

  const handlePushNow = useCallback(
    async (cfg: CloudSyncConfig = cloudConfig) => {
      if (!isCloudConfigValid(cfg)) return
      const nowIso = new Date().toISOString()
      const payload: CloudSyncPayload = {
        pantryItems,
        shoppingItems,
        shortageItems,
        dailyFood,
        updatedAt: nowIso,
      }
      setSyncStatus('syncing')
      setSyncMessage('Saving changes to Supabase...')
      try {
        lastPushedAtRef.current = nowIso
        await pushCloudState(cfg, payload)
        setSyncStatus('synced')
        setSyncMessage(
          `Synced (${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })})`,
        )
      } catch (err) {
        setSyncStatus('error')
        setSyncMessage(
          `Sync error: ${err instanceof Error ? err.message : 'Unable to save to Supabase'}`,
        )
      }
    },
    [cloudConfig, dailyFood, pantryItems, shoppingItems, shortageItems],
  )

  // Initial pull + Realtime subscription whenever Supabase config is active
  useEffect(() => {
    if (!isCloudConfigValid(cloudConfig)) {
      hasHydratedCloudRef.current = false
      setSyncStatus('off')
      setSyncMessage(
        cloudConfig.enabled
          ? 'Enter a valid Supabase Project URL, Anon Key, and Kitchen ID.'
          : 'Not connected — add Supabase URL & key to sync across devices.',
      )
      return
    }

    let cancelled = false
    setSyncStatus('syncing')
    setSyncMessage('Connecting to Supabase...')

    pullCloudState(cloudConfig)
      .then((remote) => {
        if (cancelled) return
        if (remote) {
          applyRemotePayload(remote)
        } else {
          setSyncStatus('synced')
          setSyncMessage('Connected — ready to save to cloud.')
        }
        hasHydratedCloudRef.current = true
      })
      .catch((err) => {
        if (cancelled) return
        setSyncStatus('error')
        setSyncMessage(
          `Sync error: ${err instanceof Error ? err.message : 'Check URL, key & SQL table'}`,
        )
      })

    const unsubscribe = subscribeToCloudState(cloudConfig, (payload) => {
      if (!cancelled) applyRemotePayload(payload)
    })

    return () => {
      cancelled = true
      unsubscribe()
    }
  }, [applyRemotePayload, cloudConfig])

  // Debounced auto-push on any local change
  useEffect(() => {
    if (!isCloudConfigValid(cloudConfig)) return
    if (!hasHydratedCloudRef.current) return
    if (isApplyingRemoteRef.current) return

    if (pushTimerRef.current) window.clearTimeout(pushTimerRef.current)
    pushTimerRef.current = window.setTimeout(() => {
      void handlePushNow(cloudConfig)
    }, 600)
  }, [cloudConfig, dailyFood, handlePushNow, pantryItems, shoppingItems, shortageItems])

  // --- Pantry Handlers ---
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

  const handleAddItem = (draft: Omit<PantryItem, 'id' | 'addedDate'>) => {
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

  // --- Shopping List Handlers ---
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

  // --- Shortage Handlers ---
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

  // --- Daily Food (Kerala Menu) Handlers ---
  const handleToggleDishForToday = (category: MealCategory, dishId: string) => {
    setDailyFood((prev) => {
      const current = prev.todaySelections[category] ?? []
      const exists = current.includes(dishId)
      const nextIds = exists
        ? current.filter((id) => id !== dishId)
        : [...current, dishId]
      return {
        ...prev,
        menuDate: getTodayString(),
        todaySelections: {
          ...prev.todaySelections,
          [category]: nextIds,
        },
      }
    })
  }

  const handleSuggestTodayMenu = () => {
    setDailyFood((prev) => {
      const nextSelections = { ...prev.todaySelections }
      for (const cat of MEAL_CATEGORIES) {
        const pool = prev.dishes.filter((d) => d.category === cat)
        if (pool.length === 0) {
          nextSelections[cat] = []
        } else {
          const pick = pool[Math.floor(Math.random() * pool.length)]
          nextSelections[cat] = [pick.id]
        }
      }
      return {
        ...prev,
        menuDate: getTodayString(),
        todaySelections: nextSelections,
      }
    })
    showToast("Picked today's Kerala menu!")
  }

  const handleAddDish = (draft: Omit<KeralaDish, 'id' | 'isCustom'>) => {
    const newDish: KeralaDish = {
      ...draft,
      id: generateId('dish'),
      isCustom: true,
    }
    setDailyFood((prev) => ({
      ...prev,
      dishes: [newDish, ...prev.dishes],
    }))
    showToast(`Added ${newDish.name}`)
  }

  const handleUpdateDish = (updated: KeralaDish) => {
    setDailyFood((prev) => ({
      ...prev,
      dishes: prev.dishes.map((d) => (d.id === updated.id ? updated : d)),
    }))
    showToast(`Updated ${updated.name}`)
  }

  const handleDeleteDish = (dishId: string) => {
    setDailyFood((prev) => {
      const nextSelections: Record<MealCategory, string[]> = {
        Breakfast: (prev.todaySelections.Breakfast ?? []).filter((id) => id !== dishId),
        Lunch: (prev.todaySelections.Lunch ?? []).filter((id) => id !== dishId),
        'Evening Snack': (prev.todaySelections['Evening Snack'] ?? []).filter(
          (id) => id !== dishId,
        ),
        Dinner: (prev.todaySelections.Dinner ?? []).filter((id) => id !== dishId),
      }
      return {
        ...prev,
        dishes: prev.dishes.filter((d) => d.id !== dishId),
        todaySelections: nextSelections,
      }
    })
    showToast('Removed dish')
  }

  const handleResetDemoData = () => {
    setPantryItems(createSeedPantryItems())
    setShoppingItems(createSeedShoppingItems())
    setShortageItems(createSeedShortageItems())
    setDailyFood(createSeedDailyFoodState())
    showToast('Demo data restored')
  }

  const useSoonBadgeCount = pantryItems.filter(
    (item) => diffDaysFromToday(item.expiryDate) <= 3,
  ).length

  return (
    <div className="min-h-dvh bg-gradient-to-b from-[#E2F1E6] via-[#EAF5ED] to-[#E4F2E8] text-[#1F2933] transition-colors dark:from-[#111615] dark:via-[#111615] dark:to-[#111615] dark:text-[#F1F5F3]">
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
              cloudSyncEnabled={isCloudConfigValid(cloudConfig)}
              onOpenCloudSync={() => setCloudModalOpen(true)}
            />
          )}

          {activeTab === 'quick-add' && (
            <QuickAddTab onAddItem={handleAddItem} />
          )}

          {activeTab === 'daily-food' && (
            <DailyFoodTab
              state={dailyFood}
              onToggleDishForToday={handleToggleDishForToday}
              onSuggestTodayMenu={handleSuggestTodayMenu}
              onAddDish={handleAddDish}
              onUpdateDish={handleUpdateDish}
              onDeleteDish={handleDeleteDish}
            />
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

      {/* Cloud Sync Settings Modal */}
      {cloudModalOpen && (
        <CloudSyncModal
          config={cloudConfig}
          status={syncStatus}
          statusMessage={syncMessage}
          onSaveConfig={(nextConfig) => {
            setCloudConfig(nextConfig)
            showToast(
              nextConfig.enabled
                ? 'Cloud sync settings saved'
                : 'Cloud sync turned off',
            )
          }}
          onPullNow={() => void handlePullNow()}
          onPushNow={() => void handlePushNow()}
          onClose={() => setCloudModalOpen(false)}
        />
      )}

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
