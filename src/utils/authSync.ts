export type AuthSyncMessage =
  | { type: 'AUTH_REFRESHING' }
  | { type: 'AUTH_REFRESH_SUCCESS'; accessToken: string; refreshToken: string }
  | { type: 'AUTH_LOGOUT' }

const CHANNEL_NAME = 'gjob_auth_sync'

let channel: BroadcastChannel | null = null
const localListeners = new Set<(msg: AuthSyncMessage) => void>()

function getChannel(): BroadcastChannel | null {
  if (typeof window === 'undefined') return null
  if (!('BroadcastChannel' in window)) return null
  if (!channel) {
    channel = new BroadcastChannel(CHANNEL_NAME)
  }
  return channel
}

export function broadcastAuthEvent(message: AuthSyncMessage): void {
  // Notify same-tab subscribers (BroadcastChannel does not deliver back to the sender instance)
  for (const listener of Array.from(localListeners)) {
    try {
      listener(message)
    } catch {
      // Never let one subscriber break others
    }
  }

  try {
    const ch = getChannel()
    if (ch) {
      ch.postMessage(message)
    }
  } catch {
    // Ignore broadcast errors in unsupported environments
  }
}

export function subscribeAuthSync(handler: (msg: AuthSyncMessage) => void): () => void {
  localListeners.add(handler)
  const ch = getChannel()
  if (!ch) {
    return () => {
      localListeners.delete(handler)
    }
  }

  const onMessage = (event: MessageEvent) => {
    if (event.data && typeof event.data === 'object' && 'type' in event.data) {
      handler(event.data as AuthSyncMessage)
    }
  }

  ch.addEventListener('message', onMessage)
  return () => {
    localListeners.delete(handler)
    ch.removeEventListener('message', onMessage)
  }
}
