import { useCallback, useEffect, useRef, useState } from 'react'
import { useAuth } from './useAuth'
import { useDataRefreshVersion } from './useDataRefreshVersion'
import { connectService } from '../services/connectService'
import {
  CONNECT_UPDATED_EVENT,
  getConnectActionableCount,
  isConnectPath,
  isConnectSoundEnabled,
} from '../utils/connectEvents'
import {
  enableNotificationSound,
  playConnectMessageSound,
  shouldPlayNotificationSound,
} from '../utils/notificationSound'

const POLL_INTERVAL_MS = 10_000

// Module-level deduplication so multiple components using the hook don't double-play sound
let lastSoundPlayedAt = 0

function playConnectSoundOnce() {
  const now = Date.now()
  if (now - lastSoundPlayedAt < 1500) return
  lastSoundPlayedAt = now
  playConnectMessageSound()
}

export function useConnectUnreadCount() {
  const { user, isAuthenticated } = useAuth()
  const refreshVersion = useDataRefreshVersion()
  const [counts, setCounts] = useState({ unreadCount: 0, pendingCount: 0 })
  const previousCountRef = useRef<number | null>(null)
  const previousUserIdRef = useRef<string | null>(null)

  const enabled = Boolean(
    isAuthenticated && user && (user.role === 'CANDIDATE' || user.role === 'RECRUITER'),
  )
  const role = user?.role
  const userId = user?.id ?? null

  // Unlock Web Audio on first user interaction so Connect message sound can play on any page
  useEffect(() => {
    if (!enabled) return
    const unlock = () => {
      void enableNotificationSound()
    }
    window.addEventListener('pointerdown', unlock, { passive: true, once: true })
    window.addEventListener('keydown', unlock, { passive: true, once: true })
    return () => {
      window.removeEventListener('pointerdown', unlock)
      window.removeEventListener('keydown', unlock)
    }
  }, [enabled])

  const fetchCounts = useCallback(
    async (signal?: AbortSignal) => {
      if (!enabled) return
      try {
        const res = await connectService.getUnreadCount(signal)
        const actionable = getConnectActionableCount(res.unread_count, res.pending_count, role)
        const prev = previousUserIdRef.current === userId ? previousCountRef.current : null
        previousUserIdRef.current = userId
        previousCountRef.current = actionable

        if (
          shouldPlayNotificationSound(prev, actionable) &&
          isConnectSoundEnabled() &&
          typeof window !== 'undefined' &&
          !isConnectPath(window.location.pathname)
        ) {
          playConnectSoundOnce()
        }

        setCounts({
          unreadCount: res.unread_count,
          pendingCount: res.pending_count,
        })
      } catch {
        // Ignore transient/aborted badge polling failures.
      }
    },
    [enabled, role, userId],
  )

  useEffect(() => {
    if (!enabled) {
      previousCountRef.current = null
      previousUserIdRef.current = null
      return
    }
    const controller = new AbortController()
    const initTimer = window.setTimeout(() => {
      void fetchCounts(controller.signal)
    }, 0)

    const pollTimer = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void fetchCounts()
      }
    }, POLL_INTERVAL_MS)

    const onUpdated = () => {
      void fetchCounts()
    }
    const onFocus = () => {
      if (document.visibilityState === 'visible') {
        void fetchCounts()
      }
    }

    window.addEventListener(CONNECT_UPDATED_EVENT, onUpdated)
    window.addEventListener('focus', onFocus)
    document.addEventListener('visibilitychange', onFocus)

    return () => {
      controller.abort()
      window.clearTimeout(initTimer)
      window.clearInterval(pollTimer)
      window.removeEventListener(CONNECT_UPDATED_EVENT, onUpdated)
      window.removeEventListener('focus', onFocus)
      document.removeEventListener('visibilitychange', onFocus)
    }
  }, [enabled, fetchCounts, refreshVersion, userId])

  return enabled ? counts : { unreadCount: 0, pendingCount: 0 }
}
