import { useEffect, useRef, useState } from 'react'
import {
  Camera,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ImagePlus,
  Loader2,
  Minus,
  Plus,
  Sparkles,
  Upload,
  X,
} from 'lucide-react'
import { GROCERY_PRESETS } from '../data/seedData'
import {
  formatQuantity,
  QUANTITY_UNITS,
  type GroceryPreset,
  type PantryItem,
  type QuantityUnit,
  type StorageZone,
} from '../types'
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
  const [quantity, setQuantity] = useState<string>('1')
  const [unit, setUnit] = useState<QuantityUnit>('pack')
  const [expiryDate, setExpiryDate] = useState(() =>
    addDaysToDateString(today, 7),
  )
  const [openedShelfLifeDays, setOpenedShelfLifeDays] = useState('')
  const [notes, setNotes] = useState('')
  const [selectedPresetId, setSelectedPresetId] = useState<string | null>(null)

  // Item photo input ref
  const itemPhotoInputRef = useRef<HTMLInputElement | null>(null)

  // OCR state
  const cameraInputRef = useRef<HTMLInputElement | null>(null)
  const galleryInputRef = useRef<HTMLInputElement | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [isScanning, setIsScanning] = useState(false)
  const [scanProgress, setScanProgress] = useState(0)
  const [ocrMatchedDate, setOcrMatchedDate] = useState<string | null>(null)
  const [ocrMatchedQtyLabel, setOcrMatchedQtyLabel] = useState<string | null>(null)
  const [ocrUsedFallback, setOcrUsedFallback] = useState(false)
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
    if (preset.defaultQuantity) setQuantity(String(preset.defaultQuantity))
    if (preset.defaultUnit) setUnit(preset.defaultUnit)
    setExpiryDate(addDaysToDateString(getTodayString(), preset.unopenedDays))
    setOpenedShelfLifeDays(
      preset.openedShelfLifeDays ? String(preset.openedShelfLifeDays) : '',
    )
    setIconPickerOpen(false)
  }

  const adjustQuantity = (delta: number) => {
    const step = unit === 'g' || unit === 'ml' ? 50 : unit === 'kg' || unit === 'L' ? 0.5 : 1
    const current = Number(quantity) || 0
    const next = Math.max(0.1, Number((current + delta * step).toFixed(2)))
    setQuantity(Number.isInteger(next) ? String(next) : String(next))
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
    setOcrMatchedQtyLabel(null)
    setOcrUsedFallback(false)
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
      setOcrUsedFallback(result.usedFallbackPass)

      if (result.detectedQuantity) {
        setQuantity(String(result.detectedQuantity.quantity))
        setUnit(result.detectedQuantity.unit)
        setOcrMatchedQtyLabel(
          formatQuantity(result.detectedQuantity.quantity, result.detectedQuantity.unit),
        )
      }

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
      if (cameraInputRef.current) cameraInputRef.current.value = ''
      if (galleryInputRef.current) galleryInputRef.current.value = ''
    }
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const trimmedName = name.trim()
    if (!trimmedName || !expiryDate) return

    const parsedOpenedDays = Number(openedShelfLifeDays)
    const parsedQty = Number(quantity)
    onAddItem({
      name: trimmedName,
      emoji,
      photoUrl,
      quantity: Number.isFinite(parsedQty) && parsedQty > 0 ? parsedQty : undefined,
      unit: Number.isFinite(parsedQty) && parsedQty > 0 ? unit : undefined,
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
    setQuantity('1')
    setUnit('pack')
    setOpenedShelfLifeDays('')
    setNotes('')
    setOcrMatchedDate(null)
    setOcrMatchedQtyLabel(null)
    setOcrUsedFallback(false)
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
      <header className="rounded-3xl border border-[#DCEADF] bg-gradient-to-br from-[#EDF5EF] via-[#F6FAF7] to-white p-4 dark:border-[#2A3B31] dark:from-[#1A2620] dark:via-[#17201C] dark:to-[#1B2320]">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[#4A7C59] text-white">
            <Sparkles className="h-4 w-4" />
          </span>
          <h1 className="text-xl font-bold tracking-tight text-[#1F2933] dark:text-[#F1F5F3]">
            Quick Add
          </h1>
        </div>
        <p className="mt-1.5 text-sm text-[#5F6C7B] dark:text-[#9CA8A3]">
          Scan a package label, tap a preset, or type an item with its count / weight.
        </p>
      </header>

      {/* OCR Scanner Card */}
      <section className="rounded-2xl border border-[#EAE7DF] bg-white p-4 shadow-[0_2px_8px_rgba(31,41,51,0.03)] dark:border-[#2A3530] dark:bg-[#1B2320]">
        <input
          ref={cameraInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          onChange={handleImageSelected}
          className="hidden"
          id="ocr-camera-input"
        />
        <input
          ref={galleryInputRef}
          type="file"
          accept="image/*"
          onChange={handleImageSelected}
          className="hidden"
          id="ocr-gallery-input"
        />

        <div className="grid grid-cols-[1fr_auto] gap-2">
          <button
            type="button"
            disabled={isScanning}
            onClick={() => cameraInputRef.current?.click()}
            className="flex items-center justify-center gap-2 rounded-xl bg-[#4A7C59] px-4 py-3.5 text-base font-semibold text-white shadow-sm transition-all hover:bg-[#3F6B4C] active:scale-[0.99] disabled:opacity-70"
          >
            {isScanning ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin" />
                <span>Scanning... {scanProgress}%</span>
              </>
            ) : (
              <>
                <Camera className="h-5 w-5" />
                <span>Scan Label</span>
              </>
            )}
          </button>

          <button
            type="button"
            disabled={isScanning}
            onClick={() => galleryInputRef.current?.click()}
            aria-label="Upload photo from gallery"
            title="Upload photo from gallery"
            className="flex items-center justify-center gap-1.5 rounded-xl border border-[#D4E2D8] bg-[#F3F8F4] px-3.5 py-3.5 text-sm font-semibold text-[#3B6849] transition-colors hover:bg-[#E5F1E8] disabled:opacity-60 dark:border-[#32473B] dark:bg-[#233229] dark:text-[#9FD0AE]"
          >
            <Upload className="h-4 w-4" />
            <span>Photo</span>
          </button>
        </div>

        <p className="mt-2 text-center text-xs text-[#5F6C7B] dark:text-[#9CA8A3]">
          Reads printed EXP, BB, Use By dates and weight/pack counts (e.g., 500g, 1 kg).
        </p>

        {/* Thumbnail + Progress / Result */}
        {previewUrl && (
          <div className="mt-3.5 flex items-start gap-3 rounded-xl bg-[#FAF9F6] p-3 dark:bg-[#141A18]">
            <img
              src={previewUrl}
              alt="Scanned packaging preview"
              className="h-16 w-16 shrink-0 rounded-lg border border-[#E6E4DD] object-cover dark:border-[#2E3A34]"
            />
            <div className="min-w-0 flex-1 text-sm">
              {isScanning && (
                <div className="space-y-1.5 pt-1">
                  <p className="font-medium text-[#1F2933] dark:text-[#F1F5F3]">
                    {scanProgress >= 60 && ocrUsedFallback
                      ? 'Boosting contrast...'
                      : `Reading label... ${scanProgress}%`}
                  </p>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-[#E6E4DD] dark:bg-[#2A3530]">
                    <div
                      className="h-full rounded-full bg-[#4A7C59] transition-all duration-200"
                      style={{ width: `${scanProgress}%` }}
                    />
                  </div>
                </div>
              )}

              {!isScanning && (ocrMatchedDate || ocrMatchedQtyLabel) && (
                <div className="space-y-2">
                  <div className="flex flex-wrap gap-1.5">
                    {ocrMatchedDate && (
                      <div className="inline-flex items-center gap-1.5 rounded-full bg-[#EAF3ED] px-2.5 py-1 text-xs font-semibold text-[#3B6849] dark:bg-[#23362B] dark:text-[#9FD0AE]">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>Expiry: {formatShortDate(ocrMatchedDate)}</span>
                      </div>
                    )}
                    {ocrMatchedQtyLabel && (
                      <div className="inline-flex items-center gap-1.5 rounded-full bg-[#E6F2F5] px-2.5 py-1 text-xs font-semibold text-[#236170] dark:bg-[#1D353C] dark:text-[#8CD4E6]">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>Qty: {ocrMatchedQtyLabel}</span>
                      </div>
                    )}
                  </div>

                  {ocrAlternatives.length > 0 && (
                    <div>
                      <p className="mb-1 text-xs text-[#5F6C7B] dark:text-[#9CA8A3]">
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
                            className={`rounded-full border px-2.5 py-1 text-xs font-medium transition-colors ${
                              expiryDate === alt
                                ? 'border-[#4A7C59] bg-[#EAF3ED] text-[#3B6849]'
                                : 'border-[#E6E4DD] bg-white text-[#1F2933] hover:bg-[#F3F1EB] dark:border-[#2E3A34] dark:bg-[#1B2320] dark:text-[#E2E8E5]'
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
                  <p className="font-medium text-[#5F6C7B] dark:text-[#9CA8A3]">
                    No clear date spotted — pick one below or try a closer photo.
                  </p>
                </div>
              )}

              {!isScanning && rawOcrText && (
                <div className="mt-1.5">
                  <button
                    type="button"
                    onClick={() => setShowRawText((s) => !s)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#4A7C59] dark:text-[#8EC89F]"
                  >
                    {showRawText ? (
                      <>
                        <ChevronUp className="h-3.5 w-3.5" /> Hide detected text
                      </>
                    ) : (
                      <>
                        <ChevronDown className="h-3.5 w-3.5" /> View detected text
                      </>
                    )}
                  </button>
                  {showRawText && (
                    <pre className="mt-1.5 max-h-28 overflow-auto whitespace-pre-wrap rounded-lg border border-[#E6E4DD] bg-white p-2 text-xs text-[#5F6C7B] dark:border-[#2E3A34] dark:bg-[#1B2320] dark:text-[#B5C0BB]">
                      {rawOcrText}
                    </pre>
                  )}
                </div>
              )}

              {!isScanning && ocrError && (
                <p className="text-sm text-[#A63A3A] dark:text-[#F49C9C]">{ocrError}</p>
              )}
            </div>
          </div>
        )}
      </section>

      {/* One-Tap Presets */}
      <section>
        <h2 className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-[#5F6C7B] dark:text-[#9CA8A3]">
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
                <span className="text-2xl leading-none">{preset.emoji}</span>
                <span className="line-clamp-1 text-xs font-medium">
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
              className="text-sm font-medium text-[#5F6C7B] dark:text-[#9CA8A3]"
            >
              Item name &amp; icon
            </label>
            <span className="text-xs text-[#4A7C59] dark:text-[#8EC89F]">
              Tap icon to change
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setIconPickerOpen((prev) => !prev)}
              aria-label="Choose item icon or photo"
              className="relative flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#D8E5DC] bg-[#F3F8F4] text-2xl transition-colors hover:border-[#4A7C59] dark:border-[#32473B] dark:bg-[#233229]"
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
              className="h-12 w-full rounded-xl border border-[#E6E4DD] bg-[#FAF9F6] px-3.5 text-base text-[#1F2933] placeholder:text-[#9AA5B1] focus:border-[#4A7C59] focus:bg-white focus:outline-none dark:border-[#2E3A34] dark:bg-[#141A18] dark:text-[#F1F5F3] dark:focus:bg-[#1B2320]"
            />
          </div>

          {iconPickerOpen && (
            <div className="mt-2.5 rounded-2xl border border-[#E2ECE5] bg-[#F8FBF9] p-3 dark:border-[#2E3C34] dark:bg-[#141A18]">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-xs font-semibold text-[#1F2933] dark:text-[#F1F5F3]">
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
                      className="inline-flex items-center gap-1 rounded-full bg-[#FDECEC] px-2.5 py-1 text-xs font-medium text-[#A63A3A]"
                    >
                      <X className="h-3.5 w-3.5" /> Remove
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => itemPhotoInputRef.current?.click()}
                    className="inline-flex items-center gap-1 rounded-full bg-[#4A7C59] px-2.5 py-1 text-xs font-medium text-white"
                  >
                    <ImagePlus className="h-3.5 w-3.5" /> Upload Photo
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
                        : 'bg-white hover:bg-[#EAF3ED] dark:bg-[#1B2320] dark:hover:bg-[#24322B]'
                    }`}
                  >
                    {choice}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Quantity / Weight / Pack / Box */}
        <div>
          <label
            htmlFor="item-quantity"
            className="mb-1.5 block text-sm font-medium text-[#5F6C7B] dark:text-[#9CA8A3]"
          >
            Quantity (count / kg / pack / box)
          </label>
          <div className="grid grid-cols-[auto_1fr_auto_1.2fr] gap-2">
            <button
              type="button"
              onClick={() => adjustQuantity(-1)}
              aria-label="Decrease quantity"
              className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#E6E4DD] bg-[#FAF9F6] text-[#1F2933] hover:bg-[#EFECE4] dark:border-[#2E3A34] dark:bg-[#141A18] dark:text-[#F1F5F3]"
            >
              <Minus className="h-4 w-4" />
            </button>
            <input
              id="item-quantity"
              type="number"
              min={0.1}
              step="any"
              inputMode="decimal"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              placeholder="1"
              className="h-11 w-full rounded-xl border border-[#E6E4DD] bg-[#FAF9F6] px-2 text-center text-base font-semibold text-[#1F2933] focus:border-[#4A7C59] focus:bg-white focus:outline-none dark:border-[#2E3A34] dark:bg-[#141A18] dark:text-[#F1F5F3]"
            />
            <button
              type="button"
              onClick={() => adjustQuantity(1)}
              aria-label="Increase quantity"
              className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#E6E4DD] bg-[#FAF9F6] text-[#1F2933] hover:bg-[#EFECE4] dark:border-[#2E3A34] dark:bg-[#141A18] dark:text-[#F1F5F3]"
            >
              <Plus className="h-4 w-4" />
            </button>
            <select
              aria-label="Quantity unit"
              value={unit}
              onChange={(e) => setUnit(e.target.value as QuantityUnit)}
              className="h-11 w-full rounded-xl border border-[#E6E4DD] bg-[#FAF9F6] px-2.5 text-sm font-medium text-[#1F2933] focus:border-[#4A7C59] focus:bg-white focus:outline-none dark:border-[#2E3A34] dark:bg-[#141A18] dark:text-[#F1F5F3]"
            >
              {QUANTITY_UNITS.map((u) => (
                <option key={u.value} value={u.value}>
                  {u.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Storage Zone */}
        <div>
          <span className="mb-1.5 block text-sm font-medium text-[#5F6C7B] dark:text-[#9CA8A3]">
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
                  className={`rounded-xl border py-2.5 text-sm font-medium transition-colors ${
                    active
                      ? 'border-[#4A7C59] bg-[#EAF3ED] text-[#3B6849] dark:bg-[#23362B] dark:text-[#9FD0AE]'
                      : 'border-[#E6E4DD] bg-[#FAF9F6] text-[#5F6C7B] hover:text-[#1F2933] dark:border-[#2E3A34] dark:bg-[#141A18] dark:text-[#9CA8A3]'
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
            className="mb-1.5 block text-sm font-medium text-[#5F6C7B] dark:text-[#9CA8A3]"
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
            className="h-11 w-full rounded-xl border border-[#E6E4DD] bg-[#FAF9F6] px-3 text-base text-[#1F2933] focus:border-[#4A7C59] focus:bg-white focus:outline-none dark:border-[#2E3A34] dark:bg-[#141A18] dark:text-[#F1F5F3]"
          />
          <div className="mt-2 flex flex-wrap gap-1.5">
            {QUICK_DAY_CHIPS.map((days) => (
              <button
                key={days}
                type="button"
                onClick={() => handleQuickDays(days)}
                className="rounded-full border border-[#E6E4DD] bg-[#FAF9F6] px-3 py-1 text-xs font-medium text-[#5F6C7B] transition-colors hover:border-[#4A7C59] hover:text-[#4A7C59] dark:border-[#2E3A34] dark:bg-[#141A18] dark:text-[#B5C0BB]"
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
              className="mb-1.5 block text-sm font-medium text-[#5F6C7B] dark:text-[#9CA8A3]"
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
              className="h-11 w-full rounded-xl border border-[#E6E4DD] bg-[#FAF9F6] px-3 text-base text-[#1F2933] placeholder:text-[#9AA5B1] focus:border-[#4A7C59] focus:bg-white focus:outline-none dark:border-[#2E3A34] dark:bg-[#141A18] dark:text-[#F1F5F3]"
            />
          </div>
          <div>
            <label
              htmlFor="item-notes"
              className="mb-1.5 block text-sm font-medium text-[#5F6C7B] dark:text-[#9CA8A3]"
            >
              Notes
            </label>
            <input
              id="item-notes"
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g., Top shelf"
              className="h-11 w-full rounded-xl border border-[#E6E4DD] bg-[#FAF9F6] px-3 text-base text-[#1F2933] placeholder:text-[#9AA5B1] focus:border-[#4A7C59] focus:bg-white focus:outline-none dark:border-[#2E3A34] dark:bg-[#141A18] dark:text-[#F1F5F3]"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={!name.trim() || !expiryDate}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#4A7C59] py-3.5 text-base font-semibold text-white shadow-sm transition-all hover:bg-[#3F6B4C] active:scale-[0.99] disabled:opacity-45"
        >
          <Plus className="h-5 w-5" />
          Save Item
        </button>
      </form>
    </div>
  )
}
