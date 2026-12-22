import assert from 'node:assert/strict'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

const srcRoot = fileURLToPath(new URL('../src', import.meta.url))
const cssSource = readFileSync(new URL('../src/index.css', import.meta.url), 'utf8')
const tiltCardSource = readFileSync(new URL('../src/components/motion/TiltCard.tsx', import.meta.url), 'utf8')
const scrollRevealSource = readFileSync(new URL('../src/components/motion/ScrollReveal.tsx', import.meta.url), 'utf8')
const marqueeSource = readFileSync(new URL('../src/components/home/CompanyMarquee.tsx', import.meta.url), 'utf8')
const headerSource = readFileSync(new URL('../src/components/layout/Header.tsx', import.meta.url), 'utf8')
const toastSource = readFileSync(new URL('../src/contexts/ToastContext.tsx', import.meta.url), 'utf8')
const recruiterAccountSource = readFileSync(new URL('../src/components/recruiter/layout/RecruiterAccountMenu.tsx', import.meta.url), 'utf8')
const recruiterDockSource = readFileSync(new URL('../src/components/recruiter/layout/RecruiterQuickDock.tsx', import.meta.url), 'utf8')
const recruiterPlansSource = readFileSync(new URL('../src/pages/recruiter/RecruiterPlansPage.tsx', import.meta.url), 'utf8')
const connectPageSource = readFileSync(new URL('../src/pages/connect/GJobConnectPage.tsx', import.meta.url), 'utf8')
const faqSource = readFileSync(new URL('../src/components/support/SupportFAQAccordion.tsx', import.meta.url), 'utf8')
const helpCenterSource = readFileSync(new URL('../src/pages/help/HelpCenterPage.tsx', import.meta.url), 'utf8')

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

test('no dead Tailwind animate-in utility classes remain anywhere in src/', () => {
  const offenders = []
  for (const file of collectSourceFiles(srcRoot)) {
    const text = readFileSync(file, 'utf8')
    if (/\banimate-in\b/.test(text)) {
      offenders.push(file)
    }
  }
  assert.deepEqual(offenders, [])
})

test('PageTransition keyframes settle at transform: none so fixed modals are never trapped', () => {
  for (const name of ['gjob-page-enter', 'gjob-candidate-page-enter', 'gjob-workspace-page-enter']) {
    const block = cssSource.slice(cssSource.indexOf(`@keyframes ${name}`)).split('}')[1]
    assert.match(block, /transform:\s*none/, `${name} must end at transform: none`)
  }
  assert.doesNotMatch(cssSource, /:where\(button, \[role='button'\], a\):not\(\[aria-disabled='true'\]\):not\(:disabled\):active/)
})

test('Candidate marquee, TiltCard, ScrollReveal, Header, and Accordions use clean GPU motion', () => {
  assert.match(cssSource, /@keyframes gjob-marquee[\s\S]*?-33\.333333%/)
  assert.match(marqueeSource, /\[\.\.\.companies, \.\.\.companies, \.\.\.companies\]/)
  assert.match(tiltCardSource, /requestAnimationFrame/)
  assert.match(tiltCardSource, /prefers-reduced-motion: reduce/)
  assert.doesNotMatch(tiltCardSource, /useState/)
  assert.match(scrollRevealSource, /transition-\[opacity,transform\]/)
  assert.doesNotMatch(headerSource, /backdrop-blur-2xl py-0\.5/)
  assert.match(headerSource, /motion-dropdown-left/)
  assert.match(faqSource, /motion-accordion-panel/)
  assert.match(helpCenterSource, /motion-accordion-panel/)
})

test('Toast, Recruiter upward popovers, and GJob Connect animations are directional and cohesive', () => {
  assert.match(toastSource, /motion-toast-enter/)
  assert.match(toastSource, /motion-toast-exit/)
  assert.match(recruiterAccountSource, /motion-dropdown-up/)
  assert.match(recruiterDockSource, /motion-dropdown-up/)
  assert.doesNotMatch(recruiterPlansSource, /cursor-default[\s\S]*?active:scale-\[0\.985\]/)
  assert.match(connectPageSource, /motion-message-enter/)
  assert.match(connectPageSource, /motion-dropdown-up/)
  assert.match(connectPageSource, /motion-popover-up/)
})
