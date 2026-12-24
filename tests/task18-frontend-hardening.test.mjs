import assert from 'node:assert/strict'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { after, before, test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'

const srcRoot = fileURLToPath(new URL('../src', import.meta.url))
const viteConfigSource = readFileSync(new URL('../vite.config.ts', import.meta.url), 'utf8')

let server
let apiError

function collectSourceFiles(dir) {
  const results = []
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry)
    const st = statSync(full)
    if (st.isDirectory()) results.push(...collectSourceFiles(full))
    else if (full.endsWith('.ts') || full.endsWith('.tsx')) results.push(full)
  }
  return results
}

function makeAxiosError({ status, data, code, headers } = {}) {
  const err = new Error('Request failed')
  err.isAxiosError = true
  if (code) err.code = code
  if (status !== undefined) {
    err.response = {
      status,
      data: data ?? {},
      headers: headers ?? {},
    }
  }
  return err
}

before(async () => {
  server = await createServer({
    server: { middlewareMode: true, hmr: false },
    appType: 'custom',
    logLevel: 'error',
  })
  apiError = await server.ssrLoadModule('/src/utils/apiError.ts')
})

after(async () => {
  await server?.close()
})

test('normalizeApiError handles network errors, plain details, structured DomainErrors, and 429 Retry-After', () => {
  const plainErr = new Error('boom')
  assert.equal(apiError.normalizeApiError(plainErr).isAxios, false)

  const netErr = makeAxiosError({})
  assert.equal(apiError.normalizeApiError(netErr).isNetworkError, true)
  assert.equal(
    apiError.getApiErrorMessage(netErr, 'Fallback'),
    'Không thể kết nối tới máy chủ. Vui lòng thử lại.',
  )

  const featureErr = makeAxiosError({
    status: 403,
    data: {
      detail: {
        code: 'FEATURE_NOT_INCLUDED',
        feature: 'TALENT_SEARCH_CONNECT',
        message: 'Tính năng này không có trong gói hiện tại.',
      },
    },
  })
  assert.equal(apiError.isFeatureNotIncludedError(featureErr, 'TALENT_SEARCH_CONNECT'), true)
  assert.equal(apiError.isFeatureNotIncludedError(featureErr, 'AI_CANDIDATE_RANKING'), false)

  const rateErr = makeAxiosError({
    status: 429,
    headers: { 'retry-after': '25' },
    data: {
      detail: {
        code: 'RATE_LIMITED',
        message: 'Bạn đang thao tác quá nhanh.',
        retry_after_seconds: 25,
      },
    },
  })
  const normRate = apiError.normalizeApiError(rateErr)
  assert.equal(normRate.status, 429)
  assert.equal(normRate.code, 'RATE_LIMITED')
  assert.equal(normRate.retryAfterSeconds, 25)
  assert.equal(apiError.recruiterJobErrorMessage(rateErr), 'Bạn đang thao tác quá nhanh.')
  assert.deepEqual(apiError.cvExtractionError(rateErr), {
    kind: 'rate-limit',
    message: 'Bạn đang thao tác quá nhanh.',
  })
})

test('no wildcard namespace imports from lucide-react exist anywhere in src/', () => {
  const offenders = []
  for (const file of collectSourceFiles(srcRoot)) {
    const content = readFileSync(file, 'utf8')
    if (/import\s+\*\s+as\s+\w+\s+from\s+['"]lucide-react['"]/.test(content)) {
      offenders.push(file)
    }
  }
  assert.deepEqual(offenders, [])
})

test('vite.config.ts defines Rolldown vendor code-splitting groups without adding unapproved packages', () => {
  assert.match(viteConfigSource, /rolldownOptions/)
  assert.match(viteConfigSource, /codeSplitting/)
  assert.match(viteConfigSource, /react-vendor/)
  assert.match(viteConfigSource, /icons-vendor/)

  const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'))
  assert.equal('@tanstack/react-query' in (pkg.dependencies ?? {}), false)
})
