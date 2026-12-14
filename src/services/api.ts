import axios from 'axios'
import { broadcastAuthEvent, subscribeAuthSync } from '../utils/authSync'
import { notifyDataRefresh } from '../utils/dataRefresh'

declare module 'axios' {
  export interface AxiosRequestConfig {
    gjobSkipDataRefresh?: boolean
    _retry?: boolean
  }
}

const BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000'
export const resolveApiAssetUrl = (url: string | null | undefined): string | undefined => !url ? undefined : url.startsWith('/') ? `${BASE_URL}${url}` : url

const TOKEN_KEY = 'gjob_token'
const REFRESH_TOKEN_KEY = 'gjob_refresh_token'

// ─── Token helpers ────────────────────────────────────────────────────────────
export const tokenStorage = {
  get: (): string | null => localStorage.getItem(TOKEN_KEY),
  save: (token: string): void => localStorage.setItem(TOKEN_KEY, token),
  getRefreshToken: (): string | null => localStorage.getItem(REFRESH_TOKEN_KEY),
  saveRefreshToken: (token: string): void => localStorage.setItem(REFRESH_TOKEN_KEY, token),
  saveTokens: (accessToken: string, refreshToken?: string | null): void => {
    localStorage.setItem(TOKEN_KEY, accessToken)
    if (refreshToken) {
      localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken)
    }
  },
  remove: (): void => {
    localStorage.removeItem(TOKEN_KEY)
    localStorage.removeItem(REFRESH_TOKEN_KEY)
  },
}

// ─── Refresh axios client (bypasses interceptor recursion) ─────────────────────
const refreshClient = axios.create({
  baseURL: BASE_URL,
  headers: { 'Content-Type': 'application/json' },
  timeout: 10_000,
})

// ─── Axios main instance ───────────────────────────────────────────────────────
const api = axios.create({
  baseURL: BASE_URL,
  headers: { 'Content-Type': 'application/json' },
  timeout: 10_000,
})

// ─── JWT Expiry & Proactive Refresh Helpers ───────────────────────────────────
const AUTH_REFRESH_LOCK_NAME = 'gjob_auth_refresh'
const PROACTIVE_REFRESH_BUFFER_SECONDS = 120
const CROSS_TAB_REFRESH_TIMEOUT_MS = 12_000

export function isTokenExpiringSoon(
  token: string,
  bufferSeconds = PROACTIVE_REFRESH_BUFFER_SECONDS,
): boolean {
  try {
    const parts = token.split('.')
    if (parts.length !== 3) return false
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/')
    const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4)
    const decoded = atob(padded)
    const payload = JSON.parse(decoded) as { exp?: unknown }
    if (typeof payload.exp !== 'number') return false
    const nowSeconds = Math.floor(Date.now() / 1000)
    return payload.exp - nowSeconds <= bufferSeconds
  } catch {
    return false
  }
}

function isPublicAuthEndpoint(url: string): boolean {
  return (
    url.includes('/auth/login') ||
    url.includes('/auth/register') ||
    url.includes('/auth/refresh') ||
    url.includes('/auth/forgot-password') ||
    url.includes('/auth/reset-password') ||
    url.includes('/auth/verify-email') ||
    url.includes('/auth/google')
  )
}

// ─── Concurrency & Multi-tab Queue ────────────────────────────────────────────
let isRefreshing = false
let refreshPromise: Promise<string> | null = null
let crossTabRefreshTimer: number | null = null
let failedQueue: Array<{
  resolve: (token: string) => void
  reject: (err: unknown) => void
}> = []

const processQueue = (error: unknown, token: string | null = null) => {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error)
    } else if (token) {
      prom.resolve(token)
    }
  })
  failedQueue = []
}

const clearCrossTabRefreshTimer = () => {
  if (crossTabRefreshTimer !== null && typeof window !== 'undefined') {
    window.clearTimeout(crossTabRefreshTimer)
    crossTabRefreshTimer = null
  }
}

const armCrossTabRefreshTimer = () => {
  clearCrossTabRefreshTimer()
  if (typeof window === 'undefined') return
  crossTabRefreshTimer = window.setTimeout(() => {
    crossTabRefreshTimer = null
    if (!isRefreshing || refreshPromise) return
    isRefreshing = false
    const latestToken = tokenStorage.get()
    if (latestToken && !isTokenExpiringSoon(latestToken, 0)) {
      processQueue(null, latestToken)
    } else {
      processQueue(new Error('Token refresh timed out in sibling tab'), null)
    }
  }, CROSS_TAB_REFRESH_TIMEOUT_MS)
}

const clearSessionAndNotify = () => {
  clearCrossTabRefreshTimer()
  isRefreshing = false
  tokenStorage.remove()
  broadcastAuthEvent({ type: 'AUTH_LOGOUT' })
}

async function runWithCrossTabLock<T>(task: () => Promise<T>): Promise<T> {
  if (
    typeof navigator !== 'undefined' &&
    'locks' in navigator &&
    navigator.locks &&
    typeof navigator.locks.request === 'function'
  ) {
    return navigator.locks.request(AUTH_REFRESH_LOCK_NAME, task)
  }
  return task()
}

function executeRefresh(triggerAccessToken?: string | null): Promise<string> {
  if (refreshPromise) return refreshPromise

  refreshPromise = (async () => {
    isRefreshing = true
    clearCrossTabRefreshTimer()
    try {
      return await runWithCrossTabLock(async () => {
        // Re-check storage inside the lock: another tab may have just completed rotation.
        const currentAccess = tokenStorage.get()
        if (
          currentAccess &&
          currentAccess !== triggerAccessToken &&
          !isTokenExpiringSoon(currentAccess)
        ) {
          processQueue(null, currentAccess)
          return currentAccess
        }

        const currentRefresh = tokenStorage.getRefreshToken()
        if (!currentRefresh) {
          const missingErr = new Error('Missing refresh token')
          tokenStorage.remove()
          processQueue(missingErr, null)
          broadcastAuthEvent({ type: 'AUTH_LOGOUT' })
          throw missingErr
        }

        broadcastAuthEvent({ type: 'AUTH_REFRESHING' })

        try {
          const response = await refreshClient.post<{
            access_token: string
            refresh_token: string
            token_type: string
          }>('/api/v1/auth/refresh', {
            refresh_token: currentRefresh,
          })

          const { access_token, refresh_token } = response.data
          tokenStorage.saveTokens(access_token, refresh_token)
          processQueue(null, access_token)
          broadcastAuthEvent({
            type: 'AUTH_REFRESH_SUCCESS',
            accessToken: access_token,
            refreshToken: refresh_token,
          })
          return access_token
        } catch (refreshError) {
          const status = axios.isAxiosError(refreshError) ? refreshError.response?.status : undefined
          if (status === 401 || status === 403) {
            tokenStorage.remove()
            processQueue(refreshError, null)
            broadcastAuthEvent({ type: 'AUTH_LOGOUT' })
          } else {
            processQueue(refreshError, null)
          }
          throw refreshError
        }
      })
    } finally {
      isRefreshing = false
      refreshPromise = null
      clearCrossTabRefreshTimer()
    }
  })()

  return refreshPromise
}

if (typeof window !== 'undefined') {
  subscribeAuthSync((msg) => {
    if (msg.type === 'AUTH_REFRESHING') {
      if (!refreshPromise) {
        isRefreshing = true
        armCrossTabRefreshTimer()
      }
    } else if (msg.type === 'AUTH_REFRESH_SUCCESS') {
      clearCrossTabRefreshTimer()
      isRefreshing = false
      tokenStorage.saveTokens(msg.accessToken, msg.refreshToken)
      processQueue(null, msg.accessToken)
    } else if (msg.type === 'AUTH_LOGOUT') {
      clearCrossTabRefreshTimer()
      isRefreshing = false
      tokenStorage.remove()
      processQueue(new Error('User session ended in another tab'), null)
    }
  })
}

// ─── Request interceptor: proactive refresh + attach Bearer token ─────────────
api.interceptors.request.use(async (config) => {
  if (typeof FormData !== 'undefined' && config.data instanceof FormData) {
    // Let the browser generate the multipart boundary; the JSON default is invalid for file uploads.
    config.headers.setContentType(false)
  }

  const requestUrl = config.url ?? ''
  let token = tokenStorage.get()
  if (
    token &&
    !config._retry &&
    !isPublicAuthEndpoint(requestUrl) &&
    isTokenExpiringSoon(token) &&
    tokenStorage.getRefreshToken()
  ) {
    try {
      token = await executeRefresh(token)
    } catch {
      // Re-read storage: cleared on 401/403 logout, preserved on transient network error.
      token = tokenStorage.get()
    }
  }

  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// ─── Response interceptor: Silent Refresh on 401 ──────────────────────────────
api.interceptors.response.use(
  (response) => {
    const method = response.config.method?.toLowerCase()
    if (!response.config.gjobSkipDataRefresh && (method === 'post' || method === 'put' || method === 'patch' || method === 'delete')) notifyDataRefresh()
    return response
  },
  async (error) => {
    const originalRequest = error.config
    if (!axios.isAxiosError(error) || error.response?.status !== 401 || !originalRequest) {
      return Promise.reject(error)
    }

    const requestUrl = originalRequest.url ?? ''
    const isAuthEndpoint = requestUrl.includes('/auth/login') || requestUrl.includes('/auth/refresh')

    // If 401 happens on login or refresh itself, don't retry - clear and reject
    if (isAuthEndpoint) {
      clearSessionAndNotify()
      return Promise.reject(error)
    }

    // If already retried once and still got 401, stop to avoid infinite loop
    if (originalRequest._retry) {
      clearSessionAndNotify()
      return Promise.reject(error)
    }

    const refreshToken = tokenStorage.getRefreshToken()
    if (!refreshToken) {
      clearSessionAndNotify()
      return Promise.reject(error)
    }

    originalRequest._retry = true

    if (isRefreshing && !refreshPromise) {
      return new Promise<unknown>((resolve, reject) => {
        failedQueue.push({
          resolve: (token: string) => {
            originalRequest.headers.Authorization = `Bearer ${token}`
            resolve(api(originalRequest))
          },
          reject: (err) => {
            reject(err)
          },
        })
      })
    }

    try {
      const currentAuthHeader = originalRequest.headers?.Authorization
      const failedAccessToken =
        typeof currentAuthHeader === 'string' && currentAuthHeader.startsWith('Bearer ')
          ? currentAuthHeader.slice(7)
          : null
      const nextAccessToken = await executeRefresh(failedAccessToken)
      originalRequest.headers.Authorization = `Bearer ${nextAccessToken}`
      return api(originalRequest)
    } catch (refreshError) {
      return Promise.reject(refreshError)
    }
  },
)

export default api
