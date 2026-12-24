import { createWorker } from 'tesseract.js'
import { getTodayString, toLocalDateString } from './dateUtils'

export interface DetectedDate {
  date: string // YYYY-MM-DD
  matchedText: string
  hasKeyword: boolean
}

export interface OcrScanResult {
  primaryDate: string | null
  alternatives: string[]
  rawText: string
}

const MONTH_MAP: Record<string, number> = {
  JAN: 1,
  JANUARY: 1,
  FEB: 2,
  FEBRUARY: 2,
  MAR: 3,
  MARCH: 3,
  APR: 4,
  APRIL: 4,
  MAY: 5,
  JUN: 6,
  JUNE: 6,
  JUL: 7,
  JULY: 7,
  AUG: 8,
  AUGUST: 8,
  SEP: 9,
  SEPT: 9,
  SEPTEMBER: 9,
  OCT: 10,
  OCTOBER: 10,
  NOV: 11,
  NOVEMBER: 11,
  DEC: 12,
  DECEMBER: 12,
}

const KEYWORD_PREFIX_RE =
  /(?:EXP(?:IRY)?|BEST\s*BEFORE|BB|USE\s*BY|PKD)\s*[:.-]?\s*/i

function daysInMonth(year: number, month: number): number {
  return new Date(year, month, 0).getDate()
}

function normalizeYear(rawYear: number): number {
  if (rawYear < 100) {
    return 2000 + rawYear
  }
  return rawYear
}

function buildValidDate(year: number, month: number, day: number): string | null {
  if (year < 2020 || year > 2045) return null
  if (month < 1 || month > 12) return null
  const maxDay = daysInMonth(year, month)
  if (day < 1 || day > maxDay) return null
  return toLocalDateString(new Date(year, month - 1, day, 0, 0, 0, 0))
}

/**
 * Extracts expiry dates from OCR raw text.
 * Supports keywords (EXP, EXPIRY, BB, BEST BEFORE, USE BY, PKD),
 * numeric formats (DD/MM/YYYY, DD-MM-YY, YYYY-MM-DD, MM/YYYY),
 * and named months (12 JAN 2027, DEC 26, 24 Jan 2027).
 * Picks the latest future date as primaryDate and returns others as alternatives.
 */
export function extractDatesFromText(rawText: string): {
  primaryDate: string | null
  alternatives: string[]
} {
  const cleaned = rawText.replace(/\r\n/g, '\n')
  const candidates = new Map<string, DetectedDate>()

  const addCandidate = (dateStr: string | null, matchedText: string, index: number) => {
    if (!dateStr) return
    const lookbackStart = Math.max(0, index - 24)
    const contextBefore = cleaned.slice(lookbackStart, index)
    const hasKeyword = KEYWORD_PREFIX_RE.test(contextBefore)

    const existing = candidates.get(dateStr)
    if (!existing || (hasKeyword && !existing.hasKeyword)) {
      candidates.set(dateStr, { date: dateStr, matchedText, hasKeyword })
    }
  }

  // 1. YYYY-MM-DD or YYYY/MM/DD or YYYY.MM.DD
  const isoRe = /\b(20\d{2})[-/.](\d{1,2})[-/.](\d{1,2})\b/g
  for (const match of cleaned.matchAll(isoRe)) {
    const year = Number(match[1])
    const month = Number(match[2])
    const day = Number(match[3])
    addCandidate(buildValidDate(year, month, day), match[0], match.index ?? 0)
  }

  // 2. DD MMM YYYY or DD MMM YY (e.g., 12 JAN 2027, 24 Jan 2027, 05-FEB-26)
  const namedFullRe =
    /\b(\d{1,2})[\s\-./]*(JAN(?:UARY)?|FEB(?:RUARY)?|MAR(?:CH)?|APR(?:IL)?|MAY|JUN(?:E)?|JUL(?:Y)?|AUG(?:UST)?|SEP(?:T(?:EMBER)?)?|OCT(?:OBER)?|NOV(?:EMBER)?|DEC(?:EMBER)?)[\s\-./,]*(\d{2,4})\b/gi
  for (const match of cleaned.matchAll(namedFullRe)) {
    const day = Number(match[1])
    const month = MONTH_MAP[match[2].toUpperCase()]
    const year = normalizeYear(Number(match[3]))
    if (month) {
      addCandidate(buildValidDate(year, month, day), match[0], match.index ?? 0)
    }
  }

  // 3. DD/MM/YYYY, DD-MM-YYYY, DD.MM.YYYY, DD/MM/YY, DD-MM-YY
  const dmyRe = /\b(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})\b/g
  for (const match of cleaned.matchAll(dmyRe)) {
    const first = Number(match[1])
    const second = Number(match[2])
    const year = normalizeYear(Number(match[3]))

    // Handle DD/MM/YYYY primarily; fallback to MM/DD/YYYY if second > 12
    let dateStr = buildValidDate(year, second, first)
    if (!dateStr && first <= 12 && second <= 31) {
      dateStr = buildValidDate(year, first, second)
    }
    addCandidate(dateStr, match[0], match.index ?? 0)
  }

  // 4. MMM YYYY or MMM YY (e.g., DEC 26, JAN 2027) -> last day of that month
  const monthYearNamedRe =
    /\b(JAN(?:UARY)?|FEB(?:RUARY)?|MAR(?:CH)?|APR(?:IL)?|MAY|JUN(?:E)?|JUL(?:Y)?|AUG(?:UST)?|SEP(?:T(?:EMBER)?)?|OCT(?:OBER)?|NOV(?:EMBER)?|DEC(?:EMBER)?)[\s\-./]*(\d{2,4})\b/gi
  for (const match of cleaned.matchAll(monthYearNamedRe)) {
    // Skip if this was already part of a DD MMM YYYY match
    const idx = match.index ?? 0
    const charBefore = idx > 0 ? cleaned.slice(Math.max(0, idx - 3), idx) : ''
    if (/\d\s*$/.test(charBefore)) continue

    const month = MONTH_MAP[match[1].toUpperCase()]
    const year = normalizeYear(Number(match[2]))
    if (month && year >= 2020 && year <= 2045) {
      const lastDay = daysInMonth(year, month)
      addCandidate(buildValidDate(year, month, lastDay), match[0], idx)
    }
  }

  // 5. MM/YYYY or MM-YYYY -> last day of that month
  const mmYyyyRe = /\b(\d{1,2})[-/.](20\d{2})\b/g
  for (const match of cleaned.matchAll(mmYyyyRe)) {
    const idx = match.index ?? 0
    // Skip if preceded by a day separator like 12/05/2027
    const before = idx > 0 ? cleaned.slice(Math.max(0, idx - 3), idx) : ''
    if (/\d[-/.]$/.test(before)) continue

    const month = Number(match[1])
    const year = Number(match[2])
    if (month >= 1 && month <= 12) {
      const lastDay = daysInMonth(year, month)
      addCandidate(buildValidDate(year, month, lastDay), match[0], idx)
    }
  }

  if (candidates.size === 0) {
    return { primaryDate: null, alternatives: [] }
  }

  const today = getTodayString()
  const allDates = Array.from(candidates.keys()).sort()
  const futureOrToday = allDates.filter((d) => d >= today)

  // Pick the latest future date automatically; if none in future, pick the latest detected
  const primaryDate =
    futureOrToday.length > 0
      ? futureOrToday[futureOrToday.length - 1]
      : allDates[allDates.length - 1]

  const alternatives = allDates.filter((d) => d !== primaryDate).reverse()

  return { primaryDate, alternatives }
}

/**
 * Preprocesses an image file on an offscreen <canvas>:
 * resizes to a max dimension of 1600px, converts to grayscale,
 * and applies a gentle contrast boost for cleaner OCR on packaging labels.
 */
async function preprocessImageForOcr(file: File): Promise<Blob> {
  const objectUrl = URL.createObjectURL(file)
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image()
      el.onload = () => resolve(el)
      el.onerror = () => reject(new Error('Could not load image for OCR'))
      el.src = objectUrl
    })

    const maxDim = 1600
    const scale = Math.min(1, maxDim / Math.max(img.width, img.height))
    const width = Math.max(1, Math.round(img.width * scale))
    const height = Math.max(1, Math.round(img.height * scale))

    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height

    const ctx = canvas.getContext('2d')
    if (!ctx) {
      throw new Error('Canvas 2D context unavailable')
    }

    ctx.drawImage(img, 0, 0, width, height)
    const imageData = ctx.getImageData(0, 0, width, height)
    const data = imageData.data

    // Grayscale + slight contrast boost (1.35x around midpoint 128)
    const contrast = 1.35
    for (let i = 0; i < data.length; i += 4) {
      const gray = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]
      const boosted = Math.min(255, Math.max(0, (gray - 128) * contrast + 128))
      data[i] = boosted
      data[i + 1] = boosted
      data[i + 2] = boosted
    }

    ctx.putImageData(imageData, 0, 0)

    return await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (blob) => {
          if (blob) resolve(blob)
          else reject(new Error('Failed to export preprocessed image'))
        },
        'image/png',
        0.95,
      )
    })
  } finally {
    URL.revokeObjectURL(objectUrl)
  }
}

/**
 * Runs client-side Tesseract OCR on a packaging photo and extracts expiry dates.
 * Properly creates and terminates the Tesseract worker in all cases.
 */
export async function scanExpiryDateFromImage(
  file: File,
  onProgress?: (percent: number) => void,
): Promise<OcrScanResult> {
  onProgress?.(5)
  const processedBlob = await preprocessImageForOcr(file)
  onProgress?.(15)

  const worker = await createWorker('eng', 1, {
    logger: (msg) => {
      if (msg.status === 'recognizing text' && typeof msg.progress === 'number') {
        const mapped = Math.round(25 + msg.progress * 75)
        onProgress?.(Math.min(99, mapped))
      } else if (msg.status === 'loading language traineddata') {
        onProgress?.(20)
      }
    },
  })

  try {
    const { data } = await worker.recognize(processedBlob)
    onProgress?.(100)

    const rawText = data.text?.trim() ?? ''
    const { primaryDate, alternatives } = extractDatesFromText(rawText)

    return {
      primaryDate,
      alternatives,
      rawText,
    }
  } finally {
    await worker.terminate()
  }
}
