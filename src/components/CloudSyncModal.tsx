import { useState } from 'react'
import {
  Check,
  Cloud,
  CloudOff,
  Copy,
  DownloadCloud,
  Loader2,
  UploadCloud,
  X,
} from 'lucide-react'
import type { CloudSyncConfig } from '../types'
import { SUPABASE_SETUP_SQL } from '../utils/supabaseSync'

export type SyncStatus = 'off' | 'syncing' | 'synced' | 'error'

interface CloudSyncModalProps {
  config: CloudSyncConfig
  status: SyncStatus
  statusMessage: string
  onSaveConfig: (config: CloudSyncConfig) => void
  onPullNow: () => void
  onPushNow: () => void
  onClose: () => void
}

export function CloudSyncModal({
  config,
  status,
  statusMessage,
  onSaveConfig,
  onPullNow,
  onPushNow,
  onClose,
}: CloudSyncModalProps) {
  const [draft, setDraft] = useState<CloudSyncConfig>({ ...config })
  const [copiedSql, setCopiedSql] = useState(false)
  const [showSql, setShowSql] = useState(false)

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault()
    onSaveConfig({
      url: draft.url.trim(),
      anonKey: draft.anonKey.trim(),
      kitchenId: draft.kitchenId.trim() || 'my-kitchen',
      enabled: draft.enabled,
    })
  }

  const handleCopySql = async () => {
    try {
      await navigator.clipboard.writeText(SUPABASE_SETUP_SQL)
      setCopiedSql(true)
      window.setTimeout(() => setCopiedSql(false), 2000)
    } catch {
      setShowSql(true)
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center overflow-y-auto bg-black/45 p-3 sm:items-center"
      role="dialog"
      aria-modal="true"
      aria-label="Cloud Sync Settings"
    >
      <div className="my-auto w-full max-w-md space-y-4 rounded-3xl border border-[#E6E4DD] bg-white p-5 shadow-2xl dark:border-[#2D3832] dark:bg-[#1B2320]">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            {status === 'off' ? (
              <CloudOff className="h-5 w-5 text-[#5F6C7B]" />
            ) : (
              <Cloud className="h-5 w-5 text-[#4A7C59]" />
            )}
            <h2 className="text-lg font-bold text-[#1F2933] dark:text-[#F1F5F3]">
              Centralized Cloud Sync
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close cloud sync settings"
            className="flex h-8 w-8 items-center justify-center rounded-full text-[#5F6C7B]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <p className="text-sm text-[#5F6C7B] dark:text-[#9CA8A3]">
          Connect a free Supabase project so every phone and computer shares the
          exact same pantry, shortage, grocery list, and daily Kerala menu in real time.
        </p>

        {/* Live Status Banner */}
        <div
          className={`flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold ${
            status === 'synced'
              ? 'bg-[#EAF3ED] text-[#3B6849] dark:bg-[#23362B] dark:text-[#9FD0AE]'
              : status === 'syncing'
                ? 'bg-[#E6F2F5] text-[#1E5F6E] dark:bg-[#1B3137] dark:text-[#8CD4E6]'
                : status === 'error'
                  ? 'bg-[#FDECEC] text-[#A63A3A] dark:bg-[#3D1D1D] dark:text-[#F49C9C]'
                  : 'bg-[#F2F3F5] text-[#5F6C7B] dark:bg-[#242E2A] dark:text-[#9CA8A3]'
          }`}
        >
          {status === 'syncing' && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
          <span>{statusMessage}</span>
        </div>

        <form onSubmit={handleSave} className="space-y-3">
          <label className="flex items-center justify-between rounded-xl border border-[#E6E4DD] bg-[#FAF9F6] px-3 py-2.5 text-sm font-medium text-[#1F2933] dark:border-[#2E3A34] dark:bg-[#141A18] dark:text-[#F1F5F3]">
            <span>Enable real-time Supabase sync</span>
            <input
              type="checkbox"
              checked={draft.enabled}
              onChange={(e) => setDraft({ ...draft, enabled: e.target.checked })}
              className="h-4 w-4 accent-[#4A7C59]"
            />
          </label>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#5F6C7B] dark:text-[#9CA8A3]">
              Supabase Project URL
            </label>
            <input
              type="url"
              value={draft.url}
              onChange={(e) => setDraft({ ...draft, url: e.target.value })}
              placeholder="https://xxxx.supabase.co"
              className="h-11 w-full rounded-xl border border-[#E6E4DD] bg-[#FAF9F6] px-3 text-sm text-[#1F2933] focus:border-[#4A7C59] focus:outline-none dark:border-[#2E3A34] dark:bg-[#141A18] dark:text-[#F1F5F3]"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#5F6C7B] dark:text-[#9CA8A3]">
              Supabase Anon / Publishable Key
            </label>
            <input
              type="password"
              value={draft.anonKey}
              onChange={(e) => setDraft({ ...draft, anonKey: e.target.value })}
              placeholder="eyJhbGciOi... or sb_publishable_..."
              className="h-11 w-full rounded-xl border border-[#E6E4DD] bg-[#FAF9F6] px-3 text-sm text-[#1F2933] focus:border-[#4A7C59] focus:outline-none dark:border-[#2E3A34] dark:bg-[#141A18] dark:text-[#F1F5F3]"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#5F6C7B] dark:text-[#9CA8A3]">
              Shared Kitchen ID (same on all devices)
            </label>
            <input
              type="text"
              value={draft.kitchenId}
              onChange={(e) => setDraft({ ...draft, kitchenId: e.target.value })}
              placeholder="my-kitchen"
              className="h-11 w-full rounded-xl border border-[#E6E4DD] bg-[#FAF9F6] px-3 text-sm text-[#1F2933] focus:border-[#4A7C59] focus:outline-none dark:border-[#2E3A34] dark:bg-[#141A18] dark:text-[#F1F5F3]"
            />
          </div>

          <button
            type="submit"
            className="w-full rounded-xl bg-[#4A7C59] py-2.5 text-sm font-semibold text-white hover:bg-[#3F6B4C]"
          >
            Save Sync Settings
          </button>
        </form>

        {/* Manual Sync Controls */}
        {config.enabled && (
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onPullNow}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#E6E4DD] bg-[#FAF9F6] py-2.5 text-xs font-semibold text-[#1F2933] dark:border-[#2E3A34] dark:bg-[#141A18] dark:text-[#F1F5F3]"
            >
              <DownloadCloud className="h-4 w-4 text-[#4A7C59]" />
              Pull Latest
            </button>
            <button
              type="button"
              onClick={onPushNow}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#E6E4DD] bg-[#FAF9F6] py-2.5 text-xs font-semibold text-[#1F2933] dark:border-[#2E3A34] dark:bg-[#141A18] dark:text-[#F1F5F3]"
            >
              <UploadCloud className="h-4 w-4 text-[#4A7C59]" />
              Push Now
            </button>
          </div>
        )}

        {/* SQL Setup Helper */}
        <div className="border-t border-[#F0EEE8] pt-3 dark:border-[#2A3530]">
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setShowSql((s) => !s)}
              className="text-xs font-semibold text-[#4A7C59] dark:text-[#8EC89F]"
            >
              {showSql ? 'Hide Supabase SQL setup' : 'Show 1-time Supabase SQL setup'}
            </button>
            <button
              type="button"
              onClick={handleCopySql}
              className="inline-flex items-center gap-1 rounded-full bg-[#EAF3ED] px-2.5 py-1 text-xs font-semibold text-[#3B6849] dark:bg-[#23362B] dark:text-[#9FD0AE]"
            >
              {copiedSql ? (
                <>
                  <Check className="h-3.5 w-3.5" /> Copied
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" /> Copy SQL
                </>
              )}
            </button>
          </div>

          {showSql && (
            <pre className="mt-2 max-h-40 overflow-auto whitespace-pre-wrap rounded-xl border border-[#E6E4DD] bg-[#FAF9F6] p-2.5 text-[11px] text-[#1F2933] dark:border-[#2E3A34] dark:bg-[#141A18] dark:text-[#C8D3CE]">
              {SUPABASE_SETUP_SQL}
            </pre>
          )}
        </div>
      </div>
    </div>
  )
}
