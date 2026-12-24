const MS_PER_DAY = 86_400_000

/**
 * Formats a Date object as a local calendar YYYY-MM-DD string
 * without UTC timezone shift.
 */
export function toLocalDateString(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

/**
 * Parses a YYYY-MM-DD string into a Date at local midnight (00:00:00).
 */
export function parseLocalDate(dateStr: string): Date {
  const [y, m, d] = dateStr.split('-').map(Number)
  if (!y || !m || !d) {
    return getTodayLocal()
  }
  return new Date(y, m - 1, d, 0, 0, 0, 0)
}

/**
 * Returns today's date at local midnight (00:00:00).
 */
export function getTodayLocal(): Date {
  const now = new Date()
  return new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0)
}

/**
 * Returns today's local calendar date as YYYY-MM-DD.
 */
export function getTodayString(): string {
  return toLocalDateString(new Date())
}

/**
 * Adds `days` local calendar days to a YYYY-MM-DD string.
 */
export function addDaysToDateString(dateStr: string, days: number): string {
  const base = parseLocalDate(dateStr)
  base.setDate(base.getDate() + days)
  return toLocalDateString(base)
}

/**
 * Returns the integer difference in local calendar days between
 * `endDateStr` and `startDateStr` (end - start).
 */
export function diffDaysBetween(startDateStr: string, endDateStr: string): number {
  const start = parseLocalDate(startDateStr)
  const end = parseLocalDate(endDateStr)
  return Math.round((end.getTime() - start.getTime()) / MS_PER_DAY)
}

/**
 * Returns the integer difference in local calendar days between
 * `expiryDateStr` and today (midnight-to-midnight).
 * Negative = overdue, 0 = today, 1 = tomorrow.
 */
export function diffDaysFromToday(expiryDateStr: string): number {
  const expiry = parseLocalDate(expiryDateStr)
  const today = getTodayLocal()
  return Math.round((expiry.getTime() - today.getTime()) / MS_PER_DAY)
}

/**
 * Human-friendly label for days remaining.
 */
export function formatDaysLeftLabel(daysLeft: number): string {
  if (daysLeft < -1) {
    return `${Math.abs(daysLeft)} days overdue`
  }
  if (daysLeft === -1) {
    return '1 day overdue'
  }
  if (daysLeft === 0) {
    return 'Today'
  }
  if (daysLeft === 1) {
    return 'Tomorrow'
  }
  return `In ${daysLeft} days`
}

/**
 * Formats YYYY-MM-DD into a calm short date like "Dec 27, 2026".
 */
export function formatShortDate(dateStr: string): string {
  const date = parseLocalDate(dateStr)
  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

export type UrgencyLevel = 'overdue' | 'soon' | 'upcoming' | 'fresh'

/**
 * Maps days left to calm urgency tiers:
 * - Overdue (< 0): soft red
 * - Today / Tomorrow (0..1): soft amber
 * - Next 2-5 Days (2..5): soft yellow
 * - Fresh (6+ days): soft sage green
 */
export function getUrgencyLevel(daysLeft: number): UrgencyLevel {
  if (daysLeft < 0) return 'overdue'
  if (daysLeft <= 1) return 'soon'
  if (daysLeft <= 5) return 'upcoming'
  return 'fresh'
}

export function getUrgencyPillClasses(
  daysLeft: number,
  includeDark = true,
): string {
  const level = getUrgencyLevel(daysLeft)
  switch (level) {
    case 'overdue':
      return includeDark
        ? 'bg-[#FDECEC] text-[#A63A3A] border-[#F5CACA] dark:bg-[#3D1D1D] dark:text-[#F49C9C] dark:border-[#622D2D]'
        : 'bg-[#FDECEC] text-[#A63A3A] border-[#F5CACA]'
    case 'soon':
      return includeDark
        ? 'bg-[#FEF3E2] text-[#9A5B13] border-[#F7DEC0] dark:bg-[#4A2810] dark:text-[#FFB36B] dark:border-[#7C4319]'
        : 'bg-[#FEF3E2] text-[#9A5B13] border-[#F7DEC0]'
    case 'upcoming':
      return includeDark
        ? 'bg-[#FDF8E1] text-[#856404] border-[#F3E6B3] dark:bg-[#3B3215] dark:text-[#F0D36A] dark:border-[#5D4F21]'
        : 'bg-[#FDF8E1] text-[#856404] border-[#F3E6B3]'
    case 'fresh':
      return includeDark
        ? 'bg-[#EAF3ED] text-[#3B6849] border-[#CDE2D3] dark:bg-[#213829] dark:text-[#8FD1A4] dark:border-[#355A42]'
        : 'bg-[#EAF3ED] text-[#3B6849] border-[#CDE2D3]'
  }
}
