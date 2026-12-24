export type StorageZone = 'Fridge' | 'Freezer' | 'Pantry'

export type TabId = 'use-soon' | 'quick-add' | 'daily-food' | 'shortage' | 'shop-search'

export type MealCategory = 'Breakfast' | 'Lunch' | 'Evening Snack' | 'Dinner'

export interface KeralaDish {
  id: string
  name: string
  emoji: string
  category: MealCategory
  note?: string
  isCustom?: boolean
}

export interface DailyFoodState {
  dishes: KeralaDish[]
  /** Selected dish IDs per meal category for today's menu */
  todaySelections: Record<MealCategory, string[]>
  /** YYYY-MM-DD of the active menu date */
  menuDate: string
}

export interface CloudSyncConfig {
  url: string
  anonKey: string
  kitchenId: string
  enabled: boolean
}

export interface CloudSyncPayload {
  pantryItems: PantryItem[]
  shoppingItems: ShoppingItem[]
  shortageItems: ShortageItem[]
  dailyFood: DailyFoodState
  updatedAt: string
}

export type StockStatus = 'Low Stock' | 'Out of Stock'

export type QuantityUnit =
  | 'pcs'
  | 'kg'
  | 'g'
  | 'L'
  | 'ml'
  | 'pack'
  | 'box'
  | 'bottle'
  | 'can'
  | 'jar'
  | 'bag'
  | 'dozen'

export const QUANTITY_UNITS: Array<{ value: QuantityUnit; label: string }> = [
  { value: 'pcs', label: 'pcs (count)' },
  { value: 'pack', label: 'pack' },
  { value: 'box', label: 'box' },
  { value: 'kg', label: 'kg' },
  { value: 'g', label: 'g' },
  { value: 'L', label: 'L' },
  { value: 'ml', label: 'ml' },
  { value: 'bottle', label: 'bottle' },
  { value: 'can', label: 'can' },
  { value: 'jar', label: 'jar' },
  { value: 'bag', label: 'bag' },
  { value: 'dozen', label: 'dozen' },
]

export function formatQuantity(quantity?: number, unit?: QuantityUnit): string | null {
  if (quantity === undefined || quantity === null || Number.isNaN(quantity) || quantity <= 0) {
    return null
  }
  const displayQty = Number.isInteger(quantity) ? String(quantity) : String(Number(quantity.toFixed(2)))
  if (!unit) return displayQty
  if (unit === 'pcs') return `${displayQty} ${quantity === 1 ? 'pc' : 'pcs'}`
  if (unit === 'pack' || unit === 'box' || unit === 'bottle' || unit === 'can' || unit === 'jar' || unit === 'bag') {
    return `${displayQty} ${unit}${quantity === 1 ? '' : 's'}`
  }
  return `${displayQty} ${unit}`
}

export interface PantryItem {
  id: string
  name: string
  category: string
  emoji: string
  /** Optional count / weight / pack quantity */
  quantity?: number
  /** Optional unit for quantity (kg, g, pack, box, pcs, etc.) */
  unit?: QuantityUnit
  /** Optional compact base64 thumbnail for item photo */
  photoUrl?: string
  /** Optional additional info (e.g., "Top shelf, half pack") */
  notes?: string
  storageZone: StorageZone
  /** Local calendar date in YYYY-MM-DD */
  expiryDate: string
  /** Local calendar date in YYYY-MM-DD when marked opened */
  openedDate?: string
  /** Days the item stays good once opened */
  openedShelfLifeDays?: number
  /** Local calendar date in YYYY-MM-DD */
  addedDate: string
}

export interface ShortageItem {
  id: string
  name: string
  emoji: string
  category: string
  storageZone: StorageZone
  quantity?: number
  unit?: QuantityUnit
  status: StockStatus
  note?: string
  addedDate: string
}

export interface ShoppingItem {
  id: string
  name: string
  emoji: string
  category: string
  storageZone: StorageZone
  quantity?: number
  unit?: QuantityUnit
  defaultShelfLifeDays: number
  openedShelfLifeDays?: number
  addedDate: string
}

export interface GroceryPreset {
  id: string
  name: string
  emoji: string
  category: string
  storageZone: StorageZone
  unopenedDays: number
  openedShelfLifeDays?: number
  defaultQuantity?: number
  defaultUnit?: QuantityUnit
}
