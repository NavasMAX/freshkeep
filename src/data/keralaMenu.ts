import type { DailyFoodState, KeralaDish, MealCategory } from '../types'
import { getTodayString } from '../utils/dateUtils'

export const MEAL_CATEGORIES: MealCategory[] = [
  'Breakfast',
  'Lunch',
  'Evening Snack',
  'Dinner',
]

export const MEAL_CATEGORY_META: Record<
  MealCategory,
  { emoji: string; timeHint: string }
> = {
  Breakfast: { emoji: '🌅', timeHint: 'Morning' },
  Lunch: { emoji: '🍛', timeHint: 'Afternoon' },
  'Evening Snack': { emoji: '☕', timeHint: 'Tea time' },
  Dinner: { emoji: '🌙', timeHint: 'Night' },
}

export const DEFAULT_KERALA_DISHES: KeralaDish[] = [
  // Breakfast
  { id: 'bf-puttu', name: 'Puttu & Kadala Curry', emoji: '🍚', category: 'Breakfast', note: 'Rice cake with black chickpea curry' },
  { id: 'bf-appam', name: 'Appam & Vegetable Stew', emoji: '🥞', category: 'Breakfast', note: 'Lacy hoppers with coconut stew' },
  { id: 'bf-idiyappam', name: 'Idiyappam & Egg Curry', emoji: '🍜', category: 'Breakfast', note: 'String hoppers with roast' },
  { id: 'bf-dosa', name: 'Dosa & Chammanthi', emoji: '🫓', category: 'Breakfast', note: 'Crispy crepe with coconut chutney' },
  { id: 'bf-idli', name: 'Idli & Sambar', emoji: '⚪', category: 'Breakfast', note: 'Steamed rice cakes with lentil stew' },
  { id: 'bf-upma', name: 'Rava Upma & Banana', emoji: '🍌', category: 'Breakfast', note: 'Light semolina breakfast' },
  { id: 'bf-poha', name: 'Aval Vilayichathu / Poha', emoji: '🥣', category: 'Breakfast', note: 'Flattened rice with coconut' },
  { id: 'bf-pathiri', name: 'Pathiri & Chicken Curry', emoji: '🫓', category: 'Breakfast', note: 'Soft Malabar rice flatbread' },

  // Lunch
  { id: 'ln-meals', name: 'Kerala Rice & Fish Curry', emoji: '🐟', category: 'Lunch', note: 'Matta rice with spicy fish curry' },
  { id: 'ln-sambar', name: 'Rice, Sambar & Thoran', emoji: '🍛', category: 'Lunch', note: 'Classic veg sadya combo' },
  { id: 'ln-biriyani', name: 'Malabar Chicken Biriyani', emoji: '🍗', category: 'Lunch', note: 'Fragrant rice with raita' },
  { id: 'ln-kanji', name: 'Kanji & Payar', emoji: '🥣', category: 'Lunch', note: 'Rice gruel with green gram & pickle' },
  { id: 'ln-morucurry', name: 'Morucurry & Fish Fry', emoji: '🐠', category: 'Lunch', note: 'Spiced buttermilk curry' },
  { id: 'ln-avial', name: 'Avial & Rice', emoji: '🥘', category: 'Lunch', note: 'Mixed veg in coconut-curd sauce' },
  { id: 'ln-theeyal', name: 'Theeyal & Mezhukkupuratti', emoji: '🍲', category: 'Lunch', note: 'Roasted coconut curry & stir-fry' },
  { id: 'ln-beef', name: 'Nadan Beef Roast & Rice', emoji: '🍖', category: 'Lunch', note: 'Slow-cooked Kerala pepper roast' },

  // Evening Snack
  { id: 'sn-pazhampori', name: 'Pazham Pori', emoji: '🍌', category: 'Evening Snack', note: 'Crispy banana fritters' },
  { id: 'sn-parippuvada', name: 'Parippu Vada', emoji: '🧆', category: 'Evening Snack', note: 'Crunchy lentil fritters' },
  { id: 'sn-uzhunnu', name: 'Uzhunnu Vada', emoji: '🍩', category: 'Evening Snack', note: 'Savory urad dal donut' },
  { id: 'sn-unnakkaya', name: 'Unnakkaya', emoji: '🥟', category: 'Evening Snack', note: 'Sweet stuffed plantain snack' },
  { id: 'sn-elaiada', name: 'Ela Ada', emoji: '🍃', category: 'Evening Snack', note: 'Steamed rice parcel with jaggery' },
  { id: 'sn-cutlet', name: 'Beef / Veg Cutlet', emoji: '🥔', category: 'Evening Snack', note: 'Spiced crispy tea-time patty' },
  { id: 'sn-samosa', name: 'Onion Samosa & Chai', emoji: '☕', category: 'Evening Snack', note: 'Evening tea combo' },
  { id: 'sn-kozhu', name: 'Kozhukkatta', emoji: '⚪', category: 'Evening Snack', note: 'Steamed coconut-jaggery dumpling' },

  // Dinner
  { id: 'dn-porotta', name: 'Kerala Porotta & Curry', emoji: '🫓', category: 'Dinner', note: 'Flaky flatbread with chicken/veg' },
  { id: 'dn-chapati', name: 'Chapati & Chicken Roast', emoji: '🥘', category: 'Dinner', note: 'Whole wheat flatbread & roast' },
  { id: 'dn-appam', name: 'Appam & Mutton / Egg Stew', emoji: '🥞', category: 'Dinner', note: 'Soft hoppers for dinner' },
  { id: 'dn-gheerice', name: 'Ghee Rice & Chicken Curry', emoji: '🍚', category: 'Dinner', note: 'Neychoru with spicy curry' },
  { id: 'dn-dosa', name: 'Dosa & Chutney', emoji: '🫓', category: 'Dinner', note: 'Light evening dosa' },
  { id: 'dn-tapioca', name: 'Kappa & Fish Curry', emoji: '🥔', category: 'Dinner', note: 'Boiled tapioca with spicy curry' },
  { id: 'dn-noodles', name: 'Vegetable / Egg Noodles', emoji: '🍜', category: 'Dinner', note: 'Quick weeknight dinner' },
  { id: 'dn-puttu', name: 'Puttu & Green Gram', emoji: '🍚', category: 'Dinner', note: 'Warm steamed rice cake' },
]

export function createSeedDailyFoodState(): DailyFoodState {
  return {
    dishes: DEFAULT_KERALA_DISHES,
    todaySelections: {
      Breakfast: ['bf-puttu'],
      Lunch: ['ln-meals'],
      'Evening Snack': ['sn-pazhampori'],
      Dinner: ['dn-porotta'],
    },
    menuDate: getTodayString(),
  }
}
