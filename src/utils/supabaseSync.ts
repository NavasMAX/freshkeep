import { createClient, type RealtimeChannel, type SupabaseClient } from '@supabase/supabase-js'
import type { CloudSyncConfig, CloudSyncPayload } from '../types'

export const CLOUD_SYNC_CONFIG_KEY = 'freshkeep_cloud_sync_v1'
export const SUPABASE_TABLE = 'freshkeep_state'

export const SUPABASE_SETUP_SQL = `-- Run once in Supabase -> SQL Editor
create table if not exists public.freshkeep_state (
  kitchen_id text primary key,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.freshkeep_state enable row level security;

grant select, insert, update, delete on public.freshkeep_state to anon, authenticated;

create policy "Allow shared kitchen read/write"
  on public.freshkeep_state
  for all
  using (true)
  with check (true);

alter publication supabase_realtime add table public.freshkeep_state;`

export const DEFAULT_SUPABASE_URL = 'https://doofzhbxtdhrcxgljkqf.supabase.co'
export const DEFAULT_SUPABASE_ANON_KEY =
  'sb_publishable_93Otf9Al4kU7OEbUbROD8w_zw7uMUa9'

export function getDefaultCloudSyncConfig(): CloudSyncConfig {
  return {
    url: DEFAULT_SUPABASE_URL,
    anonKey: DEFAULT_SUPABASE_ANON_KEY,
    kitchenId: 'my-kitchen',
    enabled: true,
  }
}

export function isCloudConfigValid(config: CloudSyncConfig): boolean {
  return Boolean(
    config.enabled &&
      config.url.trim().startsWith('http') &&
      config.anonKey.trim().length > 10 &&
      config.kitchenId.trim().length > 0,
  )
}

let cachedClient: SupabaseClient | null = null
let cachedKey = ''

function getSupabaseClient(config: CloudSyncConfig): SupabaseClient {
  const url = config.url.trim().replace(/\/+$/, '')
  const anonKey = config.anonKey.trim()
  const key = `${url}|${anonKey}`
  if (cachedClient && cachedKey === key) return cachedClient

  cachedClient = createClient(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
  cachedKey = key
  return cachedClient
}

export async function pullCloudState(
  config: CloudSyncConfig,
): Promise<CloudSyncPayload | null> {
  const client = getSupabaseClient(config)
  const kitchenId = config.kitchenId.trim()

  const { data, error } = await client
    .from(SUPABASE_TABLE)
    .select('data, updated_at')
    .eq('kitchen_id', kitchenId)
    .maybeSingle()

  if (error) {
    throw new Error(error.message)
  }
  if (!data?.data) return null
  return data.data as CloudSyncPayload
}

export async function pushCloudState(
  config: CloudSyncConfig,
  payload: CloudSyncPayload,
): Promise<void> {
  const client = getSupabaseClient(config)
  const kitchenId = config.kitchenId.trim()

  const { error } = await client.from(SUPABASE_TABLE).upsert(
    {
      kitchen_id: kitchenId,
      data: payload,
      updated_at: payload.updatedAt,
    },
    { onConflict: 'kitchen_id' },
  )

  if (error) {
    throw new Error(error.message)
  }
}

export function subscribeToCloudState(
  config: CloudSyncConfig,
  onRemoteUpdate: (payload: CloudSyncPayload) => void,
): () => void {
  const client = getSupabaseClient(config)
  const kitchenId = config.kitchenId.trim()

  const channel: RealtimeChannel = client
    .channel(`freshkeep-${kitchenId}`)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: SUPABASE_TABLE,
        filter: `kitchen_id=eq.${kitchenId}`,
      },
      (change) => {
        const nextRow = change.new as { data?: CloudSyncPayload } | undefined
        if (nextRow?.data) {
          onRemoteUpdate(nextRow.data)
        }
      },
    )
    .subscribe()

  return () => {
    void client.removeChannel(channel)
  }
}
