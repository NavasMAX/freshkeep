export type StorageZone = 'Fridge' | 'Freezer' | 'Pantry'

export type TabId = 'use-soon' | 'quick-add' | 'shortage' | 'shop-search'

export type StockStatus = 'Low Stock' | 'Out of Stock'

export interface PantryItem {
  id: string
  name: string
  category: string
  emoji: string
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
}
