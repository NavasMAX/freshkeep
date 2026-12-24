import { useEffect, useRef, useState } from 'react'
import {
  Camera,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ImagePlus,
  Loader2,
  Plus,
  Sparkles,
  X,
} from 'lucide-react'
import { GROCERY_PRESETS } from '../data/seedData'
import type { GroceryPreset, PantryItem, StorageZone } from '../types'
import {
  addDaysToDateString,
  formatShortDate,
  getTodayString,
} from '../utils/dateUtils'
import {
  createCompactThumbnail,
  findItemIcon,
  FOOD_ICON_CHOICES,
} from '../utils/itemIconFinder'
import { scanExpiryDateFromImage } from '../utils/ocrParser'

interface QuickAddTabProps {
  onAddItem: (item: Omit<PantryItem, 'id' | 'addedDate'>) => void
}

const STORAGE_ZONES: StorageZone[] = ['Fridge', 'Freezer', 'Pantry']
const QUICK_DAY_CHIPS = [2, 4, 7, 14, 30]

export function QuickAddTab({ onAddItem }: QuickAddTabProps) {
  const today = getTodayString()

  // Form state
  const [name, setName] = useState('')
  const [emoji, setEmoji] = useState('🥬')
  const [photoUrl, setPhotoUrl] = useState<string | undefined>(undefined)
  const [manualIconChosen, setManualIconChosen] = useState(false)
  const [iconPickerOpen, setIconPickerOpen] = useState(false)
  const [category, setCategory] = useState('Groceries')
  const [storageZone, setStorageZone] = useState<StorageZone>('Fridge')
  const [manualZoneChosen, setManualZoneChosen] = useState(false)
  const [expiryDate, setExpiryDate] = useState(() =>
    addDaysToDateString(today, 7),
  )
  const [openedShelfLifeDays, setOpenedShelfLifeDays] = useState('')
  const [notes, setNotes] = useState('')
  const [selectedPresetId, setSelectedPresetId] = useState<string | null>(null)

  // Item photo input ref
  const itemPhotoInputRef = useRef<HTMLInputElement | null>(null)

  // OCR state
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [isScanning, setIsScanning] = useState(false)
  const [scanProgress, setScanProgress] = useState(0)
  const [ocrMatchedDate, setOcrMatchedDate] = useState<string | null>(null)
  const [ocrAlternatives, setOcrAlternatives] = useState<string[]>([])
  const [ocrNoMatch, setOcrNoMatch] = useState(false)
  const [ocrError, setOcrError] = useState<string | null>(null)
  const [rawOcrText, setRawOcrText] = useState('')
  const [showRawText, setShowRawText] = useState(false)

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl)
      }
    }
  }, [previewUrl])

  const handleNameChange = (value: string) => {
    setName(value)
    if (selectedPresetId) setSelectedPresetId(null)

    if (!manualIconChosen && !photoUrl) {
      const matched = findItemIcon(value)
      if (matched) {
        setEmoji(matched.emoji)
        setCategory(matched.category)
        if (!manualZoneChosen && matched.defaultZone) {
          setStorageZone(matched.defaultZone)
        }
      }
    }
  }

  const handlePresetClick = (preset: GroceryPreset) => {
    setSelectedPresetId(preset.id)
    setName(preset.name)
    setEmoji(preset.emoji)
    setPhotoUrl(undefined)
    setManualIconChosen(false)
    setManualZoneChosen(false)
    setCategory(preset.category)
    setStorageZone(preset.storageZone)
    setExpiryDate(addDaysToDateString(getTodayString(), preset.unopenedDays))
    setOpenedShelfLifeDays(
      preset.openedShelfLifeDays ? String(preset.openedShelfLifeDays) : '',
    )
    setIconPickerOpen(false)
  }

  const handleItemPhotoSelected = async (
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = e.target.files?.[0]
    if (!file) return
    try {
      const thumb = await createCompactThumbnail(file)
      setPhotoUrl(thumb)
      setManualIconChosen(true)
      setIconPickerOpen(false)
    } catch {
      // Ignore invalid image silently
    } finally {
      if (itemPhotoInputRef.current) {
        itemPhotoInputRef.current.value = ''
      }
    }
  }

  const handleQuickDays = (days: number) => {
    setExpiryDate(addDaysToDateString(getTodayString(), days))
    setOcrMatchedDate(null)
  }

  const handleImageSelected = async (
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = e.target.files?.[0]
    if (!file) return

    if (previewUrl) {
      URL.revokeObjectURL(previewUrl)
    }
    const nextPreview = URL.createObjectURL(file)
    setPreviewUrl(nextPreview)

    setIsScanning(true)
    setScanProgress(0)
    setOcrMatchedDate(null)
    setOcrAlternatives([])
    setOcrNoMatch(false)
    setOcrError(null)
    setRawOcrText('')
    setShowRawText(false)

    try {
      const result = await scanExpiryDateFromImage(file, (pct) => {
        setScanProgress(pct)
      })
      setRawOcrText(result.rawText)

      if (result.primaryDate) {
        setExpiryDate(result.primaryDate)
        setOcrMatchedDate(result.primaryDate)
        setOcrAlternatives(result.alternatives)
      } else {
        setOcrNoMatch(true)
      }
    } catch {
      setOcrError(
        'Could not read that photo. Please try a clearer angle or pick a date below.',
      )
    } finally {
      setIsScanning(false)
      if (fileInputRef.current) {
        fileInputRef.current.value = ''
      }
    }
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const trimmedName = name.trim()
    if (!trimmedName || !expiryDate) return

    const parsedOpenedDays = Number(openedShelfLifeDays)
    onAddItem({
      name: trimmedName,
      emoji,
      photoUrl,
      notes: notes.trim() || undefined,
      category,
      storageZone,
      expiryDate,
      openedShelfLifeDays:
        openedShelfLifeDays && parsedOpenedDays > 0
          ? Math.round(parsedOpenedDays)
          : undefined,
    })

    // Reset form gently
    setName('')
    setEmoji('🥬')
    setPhotoUrl(undefined)
    setManualIconChosen(false)
    setManualZoneChosen(false)
    setSelectedPresetId(null)
    setOpenedShelfLifeDays('')
    setNotes('')
    setOcrMatchedDate(null)
    setOcrAlternatives([])
    setOcrNoMatch(false)
    setOcrError(null)
    setRawOcrText('')
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl)
      setPreviewUrl(null)
    }
  }

  return (
    <div className="space-y-5">
      <header className="rounded-3xl bg-gradient-to-br from-[#EDF5EF] via-[#F6FAF7] to-white p-4 border border-[#DCEADF] dark:border-[#2A3B31] dark:from-[#1A2620] dark:via-[#17201C] dark:to-[#1B2320]">
        <div className="flex items-center gap-2">
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-xl bg-[#4A7C59] text-white">
            <Sparkles className="h-3.5 w-3.5" />
          </span>
          <h1 className="text-lg font-semibold tracking-tight text-[#1F2933] dark:text-[#F1F5F3]">
            Quick Add
          </h1>
        </div>
        <p className="mt-1 text-xs text-[#5F6C7B] dark:text-[#9CA8A3]">
          Scan a package date, tap a preset, or type an item to auto-match its icon.
        </p>
      </header>

      {/* OCR Scanner Card */}
      <section className="rounded-2xl border border-[#EAE7DF] bg-white p-4 shadow-[0_2px_8px_rgba(31,41,51,0.03)] dark:border-[#2A3530] dark:bg-[#1B2320]">
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          onChange={handleImageSelected}
          className="hidden"
          id="ocr-camera-input"
        />

        <button
          type="button"
          disabled={isScanning}
          onClick={() => fileInputRef.current?.click()}
          className="flex w-full items-center justify-center gap-2.5 rounded-xl bg-[#4A7C59] px-4 py-3.5 text-sm font-semibold text-white shadow-sm transition-all hover:bg-[#3F6B4C] active:scale-[0.99] disabled:opacity-70"
        >
          {isScanning ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Reading printed date... {scanProgress}%</span>
            </>
          ) : (
            <>
              <Camera className="h-4 w-4" />
              <span>Scan Printed Expiry Date</span>
            </>
          )}
        </button>
        <p className="mt-2 text-center text-[11px] text-[#5F6C7B]">
          No barcode needed — point camera at printed EXP, BB, or Use By date on the product.
        </p>

        {/* Thumbnail + Progress / Result */}
        {previewUrl && (
          <div className="mt-3.5 flex items-start gap-3 rounded-xl bg-[#FAF9F6] p-2.5">
            <img
              src={previewUrl}
              alt="Scanned packaging preview"
              className="h-16 w-16 shrink-0 rounded-lg border border-[#E6E4DD] object-cover"
            />
            <div className="min-w-0 flex-1 text-xs">
              {isScanning && (
                <div className="space-y-1.5 pt-1">
                  <p className="font-medium text-[#1F2933]">
                    Reading label... {scanProgress}%
                  </p>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#E6E4DD]">
                    <div
                      className="h-full rounded-full bg-[#4A7C59] transition-all duration-200"
                      style={{ width: `${scanProgress}%` }}
                    />
                  </div>
                </div>
              )}

              {!isScanning && ocrMatchedDate && (
                <div className="space-y-2">
                  <div className="inline-flex items-center gap-1.5 rounded-full bg-[#EAF3ED] px-2.5 py-1 font-medium text-[#3B6849]">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>Auto-filled: {formatShortDate(ocrMatchedDate)}</span>
                  </div>

                  {ocrAlternatives.length > 0 && (
                    <div>
                      <p className="mb-1 text-[11px] text-[#5F6C7B]">
                        Other dates found:
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {ocrAlternatives.map((alt) => (
                          <button
                            key={alt}
                            type="button"
                            onClick={() => {
                              setExpiryDate(alt)
                              setOcrMatchedDate(alt)
                            }}
                            className={`rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                              expiryDate === alt
                                ? 'border-[#4A7C59] bg-[#EAF3ED] text-[#3B6849]'
                                : 'border-[#E6E4DD] bg-white text-[#1F2933] hover:bg-[#F3F1EB]'
                            }`}
                          >
                            {formatShortDate(alt)}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {!isScanning && ocrNoMatch && (
                <div className="space-y-1.5">
                  <p className="font-medium text-[#5F6C7B]">
                    No clear date spotted — pick one below.
                  </p>
                  {rawOcrText && (
                    <div>
                      <button
                        type="button"
                        onClick={() => setShowRawText((s) => !s)}
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-[#4A7C59]"
                      >
                        {showRawText ? (
                          <>
                            <ChevronUp className="h-3 w-3" /> Hide detected text
                          </>
                        ) : (
                          <>
                            <ChevronDown className="h-3 w-3" /> View detected text
                          </>
                        )}
                      </button>
                      {showRawText && (
                        <pre className="mt-1.5 max-h-24 overflow-auto whitespace-pre-wrap rounded-lg border border-[#E6E4DD] bg-white p-2 text-[10px] text-[#5F6C7B]">
                          {rawOcrText}
                        </pre>
                      )}
                    </div>
                  )}
                </div>
              )}

              {!isScanning && ocrError && (
                <p className="text-[#A63A3A]">{ocrError}</p>
              )}
            </div>
          </div>
        )}
      </section>

      {/* One-Tap Presets */}
      <section>
        <h2 className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-[#5F6C7B]">
          One-Tap Presets
        </h2>
        <div className="grid grid-cols-4 gap-2">
          {GROCERY_PRESETS.map((preset) => {
            const isSelected = selectedPresetId === preset.id
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => handlePresetClick(preset)}
                className={`flex flex-col items-center justify-center gap-1 rounded-2xl border px-1.5 py-2.5 text-center transition-all ${
                  isSelected
                    ? 'border-[#4A7C59] bg-[#EAF3ED]/80 text-[#1F2933] shadow-sm dark:bg-[#23362B] dark:text-[#F1F5F3]'
                    : 'border-[#EAE7DF] bg-white text-[#1F2933] hover:border-[#CFCBC0] dark:border-[#2A3530] dark:bg-[#1B2320] dark:text-[#E2E8E5]'
                }`}
              >
                <span className="text-xl leading-none">{preset.emoji}</span>
                <span className="line-clamp-1 text-[11px] font-medium">
                  {preset.name}
                </span>
              </button>
            )
          })}
        </div>
      </section>

      {/* Custom Form */}
      <form
        onSubmit={handleSubmit}
        className="space-y-4 rounded-2xl border border-[#EAE7DF] bg-white p-4 shadow-[0_2px_8px_rgba(31,41,51,0.03)] dark:border-[#2A3530] dark:bg-[#1B2320]"
      >
        {/* Hidden input for custom item photo */}
        <input
          ref={itemPhotoInputRef}
          type="file"
          accept="image/*"
          onChange={handleItemPhotoSelected}
          className="hidden"
        />

        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label
              htmlFor="item-name"
              className="text-xs font-medium text-[#5F6C7B]"
            >
              Item name &amp; icon
            </label>
            <span className="text-[11px] text-[#4A7C59]">
              Tap icon to change or add photo
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setIconPickerOpen((prev) => !prev)}
              aria-label="Choose item icon or photo"
              className="relative flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#D8E5DC] bg-[#F3F8F4] text-xl transition-colors hover:border-[#4A7C59]"
            >
              {photoUrl ? (
                <img
                  src={photoUrl}
                  alt="Item thumbnail"
                  className="h-full w-full object-cover"
                />
              ) : (
                <span>{emoji}</span>
              )}
            </button>

            <input
              id="item-name"
              type="text"
              required
              value={name}
              onChange={(e) => handleNameChange(e.target.value)}
              placeholder="e.g., Strawberries, Salmon, Oats..."
              className="h-11 w-full rounded-xl border border-[#E6E4DD] bg-[#FAF9F6] px-3 text-sm text-[#1F2933] placeholder:text-[#9AA5B1] focus:border-[#4A7C59] focus:bg-white focus:outline-none"
            />
          </div>

          {/* Inline Icon & Photo Picker */}
          {iconPickerOpen && (
            <div className="mt-2.5 rounded-2xl border border-[#E2ECE5] bg-[#F8FBF9] p-3">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-xs font-semibold text-[#1F2933]">
                  Pick an icon or photo
                </span>
                <div className="flex items-center gap-1.5">
                  {photoUrl && (
                    <button
                      type="button"
                      onClick={() => {
                        setPhotoUrl(undefined)
                        setManualIconChosen(false)
                      }}
                      className="inline-flex items-center gap-1 rounded-full bg-[#FDECEC] px-2.5 py-1 text-[11px] font-medium text-[#A63A3A]"
                    >
                      <X className="h-3 w-3" /> Remove photo
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => itemPhotoInputRef.current?.click()}
                    className="inline-flex items-center gap-1 rounded-full bg-[#4A7C59] px-2.5 py-1 text-[11px] font-medium text-white"
                  >
                    <ImagePlus className="h-3 w-3" /> Upload Photo
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-8 gap-1.5">
                {FOOD_ICON_CHOICES.map((choice) => (
                  <button
                    key={choice}
                    type="button"
                    onClick={() => {
                      setEmoji(choice)
                      setPhotoUrl(undefined)
                      setManualIconChosen(true)
                      setIconPickerOpen(false)
                    }}
                    className={`flex h-9 items-center justify-center rounded-lg text-lg transition-colors ${
                      !photoUrl && emoji === choice
                        ? 'bg-[#4A7C59]/15 ring-1 ring-[#4A7C59]'
                        : 'bg-white hover:bg-[#EAF3ED]'
                    }`}
                  >
                    {choice}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Storage Zone */}
        <div>
          <span className="mb-1.5 block text-xs font-medium text-[#5F6C7B]">
            Storage zone
          </span>
          <div className="grid grid-cols-3 gap-2">
            {STORAGE_ZONES.map((zone) => {
              const active = storageZone === zone
              return (
                <button
                  key={zone}
                  type="button"
                  onClick={() => {
                    setStorageZone(zone)
                    setManualZoneChosen(true)
                  }}
                  className={`rounded-xl border py-2 text-xs font-medium transition-colors ${
                    active
                      ? 'border-[#4A7C59] bg-[#EAF3ED] text-[#3B6849]'
                      : 'border-[#E6E4DD] bg-[#FAF9F6] text-[#5F6C7B] hover:text-[#1F2933]'
                  }`}
                >
                  {zone}
                </button>
              )
            })}
          </div>
        </div>

        {/* Expiry Date + Quick Chips */}
        <div>
          <label
            htmlFor="expiry-date"
            className="mb-1.5 block text-xs font-medium text-[#5F6C7B]"
          >
            Expiry date
          </label>
          <input
            id="expiry-date"
            type="date"
            required
            value={expiryDate}
            onChange={(e) => {
              setExpiryDate(e.target.value)
              setOcrMatchedDate(null)
            }}
            className="h-10 w-full rounded-xl border border-[#E6E4DD] bg-[#FAF9F6] px-3 text-sm text-[#1F2933] focus:border-[#4A7C59] focus:bg-white focus:outline-none"
          />
          <div className="mt-2 flex flex-wrap gap-1.5">
            {QUICK_DAY_CHIPS.map((days) => (
              <button
                key={days}
                type="button"
                onClick={() => handleQuickDays(days)}
                className="rounded-full border border-[#E6E4DD] bg-[#FAF9F6] px-2.5 py-1 text-xs font-medium text-[#5F6C7B] transition-colors hover:border-[#4A7C59] hover:text-[#4A7C59]"
              >
                +{days}d
              </button>
            ))}
          </div>
        </div>

        {/* Days good after opening + Additional info */}
        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label
              htmlFor="opened-days"
              className="mb-1.5 block text-xs font-medium text-[#5F6C7B]"
            >
              Days after opening
            </label>
            <input
              id="opened-days"
              type="number"
              min={1}
              max={365}
              inputMode="numeric"
              value={openedShelfLifeDays}
              onChange={(e) => setOpenedShelfLifeDays(e.target.value)}
              placeholder="e.g., 3"
              className="h-10 w-full rounded-xl border border-[#E6E4DD] bg-[#FAF9F6] px-3 text-sm text-[#1F2933] placeholder:text-[#9AA5B1] focus:border-[#4A7C59] focus:bg-white focus:outline-none"
            />
          </div>
          <div>
            <label
              htmlFor="item-notes"
              className="mb-1.5 block text-xs font-medium text-[#5F6C7B]"
            >
              Additional info
            </label>
            <input
              id="item-notes"
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g., Top shelf"
              className="h-10 w-full rounded-xl border border-[#E6E4DD] bg-[#FAF9F6] px-3 text-sm text-[#1F2933] placeholder:text-[#9AA5B1] focus:border-[#4A7C59] focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={!name.trim() || !expiryDate}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#4A7C59] py-3 text-sm font-semibold text-white shadow-sm transition-all hover:bg-[#3F6B4C] active:scale-[0.99] disabled:opacity-45"
        >
          <Plus className="h-4 w-4" />
          Save Item
        </button>
      </form>
    </div>
  )
}
