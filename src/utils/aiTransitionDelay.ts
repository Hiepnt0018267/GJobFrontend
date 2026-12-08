export const DEFAULT_AI_TRANSITION_MS = 1500
export const TEMPLATE_WIZARD_TRANSITION_MS = 1500

export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

/**
 * Ensures an intentional AI transition stays visible for at least `minDurationMs`
 * without adding extra delay when the real network request already exceeded that duration.
 * Resolves immediately on reduced-motion preference or AbortSignal cancellation.
 */
export function waitRemainingTransition(
  startedAtMs: number,
  minDurationMs: number = DEFAULT_AI_TRANSITION_MS,
  signal?: AbortSignal,
): Promise<void> {
  if (minDurationMs <= 0 || signal?.aborted || prefersReducedMotion()) {
    return Promise.resolve()
  }

  const remainingMs = minDurationMs - (Date.now() - startedAtMs)
  if (remainingMs <= 0) {
    return Promise.resolve()
  }

  return new Promise<void>((resolve) => {
    const onAbort = () => {
      clearTimeout(timer)
      resolve()
    }

    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort)
      resolve()
    }, remainingMs)

    signal?.addEventListener('abort', onAbort, { once: true })
  })
}
