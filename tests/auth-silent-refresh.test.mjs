import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'
import { createServer } from 'vite'

const apiSource = await readFile(new URL('../src/services/api.ts', import.meta.url), 'utf8')
const authSyncSource = await readFile(new URL('../src/utils/authSync.ts', import.meta.url), 'utf8')
const authContextSource = await readFile(new URL('../src/contexts/AuthContext.tsx', import.meta.url), 'utf8')
const authTypesSource = await readFile(new URL('../src/types/auth.ts', import.meta.url), 'utf8')

test('1. tokenStorage supports both access_token and refresh_token lifecycle', () => {
  assert.match(apiSource, /const TOKEN_KEY = 'gjob_token'/)
  assert.match(apiSource, /const REFRESH_TOKEN_KEY = 'gjob_refresh_token'/)
  assert.match(apiSource, /getRefreshToken:\s*\(\)/)
  assert.match(apiSource, /saveRefreshToken:\s*\(token:\s*string\)/)
  assert.match(apiSource, /saveTokens:/)
  assert.match(apiSource, /localStorage\.removeItem\(REFRESH_TOKEN_KEY\)/)
})

test('2. api.ts implements separate refresh client and concurrency queue to prevent duplicate refresh calls', () => {
  // Uses dedicated refresh client avoiding interceptor recursion
  assert.match(apiSource, /const refreshClient = axios\.create\(/)
  assert.match(apiSource, /let isRefreshing = false/)
  assert.match(apiSource, /let failedQueue:\s*Array<\{/)
  assert.match(apiSource, /processQueue\(/)

  // In 401 interceptor: handles refresh endpoint errors without infinite loops
  assert.match(apiSource, /isAuthEndpoint = requestUrl\.includes\('\/auth\/login'\) \|\| requestUrl\.includes\('\/auth\/refresh'\)/)
  assert.match(apiSource, /originalRequest\._retry/)
  assert.match(apiSource, /refreshClient\.post<\{[\s\S]*?\}>\('\/api\/v1\/auth\/refresh',/)
})

test('3. authSync.ts provides multi-tab synchronization via BroadcastChannel', () => {
  assert.match(authSyncSource, /const CHANNEL_NAME = 'gjob_auth_sync'/)
  assert.match(authSyncSource, /new BroadcastChannel\(CHANNEL_NAME\)/)
  assert.match(authSyncSource, /'AUTH_REFRESHING'/)
  assert.match(authSyncSource, /'AUTH_REFRESH_SUCCESS'/)
  assert.match(authSyncSource, /'AUTH_LOGOUT'/)
  assert.match(authSyncSource, /export function broadcastAuthEvent/)
  assert.match(authSyncSource, /export function subscribeAuthSync/)
})

test('4. api.ts integrates multi-tab synchronization to resolve queue when another tab refreshes', () => {
  assert.match(apiSource, /subscribeAuthSync\(\(msg\) => \{/)
  assert.match(apiSource, /msg\.type === 'AUTH_REFRESH_SUCCESS'/)
  assert.match(apiSource, /tokenStorage\.saveTokens\(msg\.accessToken,\s*msg\.refreshToken\)/)
  assert.match(apiSource, /processQueue\(null,\s*msg\.accessToken\)/)
  assert.match(apiSource, /msg\.type === 'AUTH_LOGOUT'/)
})

test('5. AuthContext.tsx persists refresh token and responds to cross-tab logout and refresh events', () => {
  assert.match(authContextSource, /subscribeAuthSync\(\(msg\) => \{/)
  assert.match(authContextSource, /tokenStorage\.saveTokens\(res\.access_token,\s*res\.refresh_token\)/)
  assert.match(authContextSource, /broadcastAuthEvent\(\{ type: 'AUTH_LOGOUT' \}\)/)
  assert.match(authContextSource, /tokenStorage\.saveTokens\(response\.access_token,\s*response\.refresh_token\)/)
})

test('6. auth.ts schemas mirror RefreshTokenResponse and optional refresh_token in LoginResponse', () => {
  assert.match(authTypesSource, /export interface RefreshTokenResponse \{/)
  assert.match(authTypesSource, /access_token:\s*string/)
  assert.match(authTypesSource, /refresh_token:\s*string/)
  assert.match(authTypesSource, /refresh_token\?:\s*string\s*\|\s*null/)
})

test('7. authSync notifies same-tab listeners immediately and api.ts performs proactive refresh with cross-tab lock', async () => {
  const server = await createServer({
    server: { middlewareMode: true, hmr: false },
    appType: 'custom',
    logLevel: 'error',
  })
  try {
    const authSync = await server.ssrLoadModule('/src/utils/authSync.ts')
    const apiModule = await server.ssrLoadModule('/src/services/api.ts')

    const received = []
    const unsub = authSync.subscribeAuthSync((msg) => received.push(msg))
    authSync.broadcastAuthEvent({ type: 'AUTH_LOGOUT' })
    unsub()
    assert.deepEqual(received, [{ type: 'AUTH_LOGOUT' }])

    const makeJwt = (exp) => {
      const encode = (obj) => Buffer.from(JSON.stringify(obj)).toString('base64url')
      return `${encode({ alg: 'HS256', typ: 'JWT' })}.${encode({ sub: 'u1', exp })}.sig`
    }
    const now = Math.floor(Date.now() / 1000)
    assert.equal(apiModule.isTokenExpiringSoon(makeJwt(now - 30)), true)
    assert.equal(apiModule.isTokenExpiringSoon(makeJwt(now + 60)), true)
    assert.equal(apiModule.isTokenExpiringSoon(makeJwt(now + 600)), false)
    assert.equal(apiModule.isTokenExpiringSoon('opaque-test-token'), false)
  } finally {
    await server.close()
  }

  assert.match(apiSource, /navigator\.locks\.request/)
  assert.match(apiSource, /isTokenExpiringSoon\(token\)/)
  assert.match(apiSource, /if \(!refreshToken\) \{\s*clearSessionAndNotify\(\)/)
  assert.match(apiSource, /originalRequest\._retry = true[\s\S]*?failedQueue\.push\(/)
  assert.match(authContextSource, /window\.addEventListener\('storage', onStorage\)/)
})
