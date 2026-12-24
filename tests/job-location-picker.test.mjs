import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'

const locationInputSource = readFileSync(
  new URL('../src/components/job/VietnamLocationInput.tsx', import.meta.url),
  'utf8',
)
const jobSearchBarSource = readFileSync(
  new URL('../src/components/job/JobSearchBar.tsx', import.meta.url),
  'utf8',
)
const heroSource = readFileSync(
  new URL('../src/components/home/PersonalizedHomeHero.tsx', import.meta.url),
  'utf8',
)

test('VietnamLocationInput uses shared VIETNAM_PROVINCES, accent-insensitive search, and portal rendering', () => {
  assert.match(locationInputSource, /VIETNAM_PROVINCES, foldVietnamese/)
  assert.match(locationInputSource, /createPortal/)
  assert.match(locationInputSource, /Tìm tỉnh \/ thành phố\.\.\./)
  assert.match(locationInputSource, /Chọn tỉnh\/thành phố Việt Nam/)
  assert.match(locationInputSource, /role="listbox"/)
})

test('Candidate JobSearchBar and HomePage hero wire VietnamLocationInput', () => {
  assert.match(jobSearchBarSource, /<VietnamLocationInput/)
  assert.match(jobSearchBarSource, /onSelectProvince=/)
  assert.match(heroSource, /<VietnamLocationInput/)
  assert.match(heroSource, /variant="hero"/)
})
