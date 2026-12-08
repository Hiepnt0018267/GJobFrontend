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

// ─── Concurrency & Multi-tab Queue ────────────────────────────────────────────
let isRefreshing = false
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

if (typeof window !== 'undefined') {
  subscribeAuthSync((msg) => {
    if (msg.type === 'AUTH_REFRESHING') {
      isRefreshing = true
    } else if (msg.type === 'AUTH_REFRESH_SUCCESS') {
      isRefreshing = false
      tokenStorage.saveTokens(msg.accessToken, msg.refreshToken)
      processQueue(null, msg.accessToken)
    } else if (msg.type === 'AUTH_LOGOUT') {
      isRefreshing = false
      tokenStorage.remove()
      processQueue(new Error('User session ended in another tab'), null)
    }
  })
}

// ─── Request interceptor: attach Bearer token ─────────────────────────────────
api.interceptors.request.use((config) => {
  if (typeof FormData !== 'undefined' && config.data instanceof FormData) {
    // Let the browser generate the multipart boundary; the JSON default is invalid for file uploads.
    config.headers.setContentType(false)
  }
  const token = tokenStorage.get()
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
      tokenStorage.remove()
      broadcastAuthEvent({ type: 'AUTH_LOGOUT' })
      return Promise.reject(error)
    }

    // If already retried once and still got 401, stop to avoid infinite loop
    if (originalRequest._retry) {
      tokenStorage.remove()
      broadcastAuthEvent({ type: 'AUTH_LOGOUT' })
      return Promise.reject(error)
    }

    const refreshToken = tokenStorage.getRefreshToken()
    if (!refreshToken) {
      tokenStorage.remove()
      return Promise.reject(error)
    }

    if (isRefreshing) {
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

    originalRequest._retry = true
    isRefreshing = true
    broadcastAuthEvent({ type: 'AUTH_REFRESHING' })

    try {
      const response = await refreshClient.post<{
        access_token: string
        refresh_token: string
        token_type: string
      }>('/api/v1/auth/refresh', {
        refresh_token: refreshToken,
      })

      const { access_token, refresh_token } = response.data
      tokenStorage.saveTokens(access_token, refresh_token)
      broadcastAuthEvent({
        type: 'AUTH_REFRESH_SUCCESS',
        accessToken: access_token,
        refreshToken: refresh_token,
      })

      originalRequest.headers.Authorization = `Bearer ${access_token}`
      processQueue(null, access_token)

      return api(originalRequest)
    } catch (refreshError) {
      tokenStorage.remove()
      broadcastAuthEvent({ type: 'AUTH_LOGOUT' })
      processQueue(refreshError, null)
      return Promise.reject(refreshError)
    } finally {
      isRefreshing = false
    }
  },
)

export default api
