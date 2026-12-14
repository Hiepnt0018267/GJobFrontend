import { createContext, useEffect, useState, useCallback } from 'react'
import type { ReactNode } from 'react'
import { authService } from '../services/authService'
import { userService } from '../services/userService'
import { tokenStorage } from '../services/api'
import { broadcastAuthEvent, subscribeAuthSync } from '../utils/authSync'
import type {
  AuthContextType,
  RegisterRequest,
  RegisterResponse,
  UpdateProfileRequest,
  User,
  LoginResponse,
} from '../types/auth'

// ─── Context ──────────────────────────────────────────────────────────────────
const AuthContext = createContext<AuthContextType | null>(null)

// ─── Provider ─────────────────────────────────────────────────────────────────
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [token, setToken] = useState<string | null>(tokenStorage.get())
  const [loading, setLoading] = useState(true)

  // ── Auth restoration on page load / reload ───────────────────────────────
  useEffect(() => {
    const savedToken = tokenStorage.get()

    // Wrap in a Promise so setState is never called synchronously in the effect body
    const restore = savedToken
      ? authService
          .getMe()
          .then((me) => {
            setUser(me)
            setToken(tokenStorage.get())
          })
          .catch(() => {
            tokenStorage.remove()
            setUser(null)
            setToken(null)
          })
      : Promise.resolve()

    restore.finally(() => {
      setLoading(false)
    })
  }, [])

  // ── Multi-tab & same-tab auth synchronization ─────────────────────────────
  useEffect(() => {
    const unsubscribe = subscribeAuthSync((msg) => {
      if (msg.type === 'AUTH_LOGOUT') {
        setUser(null)
        setToken(null)
      } else if (msg.type === 'AUTH_REFRESH_SUCCESS') {
        setToken(msg.accessToken)
      }
    })
    const onStorage = (event: StorageEvent) => {
      if (event.key === 'gjob_token' && event.newValue === null) {
        setUser(null)
        setToken(null)
      } else if (event.key === 'gjob_token' && typeof event.newValue === 'string') {
        setToken(event.newValue)
      }
    }
    window.addEventListener('storage', onStorage)
    return () => {
      unsubscribe()
      window.removeEventListener('storage', onStorage)
    }
  }, [])

  // ── login ─────────────────────────────────────────────────────────────────
  const login = useCallback(async (email: string, password: string) => {
    const res = await authService.login({ email, password })
    tokenStorage.saveTokens(res.access_token, res.refresh_token)
    setToken(res.access_token)
    setUser(res.user)
  }, [])

  // ── register ──────────────────────────────────────────────────────────────
  const register = useCallback(
    async (data: RegisterRequest): Promise<RegisterResponse> => {
      return authService.register(data)
    },
    [],
  )

  // ── logout ────────────────────────────────────────────────────────────────
  const logout = useCallback(() => {
    tokenStorage.remove()
    broadcastAuthEvent({ type: 'AUTH_LOGOUT' })
    setUser(null)
    setToken(null)
  }, [])

  // ── updateUser ─────────────────────────────────────────
  const updateUser = useCallback(async (data: UpdateProfileRequest): Promise<void> => {
    const updated = await userService.updateCurrentUser(data)
    setUser(updated)
  }, [])

  const updateAuthenticatedUser = useCallback((data: Partial<User>) => {
    setUser((current) => current ? { ...current, ...data } : current)
  }, [])

  const acceptAuthSession = useCallback((response: LoginResponse) => {
    tokenStorage.saveTokens(response.access_token, response.refresh_token)
    setToken(response.access_token)
    setUser(response.user)
  }, [])

  const value: AuthContextType = {
    user,
    token,
    isAuthenticated: !!user,
    loading,
    login,
    register,
    logout,
    updateUser,
    updateAuthenticatedUser,
    acceptAuthSession,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

// ─── Raw context export for hook ──────────────────────────────────────────────
export { AuthContext }
