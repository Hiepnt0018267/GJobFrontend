export const DATA_REFRESH_EVENT = 'gjob:data-refresh'
const DATA_REFRESH_CHANNEL = 'gjob:data-refresh-channel'
const TAB_ORIGIN_ID =
  typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `tab-${Date.now()}-${Math.random().toString(36).slice(2)}`

type DataRefreshOptions = {
  local?: boolean
}

type DataRefreshMessage = {
  type: typeof DATA_REFRESH_EVENT
  origin: string
}

function isExternalRefreshMessage(data: unknown): boolean {
  if (data === DATA_REFRESH_EVENT) return true
  if (typeof data !== 'object' || data === null) return false
  const msg = data as Partial<DataRefreshMessage>
  return msg.type === DATA_REFRESH_EVENT && msg.origin !== TAB_ORIGIN_ID
}

/**
 * Broadcasts a completed data change to visible data screens and sibling tabs.
 * A future SSE client can call this same function for cross-user updates.
 */
export function notifyDataRefresh({ local = true }: DataRefreshOptions = {}): void {
  if (typeof window === 'undefined') return
  if (local) window.dispatchEvent(new Event(DATA_REFRESH_EVENT))

  if (typeof BroadcastChannel === 'undefined') return
  const channel = new BroadcastChannel(DATA_REFRESH_CHANNEL)
  const payload: DataRefreshMessage = { type: DATA_REFRESH_EVENT, origin: TAB_ORIGIN_ID }
  channel.postMessage(payload)
  channel.close()
}

/** Listens for mutations completed in another tab of the same GJob origin. */
export function subscribeToExternalDataRefresh(onRefresh: () => void): () => void {
  if (typeof BroadcastChannel === 'undefined') return () => undefined
  const channel = new BroadcastChannel(DATA_REFRESH_CHANNEL)
  channel.onmessage = (event: MessageEvent<unknown>) => {
    if (isExternalRefreshMessage(event.data)) onRefresh()
  }
  return () => channel.close()
}
