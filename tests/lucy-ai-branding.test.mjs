import assert from 'node:assert/strict'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { after, before, test } from 'node:test'
import { fileURLToPath } from 'node:url'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer } from 'vite'

let server
let LucyMascot
let LucyBrandBadge

function walkTsxFiles(dir) {
  const results = []
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry)
    const stat = statSync(full)
    if (stat.isDirectory()) {
      results.push(...walkTsxFiles(full))
    } else if (full.endsWith('.tsx') || full.endsWith('.ts')) {
      results.push(full)
    }
  }
  return results
}

before(async () => {
  server = await createServer({
    server: { middlewareMode: true },
    appType: 'custom',
    logLevel: 'error',
  })
  const mod = await server.ssrLoadModule('/src/components/brand/LucyMascot.tsx')
  LucyMascot = mod.LucyMascot
  LucyBrandBadge = mod.LucyBrandBadge
})

after(async () => {
  await server?.close()
})

test('LucyMascot renders both confident and sparkle variants with accessible attributes', () => {
  const confidentHtml = renderToStaticMarkup(
    React.createElement(LucyMascot, { variant: 'confident', size: 'xl' }),
  )
  assert.match(confidentHtml, /lucy-confident\.webp/)
  assert.match(confidentHtml, /aria-hidden="true"/)
  assert.match(confidentHtml, /alt=""/)

  const sparkleHtml = renderToStaticMarkup(
    React.createElement(LucyMascot, {
      variant: 'sparkle',
      size: 'lg',
      decorative: false,
      alt: 'Linh vật Lucy AI đang xử lý',
    }),
  )
  assert.match(sparkleHtml, /lucy-sparkle\.webp/)
  assert.doesNotMatch(sparkleHtml, /aria-hidden="true"/)
  assert.match(sparkleHtml, /alt="Linh vật Lucy AI đang xử lý"/)
})

test('LucyBrandBadge renders Lucy AI label in soft and solid tones', () => {
  const softHtml = renderToStaticMarkup(React.createElement(LucyBrandBadge, { size: 'sm', tone: 'soft' }))
  assert.match(softHtml, /Lucy AI/)
  assert.match(softHtml, /bg-teal-50/)

  const solidHtml = renderToStaticMarkup(React.createElement(LucyBrandBadge, { size: 'xs', tone: 'solid' }))
  assert.match(solidHtml, /Lucy AI/)
  assert.match(solidHtml, /bg-\[#15999B\]/)
})

test('Lucy AI mascot is strictly isolated to Candidate UI and never imported in Recruiter, Admin, or B2B matching screens', () => {
  const srcRoot = fileURLToPath(new URL('../src', import.meta.url))
  const restrictedDirs = [
    join(srcRoot, 'pages', 'recruiter'),
    join(srcRoot, 'components', 'recruiter'),
    join(srcRoot, 'pages', 'admin'),
    join(srcRoot, 'components', 'admin'),
    join(srcRoot, 'components', 'matching'),
  ]

  for (const dir of restrictedDirs) {
    for (const file of walkTsxFiles(dir)) {
      const content = readFileSync(file, 'utf8')
      assert.doesNotMatch(
        content,
        /LucyMascot|LucyBrandBadge|lucy-confident|lucy-sparkle/,
        `Unexpected Lucy AI mascot reference in restricted B2B/Admin file: ${file}`,
      )
    }
  }
})
