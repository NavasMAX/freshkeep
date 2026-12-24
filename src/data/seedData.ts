import type {
  GroceryPreset,
  PantryItem,
  ShoppingItem,
  ShortageItem,
} from '../types'
import { addDaysToDateString, getTodayString } from '../utils/dateUtils'

export const GROCERY_PRESETS: GroceryPreset[] = [
  {
    id: 'preset-milk',
    name: 'Milk',
    emoji: '🥛',
    category: 'Dairy',
    storageZone: 'Fridge',
    unopenedDays: 7,
    openedShelfLifeDays: 3,
  },
  {
    id: 'preset-eggs',
    name: 'Eggs',
    emoji: '🥚',
    category: 'Dairy & Eggs',
    storageZone: 'Fridge',
    unopenedDays: 21,
  },
  {
    id: 'preset-bread',
    name: 'Bread',
    emoji: '🍞',
    category: 'Bakery',
    storageZone: 'Pantry',
    unopenedDays: 5,
    openedShelfLifeDays: 4,
  },
  {
    id: 'preset-spinach',
    name: 'Spinach',
    emoji: '🥬',
    category: 'Produce',
    storageZone: 'Fridge',
    unopenedDays: 5,
    openedShelfLifeDays: 3,
  },
  {
    id: 'preset-tomatoes',
    name: 'Tomatoes',
    emoji: '🍅',
    category: 'Produce',
    storageZone: 'Pantry',
    unopenedDays: 6,
    openedShelfLifeDays: 3,
  },
  {
    id: 'preset-yogurt',
    name: 'Yogurt / Curd',
    emoji: '🥣',
    category: 'Dairy',
    storageZone: 'Fridge',
    unopenedDays: 10,
    openedShelfLifeDays: 5,
  },
  {
    id: 'preset-chicken',
    name: 'Chicken',
    emoji: '🍗',
    category: 'Meat',
    storageZone: 'Fridge',
    unopenedDays: 3,
    openedShelfLifeDays: 2,
  },
  {
    id: 'preset-paneer',
    name: 'Paneer / Tofu',
    emoji: '🧈',
    category: 'Protein',
    storageZone: 'Fridge',
    unopenedDays: 7,
    openedShelfLifeDays: 3,
  },
  {
    id: 'preset-bananas',
    name: 'Bananas',
    emoji: '🍌',
    category: 'Produce',
    storageZone: 'Pantry',
    unopenedDays: 5,
  },
  {
    id: 'preset-onions',
    name: 'Onions',
    emoji: '🧅',
    category: 'Produce',
    storageZone: 'Pantry',
    unopenedDays: 30,
    openedShelfLifeDays: 7,
  },
  {
    id: 'preset-cheese',
    name: 'Cheese',
    emoji: '🧀',
    category: 'Dairy',
    storageZone: 'Fridge',
    unopenedDays: 21,
    openedShelfLifeDays: 10,
  },
  {
    id: 'preset-coriander',
    name: 'Coriander',
    emoji: '🌿',
    category: 'Herbs',
    storageZone: 'Fridge',
    unopenedDays: 5,
    openedShelfLifeDays: 4,
  },
]

/**
 * Generates 7 realistic sample kitchen items across Fridge, Freezer, and Pantry:
 * - 1 overdue
 * - 2 expiring within 3 days
 * - 4 fresh
 */
export function createSeedPantryItems(): PantryItem[] {
  const today = getTodayString()

  return [
    {
      id: 'seed-1',
      name: 'Baby Spinach',
      category: 'Produce',
      emoji: '🥬',
      quantity: 250,
      unit: 'g',
      storageZone: 'Fridge',
      expiryDate: addDaysToDateString(today, -2),
      addedDate: addDaysToDateString(today, -7),
      openedShelfLifeDays: 3,
    },
    {
      id: 'seed-2',
      name: 'Whole Milk',
      category: 'Dairy',
      emoji: '🥛',
      quantity: 1,
      unit: 'L',
      storageZone: 'Fridge',
      expiryDate: addDaysToDateString(today, 1),
      addedDate: addDaysToDateString(today, -5),
      openedShelfLifeDays: 3,
    },
    {
      id: 'seed-3',
      name: 'Sourdough Bread',
      category: 'Bakery',
      emoji: '🍞',
      quantity: 1,
      unit: 'pack',
      storageZone: 'Pantry',
      expiryDate: addDaysToDateString(today, 2),
      addedDate: addDaysToDateString(today, -3),
      openedShelfLifeDays: 4,
    },
    {
      id: 'seed-4',
      name: 'Greek Yogurt',
      category: 'Dairy',
      emoji: '🥣',
      quantity: 500,
      unit: 'g',
      storageZone: 'Fridge',
      expiryDate: addDaysToDateString(today, 8),
      addedDate: addDaysToDateString(today, -2),
      openedShelfLifeDays: 5,
    },
    {
      id: 'seed-5',
      name: 'Chicken Breast',
      category: 'Meat',
      emoji: '🍗',
      quantity: 1,
      unit: 'kg',
      storageZone: 'Freezer',
      expiryDate: addDaysToDateString(today, 24),
      addedDate: addDaysToDateString(today, -6),
      openedShelfLifeDays: 2,
    },
    {
      id: 'seed-6',
      name: 'Frozen Edamame',
      category: 'Vegetables',
      emoji: '🫛',
      quantity: 2,
      unit: 'pack',
      storageZone: 'Freezer',
      expiryDate: addDaysToDateString(today, 45),
      addedDate: addDaysToDateString(today, -15),
    },
    {
      id: 'seed-7',
      name: 'Oat Crackers',
      category: 'Pantry Staples',
      emoji: '🌾',
      quantity: 1,
      unit: 'box',
      storageZone: 'Pantry',
      expiryDate: addDaysToDateString(today, 60),
      addedDate: addDaysToDateString(today, -10),
      openedShelfLifeDays: 14,
    },
  ]
}

export function createSeedShoppingItems(): ShoppingItem[] {
  const today = getTodayString()
  return [
    {
      id: 'shop-seed-1',
      name: 'Fresh Tomatoes',
      emoji: '🍅',
      category: 'Produce',
      storageZone: 'Pantry',
      quantity: 1,
      unit: 'kg',
      defaultShelfLifeDays: 6,
      openedShelfLifeDays: 3,
      addedDate: today,
    },
  ]
}

export function createSeedShortageItems(): ShortageItem[] {
  const today = getTodayString()
  return [
    {
      id: 'short-seed-1',
      name: 'Olive Oil',
      emoji: '🫙',
      category: 'Condiments',
      storageZone: 'Pantry',
      quantity: 1,
      unit: 'bottle',
      status: 'Low Stock',
      note: 'Almost empty bottle',
      addedDate: today,
    },
    {
      id: 'short-seed-2',
      name: 'Eggs',
      emoji: '🥚',
      category: 'Dairy & Eggs',
      storageZone: 'Fridge',
      quantity: 1,
      unit: 'dozen',
      status: 'Out of Stock',
      note: 'Need 1 dozen',
      addedDate: today,
    },
  ]
}
