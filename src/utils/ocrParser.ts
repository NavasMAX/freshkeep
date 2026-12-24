import { createWorker, type Worker } from 'tesseract.js'
import type { QuantityUnit } from '../types'
import { getTodayString, toLocalDateString } from './dateUtils'

export interface DetectedDate {
  date: string // YYYY-MM-DD
  matchedText: string
  hasExpiryKeyword: boolean
  isMfgKeyword: boolean
}

export interface DetectedQuantity {
  quantity: number
  unit: QuantityUnit
  matchedText: string
}

export interface OcrScanResult {
  primaryDate: string | null
  alternatives: string[]
  detectedQuantity: DetectedQuantity | null
  rawText: string
  usedFallbackPass: boolean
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

const EXPIRY_KEYWORD_RE =
  /(?:EXP(?:IRY|IRES|IRATION)?|BEST\s*BEFORE|BBE|BB|USE\s*BY|UB|SELL\s*BY|VALID\s*UNTIL)\s*[:.\-/]?\s*$/i

const MFG_KEYWORD_RE =
  /(?:MFG|MFD|PKD|PACKED|PROD(?:UCED)?|DOM)\s*[:.\-/]?\s*$/i

let cachedWorker: Worker | null = null
let cachedWorkerPromise: Promise<Worker> | null = null
let currentProgressHandler: ((percent: number) => void) | undefined

async function getSharedWorker(): Promise<Worker> {
  if (cachedWorker) return cachedWorker
  if (cachedWorkerPromise) return cachedWorkerPromise

  cachedWorkerPromise = createWorker('eng', 1, {
    logger: (msg) => {
      if (!currentProgressHandler) return
      if (msg.status === 'recognizing text' && typeof msg.progress === 'number') {
        const mapped = Math.round(25 + msg.progress * 70)
        currentProgressHandler(Math.min(98, mapped))
      } else if (msg.status === 'loading language traineddata') {
        currentProgressHandler(18)
      }
    },
  })
    .then((worker) => {
      cachedWorker = worker
      return worker
    })
    .catch((err) => {
      cachedWorkerPromise = null
      throw err
    })

  return cachedWorkerPromise
}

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
 * Fixes common OCR character confusions inside digit-like runs
 * (e.g., "2O26" -> "2026", "12/0l/27" -> "12/01/27").
 */
function normalizeOcrDigits(text: string): string {
  return text
    .replace(/\r\n/g, '\n')
    .replace(/(\d)\s*([/.-])\s*(\d)/g, '$1$2$3')
    .replace(/(?<=\b[\dOIlS]{1,4}[/.-])O(?=\d)/g, '0')
    .replace(/(?<=\b\d{1,2}[/.-]\d{1,2}[/.-]2)O/g, '0')
    .replace(/(?<=\b\d{1,2}[/.-]\d{1,2}[/.-])2O/g, '20')
    .replace(/(?<=\b)O(?=\d[/.-])/g, '0')
    .replace(/(?<=[/.-])l(?=\d)/g, '1')
    .replace(/(?<=[/.-])I(?=\d)/g, '1')
}

/**
 * Extracts expiry dates from OCR raw text.
 * Supports keywords (EXP, EXPIRY, BB, BBE, BEST BEFORE, USE BY, MFG, PKD),
 * numeric formats (DD/MM/YYYY, DD-MM-YY, YYYY-MM-DD, MM/YYYY, MM/YY, compact DDMMYYYY),
 * and named months (12 JAN 2027, DEC 26, 24 Jan 2027).
 */
export function extractDatesFromText(rawText: string): {
  primaryDate: string | null
  alternatives: string[]
} {
  const cleaned = normalizeOcrDigits(rawText)
  const candidates = new Map<string, DetectedDate>()

  const addCandidate = (dateStr: string | null, matchedText: string, index: number) => {
    if (!dateStr) return
    const lookbackStart = Math.max(0, index - 24)
    const contextBefore = cleaned.slice(lookbackStart, index)
    const hasExpiryKeyword = EXPIRY_KEYWORD_RE.test(contextBefore)
    const isMfgKeyword = !hasExpiryKeyword && MFG_KEYWORD_RE.test(contextBefore)

    const existing = candidates.get(dateStr)
    if (
      !existing ||
      (hasExpiryKeyword && !existing.hasExpiryKeyword) ||
      (!isMfgKeyword && existing.isMfgKeyword)
    ) {
      candidates.set(dateStr, {
        date: dateStr,
        matchedText,
        hasExpiryKeyword,
        isMfgKeyword,
      })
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

  // 2. DD MMM YYYY or DD MMM YY (e.g., 12 JAN 2027, 05-FEB-26)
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

    let dateStr = buildValidDate(year, second, first)
    if (!dateStr && first <= 12 && second <= 31) {
      dateStr = buildValidDate(year, first, second)
    }
    addCandidate(dateStr, match[0], match.index ?? 0)
  }

  // 4. Compact DDMMYYYY after an expiry/use-by keyword (e.g., EXP 24122026)
  const compactRe =
    /(?:EXP(?:IRY)?|BEST\s*BEFORE|BBE|BB|USE\s*BY)\s*[:.\-/]?\s*(\d{2})(\d{2})(20\d{2})\b/gi
  for (const match of cleaned.matchAll(compactRe)) {
    const day = Number(match[1])
    const month = Number(match[2])
    const year = Number(match[3])
    addCandidate(buildValidDate(year, month, day), match[0], match.index ?? 0)
  }

  // 5. MMM YYYY or MMM YY (e.g., DEC 26, JAN 2027) -> last day of that month
  const monthYearNamedRe =
    /\b(JAN(?:UARY)?|FEB(?:RUARY)?|MAR(?:CH)?|APR(?:IL)?|MAY|JUN(?:E)?|JUL(?:Y)?|AUG(?:UST)?|SEP(?:T(?:EMBER)?)?|OCT(?:OBER)?|NOV(?:EMBER)?|DEC(?:EMBER)?)[\s\-./]*(\d{2,4})\b/gi
  for (const match of cleaned.matchAll(monthYearNamedRe)) {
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

  // 6. MM/YYYY or MM/YY -> last day of that month
  const mmYyRe = /\b(0?[1-9]|1[0-2])[-/.](20\d{2}|2[0-9]|3\d|4[0-5])\b/g
  for (const match of cleaned.matchAll(mmYyRe)) {
    const idx = match.index ?? 0
    const before = idx > 0 ? cleaned.slice(Math.max(0, idx - 3), idx) : ''
    if (/\d[-/.]$/.test(before)) continue
    const after = cleaned.slice(idx + match[0].length, idx + match[0].length + 2)
    if (/^[-/.]\d/.test(after)) continue

    const month = Number(match[1])
    const year = normalizeYear(Number(match[2]))
    if (month >= 1 && month <= 12 && year >= 2020 && year <= 2045) {
      const lastDay = daysInMonth(year, month)
      addCandidate(buildValidDate(year, month, lastDay), match[0], idx)
    }
  }

  if (candidates.size === 0) {
    return { primaryDate: null, alternatives: [] }
  }

  const today = getTodayString()
  const list = Array.from(candidates.values())

  // Score: expiry keyword > non-mfg > future/today > latest date
  list.sort((a, b) => {
    const aExp = a.hasExpiryKeyword ? 1 : 0
    const bExp = b.hasExpiryKeyword ? 1 : 0
    if (aExp !== bExp) return bExp - aExp

    const aMfg = a.isMfgKeyword ? 1 : 0
    const bMfg = b.isMfgKeyword ? 1 : 0
    if (aMfg !== bMfg) return aMfg - bMfg

    const aFuture = a.date >= today ? 1 : 0
    const bFuture = b.date >= today ? 1 : 0
    if (aFuture !== bFuture) return bFuture - aFuture

    return b.date.localeCompare(a.date)
  })

  const primaryDate = list[0].date
  const alternatives = list.slice(1).map((c) => c.date)

  return { primaryDate, alternatives }
}

const UNIT_PATTERNS: Array<{ re: RegExp; unit: QuantityUnit }> = [
  { re: /\b(\d+(?:\.\d{1,2})?)\s*(?:kgs?|kilos?|kilograms?)\b/i, unit: 'kg' },
  { re: /\b(\d+(?:\.\d{1,2})?)\s*(?:g|gm|gms|grams?)\b/i, unit: 'g' },
  { re: /\b(\d+(?:\.\d{1,2})?)\s*(?:l|ltr|ltrs|liters?|litres?)\b/i, unit: 'L' },
  { re: /\b(\d+(?:\.\d{1,2})?)\s*(?:ml|mls|milliliters?|millilitres?)\b/i, unit: 'ml' },
  { re: /\b(\d+)\s*(?:doz|dozen)\b/i, unit: 'dozen' },
  { re: /\b(\d+)\s*(?:packs?|pkts?|packets?|pouches?)\b/i, unit: 'pack' },
  { re: /\b(\d+)\s*(?:box(?:es)?|cartons?)\b/i, unit: 'box' },
  { re: /\b(\d+)\s*(?:bottles?|btl)\b/i, unit: 'bottle' },
  { re: /\b(\d+)\s*(?:cans?|tins?)\b/i, unit: 'can' },
  { re: /\b(\d+)\s*(?:jars?)\b/i, unit: 'jar' },
  { re: /\b(\d+)\s*(?:bags?)\b/i, unit: 'bag' },
  { re: /\b(\d+)\s*(?:pcs?|pieces?|count|units?|nos?)\b/i, unit: 'pcs' },
]

/**
 * Extracts package weight / volume / count (e.g., "500g", "1.5 kg", "2 packs")
 * from OCR raw text when printed on the label.
 */
export function extractQuantityFromText(rawText: string): DetectedQuantity | null {
  for (const { re, unit } of UNIT_PATTERNS) {
    const match = rawText.match(re)
    if (!match) continue
    const quantity = Number(match[1])
    if (Number.isFinite(quantity) && quantity > 0 && quantity <= 10000) {
      return { quantity, unit, matchedText: match[0] }
    }
  }
  return null
}

/**
 * Preprocesses an image on an offscreen <canvas>:
 * - 'standard': resized grayscale + contrast boost (1.55x) for clean printed ink
 * - 'threshold': high-contrast black/white binarization for faint dot-matrix / glossy labels
 */
async function preprocessImageForOcr(
  file: File,
  mode: 'standard' | 'threshold',
): Promise<Blob> {
  const objectUrl = URL.createObjectURL(file)
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image()
      el.onload = () => resolve(el)
      el.onerror = () => reject(new Error('Could not load image for OCR'))
      el.src = objectUrl
    })

    const maxDim = 1800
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

    // First compute mean brightness so threshold pass adapts to dark vs bright packaging
    let lumSum = 0
    const pixelCount = width * height
    for (let i = 0; i < data.length; i += 4) {
      const gray = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]
      lumSum += gray
      data[i] = gray
      data[i + 1] = gray
      data[i + 2] = gray
    }
    const meanLum = lumSum / Math.max(1, pixelCount)

    if (mode === 'standard') {
      const contrast = 1.55
      for (let i = 0; i < data.length; i += 4) {
        const boosted = Math.min(255, Math.max(0, (data[i] - meanLum) * contrast + 128))
        data[i] = boosted
        data[i + 1] = boosted
        data[i + 2] = boosted
      }
    } else {
      const threshold = Math.max(70, Math.min(185, meanLum * 0.92))
      for (let i = 0; i < data.length; i += 4) {
        const bw = data[i] > threshold ? 255 : 0
        data[i] = bw
        data[i + 1] = bw
        data[i + 2] = bw
      }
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
 * Runs client-side Tesseract OCR with worker reuse and an automatic second
 * high-contrast binarized pass if the first pass misses the expiry date.
 */
export async function scanExpiryDateFromImage(
  file: File,
  onProgress?: (percent: number) => void,
): Promise<OcrScanResult> {
  currentProgressHandler = onProgress
  onProgress?.(5)

  try {
    const standardBlob = await preprocessImageForOcr(file, 'standard')
    onProgress?.(15)

    const worker = await getSharedWorker()
    const firstPass = await worker.recognize(standardBlob)
    let rawText = firstPass.data.text?.trim() ?? ''
    let { primaryDate, alternatives } = extractDatesFromText(rawText)
    let detectedQuantity = extractQuantityFromText(rawText)
    let usedFallbackPass = false

    // If no expiry date was spotted, retry with adaptive high-contrast binarization
    if (!primaryDate) {
      usedFallbackPass = true
      onProgress?.(60)
      const thresholdBlob = await preprocessImageForOcr(file, 'threshold')
      const secondPass = await worker.recognize(thresholdBlob)
      const secondText = secondPass.data.text?.trim() ?? ''
      const secondDates = extractDatesFromText(secondText)
      const secondQty = extractQuantityFromText(secondText)

      if (secondDates.primaryDate) {
        primaryDate = secondDates.primaryDate
        alternatives = secondDates.alternatives
        rawText = secondText
      } else if (secondText.length > rawText.length) {
        rawText = secondText
      }
      if (!detectedQuantity && secondQty) {
        detectedQuantity = secondQty
      }
    }

    onProgress?.(100)
    return {
      primaryDate,
      alternatives,
      detectedQuantity,
      rawText,
      usedFallbackPass,
    }
  } finally {
    currentProgressHandler = undefined
  }
}
