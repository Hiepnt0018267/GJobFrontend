import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer } from 'vite'

let server
let waitRemainingTransition
let LucyAnalyzingCard

before(async () => {
  server = await createServer({
    server: { middlewareMode: true },
    appType: 'custom',
    logLevel: 'error',
  })
  const delayMod = await server.ssrLoadModule('/src/utils/aiTransitionDelay.ts')
  waitRemainingTransition = delayMod.waitRemainingTransition
  const cardMod = await server.ssrLoadModule('/src/components/brand/LucyAnalyzingCard.tsx')
  LucyAnalyzingCard = cardMod.default
})

after(async () => {
  await server?.close()
})

test('waitRemainingTransition holds at least the remaining minimum duration for fast requests', async () => {
  const startedAt = Date.now()
  await waitRemainingTransition(startedAt, 60)
  const elapsed = Date.now() - startedAt
  assert.ok(elapsed >= 45, `Expected elapsed >= 45ms, got ${elapsed}ms`)
})

test('waitRemainingTransition resolves immediately when real request already exceeded minimum duration', async () => {
  const startedAt = Date.now() - 500
  const checkStart = Date.now()
  await waitRemainingTransition(startedAt, 200)
  const extraWait = Date.now() - checkStart
  assert.ok(extraWait < 35, `Expected immediate resolution, waited ${extraWait}ms`)
})

test('waitRemainingTransition cancels immediately when AbortSignal aborts', async () => {
  const controller = new AbortController()
  const startedAt = Date.now()
  const promise = waitRemainingTransition(startedAt, 5000, controller.signal)
  setTimeout(() => controller.abort(), 20)
  await promise
  const elapsed = Date.now() - startedAt
  assert.ok(elapsed < 250, `Expected immediate abort cancellation, took ${elapsed}ms`)
})

test('LucyAnalyzingCard renders sparkle mascot, Lucy AI badge, selected CV pill, cancel action, and neutral truthful copy', () => {
  const html = renderToStaticMarkup(
    React.createElement(LucyAnalyzingCard, {
      cvTitle: 'CV-Flutter',
      onCancel() {},
    }),
  )
  assert.match(html, /lucy-sparkle\.webp/)
  assert.match(html, /Lucy AI/)
  assert.match(html, /CV-Flutter/)
  assert.match(html, /Chọn CV khác/)
  assert.match(html, /aria-busy="true"/)
  assert.match(html, /Đang tải gợi ý việc làm/)
  assert.match(html, /Đang đối chiếu hồ sơ với việc làm đang tuyển/)

  for (const forbidden of ['90%', 'cosine', 'AI chấm điểm', 'Ollama', 'BGE', 'Gemini']) {
    assert.equal(html.includes(forbidden), false, `Forbidden token leaked into LucyAnalyzingCard: ${forbidden}`)
  }
})
