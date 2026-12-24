import {
  FOOD_ICON_CHOICES,
  GROCERY_ICONS_DB,
} from '../data/groceryIconsDb'
import type { StorageZone } from '../types'

export { FOOD_ICON_CHOICES }

export function findItemIcon(name: string): {
  emoji: string
  category: string
  defaultZone?: StorageZone
} | null {
  const normalized = name.trim().toLowerCase()
  if (!normalized) return null

  for (const rule of GROCERY_ICONS_DB) {
    for (const kw of rule.keywords) {
      if (normalized.includes(kw)) {
        return {
          emoji: rule.emoji,
          category: rule.category,
          defaultZone: rule.defaultZone,
        }
      }
    }
  }

  return null
}

/**
 * Creates a lightweight 128x128 JPEG data URL thumbnail for localStorage.
 */
export async function createCompactThumbnail(file: File): Promise<string> {
  const objectUrl = URL.createObjectURL(file)
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image()
      el.onload = () => resolve(el)
      el.onerror = () => reject(new Error('Could not load photo'))
      el.src = objectUrl
    })

    const size = 128
    const canvas = document.createElement('canvas')
    canvas.width = size
    canvas.height = size

    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('Canvas unavailable')

    // Center-crop square
    const minSide = Math.min(img.width, img.height)
    const sx = (img.width - minSide) / 2
    const sy = (img.height - minSide) / 2
    ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size)

    return canvas.toDataURL('image/jpeg', 0.78)
  } finally {
    URL.revokeObjectURL(objectUrl)
  }
}
