import type { StorageZone } from '../types'

export interface GroceryIconEntry {
  keywords: string[]
  emoji: string
  category: string
  defaultZone?: StorageZone
}

/**
 * Comprehensive local database of grocery, Indian market, packet food,
 * rice/grain, vegetable, fruit, bakery, and beverage icons.
 * Specific multi-word phrases are listed before shorter single words.
 */
export const GROCERY_ICONS_DB: GroceryIconEntry[] = [
  // Multi-word specifics first
  { keywords: ['ice cream', 'kulfi', 'gelato', 'sorbet'], emoji: '🍨', category: 'Frozen', defaultZone: 'Freezer' },
  { keywords: ['mango juice', 'apple juice', 'orange juice', 'fruit juice', 'frooti', 'maaza', 'real juice', 'smoothie'], emoji: '🧃', category: 'Beverages', defaultZone: 'Fridge' },
  { keywords: ['green apple'], emoji: '🍏', category: 'Produce', defaultZone: 'Fridge' },
  { keywords: ['sweet potato', 'shakarkandi', 'yam'], emoji: '🍠', category: 'Produce', defaultZone: 'Pantry' },
  { keywords: ['bell pepper', 'capsicum', 'shimla mirch'], emoji: '🫑', category: 'Produce', defaultZone: 'Fridge' },
  { keywords: ['green chili', 'green chilli', 'hari mirch', 'red chilli', 'red chili', 'jalapeno', 'mirchi'], emoji: '🌶️', category: 'Produce', defaultZone: 'Fridge' },
  { keywords: ['curry leaves', 'kadi patta', 'coriander', 'dhaniya', 'cilantro', 'pudina', 'mint', 'parsley', 'basil', 'methi', 'fenugreek', 'rosemary', 'thyme'], emoji: '🌿', category: 'Herbs', defaultZone: 'Fridge' },
  { keywords: ['olive oil', 'coconut oil', 'mustard oil', 'sunflower oil', 'groundnut oil', 'sesame oil', 'soy sauce', 'tomato sauce', 'chilli sauce', 'pickle', 'achaar', 'chutney', 'jam', 'ketchup', 'mayo', 'mayonnaise', 'vinegar'], emoji: '🫙', category: 'Condiments', defaultZone: 'Pantry' },
  { keywords: ['oat milk', 'almond milk', 'soy milk', 'coconut milk', 'buttermilk', 'chaas', 'lassi'], emoji: '🥛', category: 'Dairy', defaultZone: 'Fridge' },

  // Cakes, Bakery & Packet Snacks / Sweets
  { keywords: ['birthday cake', 'chocolate cake', 'plum cake', 'sponge cake', 'cake'], emoji: '🎂', category: 'Bakery', defaultZone: 'Fridge' },
  { keywords: ['cupcake', 'muffin'], emoji: '🧁', category: 'Bakery', defaultZone: 'Pantry' },
  { keywords: ['pastry', 'cheesecake', 'slice'], emoji: '🍰', category: 'Bakery', defaultZone: 'Fridge' },
  { keywords: ['pie', 'tart'], emoji: '🥧', category: 'Bakery', defaultZone: 'Pantry' },
  { keywords: ['donut', 'doughnut'], emoji: '🍩', category: 'Bakery', defaultZone: 'Pantry' },
  { keywords: ['cookie', 'cookies', 'biscuit', 'biscuits', 'parle', 'marie', 'oreo', 'good day', 'bourbon', 'hide & seek', 'rusk', 'toast'], emoji: '🍪', category: 'Packet Foods', defaultZone: 'Pantry' },
  { keywords: ['chocolate', 'dairy milk', 'kitkat', 'snickers', 'cocoa', 'brownie'], emoji: '🍫', category: 'Snacks', defaultZone: 'Pantry' },
  { keywords: ['candy', 'toffee', 'lollipop', 'mint candy'], emoji: '🍬', category: 'Snacks', defaultZone: 'Pantry' },
  { keywords: ['honey', 'jaggery', 'gur', 'syrup'], emoji: '🍯', category: 'Pantry Staples', defaultZone: 'Pantry' },
  { keywords: ['chips', 'lays', 'kurkure', 'namkeen', 'bhujia', 'sev', 'mixture', 'chivda', 'khakhra', 'papad', 'pretzel', 'crackers'], emoji: '🥨', category: 'Packet Foods', defaultZone: 'Pantry' },
  { keywords: ['popcorn', 'makhana'], emoji: '🍿', category: 'Packet Foods', defaultZone: 'Pantry' },
  { keywords: ['bread', 'sourdough', 'loaf', 'pav', 'bun', 'buns', 'kulcha'], emoji: '🍞', category: 'Bakery', defaultZone: 'Pantry' },
  { keywords: ['croissant', 'puff', 'khari'], emoji: '🥐', category: 'Bakery', defaultZone: 'Pantry' },
  { keywords: ['bagel', 'vada'], emoji: '🥯', category: 'Bakery', defaultZone: 'Pantry' },
  { keywords: ['roti', 'chapati', 'paratha', 'naan', 'tortilla', 'wrap', 'pita', 'flatbread', 'thepla', 'bhakri', 'dosa', 'uttapam'], emoji: '🫓', category: 'Bakery', defaultZone: 'Fridge' },

  // Rice, Grains, Flours, Dal & Noodles (Indian Market)
  { keywords: ['basmati', 'sona masoori', 'idli rice', 'jeera rice', 'biryani rice', 'brown rice', 'jasmine rice', 'matta rice', 'ponni rice', 'poha', 'murmura', 'puffed rice', 'rice', 'chawal'], emoji: '🍚', category: 'Rice & Grains', defaultZone: 'Pantry' },
  { keywords: ['atta', 'wheat', 'maida', 'besan', 'rava', 'sooji', 'semolina', 'oats', 'quinoa', 'ragi', 'jowar', 'bajra', 'millet', 'dalia', 'cornflour', 'flour', 'cereal', 'muesli'], emoji: '🌾', category: 'Rice & Grains', defaultZone: 'Pantry' },
  { keywords: ['maggi', 'yippee', 'noodles', 'ramen', 'hakka', 'vermicelli', 'seviyan'], emoji: '🍜', category: 'Packet Foods', defaultZone: 'Pantry' },
  { keywords: ['pasta', 'spaghetti', 'macaroni', 'penne', 'fusilli'], emoji: '🍝', category: 'Packet Foods', defaultZone: 'Pantry' },
  { keywords: ['dal', 'toor', 'moong', 'masoor', 'chana', 'urad', 'rajma', 'chole', 'chickpea', 'chickpeas', 'lentil', 'lentils', 'lobia', 'kabuli', 'sprouts'], emoji: '🫘', category: 'Pulses & Dal', defaultZone: 'Pantry' },

  // Spices, Masalas & Canned/Jarred
  { keywords: ['masala', 'turmeric', 'haldi', 'jeera', 'cumin', 'mustard', 'rai', 'coriander powder', 'dhania powder', 'hing', 'asafoetida', 'cardamom', 'elaichi', 'clove', 'cinnamon', 'dalchini', 'pepper', 'salt', 'namak', 'sugar', 'cheeni', 'oregano', 'chilli flakes', 'spice'], emoji: '🧂', category: 'Spices', defaultZone: 'Pantry' },
  { keywords: ['soup', 'broth', 'stock', 'canned', 'baked beans', 'tomato puree', 'paste', 'condensed milk'], emoji: '🥫', category: 'Packet Foods', defaultZone: 'Pantry' },

  // Dairy & Eggs
  { keywords: ['milk', 'doodh', 'creamer'], emoji: '🥛', category: 'Dairy', defaultZone: 'Fridge' },
  { keywords: ['egg', 'eggs', 'anda'], emoji: '🥚', category: 'Dairy & Eggs', defaultZone: 'Fridge' },
  { keywords: ['cheese', 'cheddar', 'mozzarella', 'parmesan', 'feta', 'amul cheese'], emoji: '🧀', category: 'Dairy', defaultZone: 'Fridge' },
  { keywords: ['butter', 'ghee', 'margarine', 'paneer', 'tofu', 'khoya', 'mawa'], emoji: '🧈', category: 'Dairy', defaultZone: 'Fridge' },
  { keywords: ['yogurt', 'yoghurt', 'curd', 'dahi', 'kefir', 'shrikhand'], emoji: '🥣', category: 'Dairy', defaultZone: 'Fridge' },

  // Vegetables (including Indian Market)
  { keywords: ['spinach', 'palak', 'kale', 'lettuce', 'greens', 'arugula', 'cabbage', 'patta gobhi', 'saag', 'amaranth'], emoji: '🥬', category: 'Vegetables', defaultZone: 'Fridge' },
  { keywords: ['broccoli', 'cauliflower', 'gobhi', 'gobi'], emoji: '🥦', category: 'Vegetables', defaultZone: 'Fridge' },
  { keywords: ['tomato', 'tomatoes', 'tamatar'], emoji: '🍅', category: 'Vegetables', defaultZone: 'Pantry' },
  { keywords: ['carrot', 'carrots', 'gajar'], emoji: '🥕', category: 'Vegetables', defaultZone: 'Fridge' },
  { keywords: ['onion', 'onions', 'pyaz', 'shallot'], emoji: '🧅', category: 'Vegetables', defaultZone: 'Pantry' },
  { keywords: ['garlic', 'lahsun'], emoji: '🧄', category: 'Vegetables', defaultZone: 'Pantry' },
  { keywords: ['potato', 'potatoes', 'aloo'], emoji: '🥔', category: 'Vegetables', defaultZone: 'Pantry' },
  { keywords: ['cucumber', 'kheera', 'kakdi', 'zucchini', 'lauki', 'bottle gourd', 'karela', 'bitter gourd', 'tinda', 'ridge gourd', 'turai', 'bhindi', 'okra', 'ladyfinger'], emoji: '🥒', category: 'Vegetables', defaultZone: 'Fridge' },
  { keywords: ['corn', 'bhutta', 'sweet corn'], emoji: '🌽', category: 'Vegetables', defaultZone: 'Fridge' },
  { keywords: ['mushroom', 'mushrooms'], emoji: '🍄', category: 'Vegetables', defaultZone: 'Fridge' },
  { keywords: ['eggplant', 'brinjal', 'aubergine', 'baingan'], emoji: '🍆', category: 'Vegetables', defaultZone: 'Fridge' },
  { keywords: ['pea', 'peas', 'matar', 'edamame', 'beans', 'french beans', 'gavar', 'drumstick', 'moringa'], emoji: '🫛', category: 'Vegetables', defaultZone: 'Fridge' },
  { keywords: ['ginger', 'adrak'], emoji: '🫚', category: 'Vegetables', defaultZone: 'Pantry' },
  { keywords: ['pumpkin', 'kaddu', 'squash'], emoji: '🎃', category: 'Vegetables', defaultZone: 'Pantry' },

  // Fruits
  { keywords: ['apple', 'apples', 'seb', 'pomegranate', 'anar'], emoji: '🍎', category: 'Fruits', defaultZone: 'Fridge' },
  { keywords: ['banana', 'bananas', 'kela'], emoji: '🍌', category: 'Fruits', defaultZone: 'Pantry' },
  { keywords: ['orange', 'santra', 'mosambi', 'mandarin', 'tangerine', 'citrus'], emoji: '🍊', category: 'Fruits', defaultZone: 'Pantry' },
  { keywords: ['lemon', 'lime', 'nimbu'], emoji: '🍋', category: 'Fruits', defaultZone: 'Fridge' },
  { keywords: ['strawberry', 'strawberries', 'berry', 'berries', 'raspberry'], emoji: '🍓', category: 'Fruits', defaultZone: 'Fridge' },
  { keywords: ['blueberry', 'blueberries', 'jamun'], emoji: '🫐', category: 'Fruits', defaultZone: 'Fridge' },
  { keywords: ['cherry', 'cherries', 'lychee', 'litchi'], emoji: '🍒', category: 'Fruits', defaultZone: 'Fridge' },
  { keywords: ['grape', 'grapes', 'angoor'], emoji: '🍇', category: 'Fruits', defaultZone: 'Fridge' },
  { keywords: ['watermelon', 'tarbooz'], emoji: '🍉', category: 'Fruits', defaultZone: 'Fridge' },
  { keywords: ['melon', 'muskmelon', 'kharbooja', 'papaya', 'papeeta'], emoji: '🍈', category: 'Fruits', defaultZone: 'Fridge' },
  { keywords: ['mango', 'mangoes', 'aam'], emoji: '🥭', category: 'Fruits', defaultZone: 'Pantry' },
  { keywords: ['pineapple', 'ananas'], emoji: '🍍', category: 'Fruits', defaultZone: 'Pantry' },
  { keywords: ['peach', 'nectarine', 'plum', 'apricot'], emoji: '🍑', category: 'Fruits', defaultZone: 'Pantry' },
  { keywords: ['pear', 'nashpati', 'guava', 'amrood'], emoji: '🍐', category: 'Fruits', defaultZone: 'Pantry' },
  { keywords: ['avocado', 'avocados'], emoji: '🥑', category: 'Fruits', defaultZone: 'Pantry' },
  { keywords: ['coconut', 'nariyal'], emoji: '🥥', category: 'Fruits', defaultZone: 'Pantry' },
  { keywords: ['kiwi', 'chikoo', 'sapota'], emoji: '🥝', category: 'Fruits', defaultZone: 'Fridge' },

  // Meat, Poultry & Seafood
  { keywords: ['chicken', 'turkey', 'poultry', 'wings', 'drumstick'], emoji: '🍗', category: 'Meat', defaultZone: 'Fridge' },
  { keywords: ['beef', 'steak', 'pork', 'lamb', 'mutton', 'mince', 'keema', 'bacon', 'ham'], emoji: '🥩', category: 'Meat', defaultZone: 'Fridge' },
  { keywords: ['fish', 'salmon', 'tuna', 'cod', 'rohu', 'katla', 'pomfret', 'surmai', 'hilsa'], emoji: '🐟', category: 'Seafood', defaultZone: 'Fridge' },
  { keywords: ['shrimp', 'prawn', 'prawns', 'jhinga'], emoji: '🍤', category: 'Seafood', defaultZone: 'Freezer' },

  // Beverages, Nuts & Frozen
  { keywords: ['coffee', 'espresso', 'latte', 'nescafe', 'bru'], emoji: '☕', category: 'Beverages', defaultZone: 'Pantry' },
  { keywords: ['tea', 'chai', 'matcha', 'green tea'], emoji: '🍵', category: 'Beverages', defaultZone: 'Pantry' },
  { keywords: ['juice', 'drink', 'cold drink', 'soda', 'cola', 'coke', 'pepsi'], emoji: '🥤', category: 'Beverages', defaultZone: 'Fridge' },
  { keywords: ['nut', 'nuts', 'almond', 'almonds', 'badam', 'peanut', 'peanuts', 'moongfali', 'cashew', 'kaju', 'walnut', 'akhrot', 'pistachio', 'pista', 'raisin', 'kishmish', 'dates', 'khajoor'], emoji: '🥜', category: 'Dry Fruits & Nuts', defaultZone: 'Pantry' },
  { keywords: ['pizza'], emoji: '🍕', category: 'Frozen', defaultZone: 'Freezer' },
  { keywords: ['dumpling', 'gyoza', 'momo', 'momos', 'samosa', 'nuggets'], emoji: '🥟', category: 'Frozen', defaultZone: 'Freezer' },
]

export const FOOD_ICON_CHOICES: string[] = [
  '🥬', '🍅', '🧅', '🥔', '🥕', '🥦', '🥒', '🌶️',
  '🍎', '🍌', '🥭', '🍇', '🍉', '🍊', '🍋', '🍓',
  '🍚', '🌾', '🫘', '🍞', '🫓', '🎂', '🧁', '🍪',
  '🥛', '🥚', '🧀', '🧈', '🥣', '🍗', '🐟', '🍤',
  '🍜', '🥨', '🫙', '🧂', '🥜', '☕', '🍵', '🧃',
]
