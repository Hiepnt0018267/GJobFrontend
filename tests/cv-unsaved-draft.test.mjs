import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { after, before, test } from 'node:test'
import { createServer } from 'vite'

const mainLayoutSource = readFileSync(new URL('../src/layouts/MainLayout.tsx', import.meta.url), 'utf8')
const promptSource = readFileSync(new URL('../src/components/cv/UnsavedCVDraftPrompt.tsx', import.meta.url), 'utf8')
const createPageSource = readFileSync(new URL('../src/pages/candidate/CandidateCVCreatePage.tsx', import.meta.url), 'utf8')
const editPageSource = readFileSync(new URL('../src/pages/candidate/CandidateCVEditPage.tsx', import.meta.url), 'utf8')

let server
let draftUtils

function createMemoryStorage() {
  const store = new Map()
  return {
    getItem: (key) => (store.has(key) ? store.get(key) : null),
    setItem: (key, value) => { store.set(key, String(value)) },
    removeItem: (key) => { store.delete(key) },
    clear: () => { store.clear() },
  }
}

before(async () => {
  server = await createServer({
    server: { middlewareMode: true, hmr: false },
    appType: 'custom',
    logLevel: 'error',
  })
  draftUtils = await server.ssrLoadModule('/src/utils/cvLocalDraft.ts')
})

after(async () => {
  await server?.close()
})

function emptyContent() {
  return {
    title: '',
    template_id: 'tpl-1',
    personal_info: {},
    career_objective: '',
    educations: [],
    experiences: [],
    skills: [],
    projects: [],
    certificates: [],
    languages: [],
  }
}

test('calculateCVCompletion computes accurate progress from 0% to 100%', () => {
  assert.equal(draftUtils.calculateCVCompletion(emptyContent()), 0)

  const partial = {
    ...emptyContent(),
    personal_info: { full_name: 'Nguyen Van A', email: 'a@example.com' },
    career_objective: 'Mong muốn trở thành lập trình viên backend chuyên nghiệp.',
    skills: [{ name: 'Python', level: 'INTERMEDIATE' }],
  }
  assert.equal(draftUtils.calculateCVCompletion(partial), 50)

  const full = {
    ...partial,
    experiences: [{ company_name: 'GJob', position: 'Backend Engineer', is_current: true }],
    educations: [{ school_name: 'Đại học Bách Khoa', is_current: false }],
    projects: [{ name: 'GJob Connect', technologies: ['FastAPI'] }],
  }
  assert.equal(draftUtils.calculateCVCompletion(full), 100)
})

test('draft storage isolates per user, expires after 14 days, and tracks per-session dismissal', () => {
  const prevLocal = globalThis.localStorage
  const prevSession = globalThis.sessionStorage
  globalThis.localStorage = createMemoryStorage()
  globalThis.sessionStorage = createMemoryStorage()

  try {
    const now = Date.UTC(2026, 11, 21, 10, 0, 0)
    const updatedAt = new Date(now).toISOString()
    const sample = {
      version: 1,
      mode: 'create',
      cvId: null,
      templateId: 'tpl-1',
      templateName: 'Hiện đại',
      templateThumbnailUrl: '/uploads/thumb.png',
      content: { ...emptyContent(), title: 'CV Backend' },
      presentation: { templateId: 'tpl-1', locale: 'vi', templateConfigSnapshot: null, candidateOverrides: {} },
      completionPercent: 45,
      updatedAt,
    }

    draftUtils.saveCVLocalDraft('user-a', sample)
    assert.equal(draftUtils.readCVLocalDraft('user-b', now), null)
    assert.equal(draftUtils.readCVLocalDraft('user-a', now)?.content.title, 'CV Backend')

    // Dismissing hides current revision, but a newer save re-enables the prompt
    draftUtils.dismissCVDraftForSession('user-a', updatedAt)
    assert.equal(draftUtils.isCVDraftDismissed('user-a', updatedAt), true)
    const newerUpdatedAt = new Date(now + 60_000).toISOString()
    assert.equal(draftUtils.isCVDraftDismissed('user-a', newerUpdatedAt), false)

    // Expired drafts (> 14 days) are automatically evicted
    assert.equal(draftUtils.readCVLocalDraft('user-a', now + draftUtils.CV_DRAFT_TTL_MS + 1000), null)

    // Scoped clear only removes matching mode/cvId
    draftUtils.saveCVLocalDraft('user-a', sample)
    draftUtils.clearCVLocalDraft('user-a', { mode: 'edit', cvId: 'cv-99' })
    assert.ok(draftUtils.readCVLocalDraft('user-a', now))
    draftUtils.clearCVLocalDraft('user-a', { mode: 'create' })
    assert.equal(draftUtils.readCVLocalDraft('user-a', now), null)
  } finally {
    globalThis.localStorage = prevLocal
    globalThis.sessionStorage = prevSession
  }
})

test('resume paths, relative time labels, and Candidate-only MainLayout wiring are exact', () => {
  assert.equal(
    draftUtils.buildResumeDraftPath({ mode: 'create', cvId: null, templateId: 'tpl-1' }),
    '/candidate/cvs/create?templateId=tpl-1&resumeDraft=1',
  )
  assert.equal(
    draftUtils.buildResumeDraftPath({ mode: 'edit', cvId: 'cv-42', templateId: 'tpl-1' }),
    '/candidate/cvs/cv-42/edit?resumeDraft=1',
  )

  const base = Date.UTC(2026, 11, 21, 10, 0, 0)
  assert.equal(draftUtils.formatRelativeDraftTime(new Date(base - 20_000).toISOString(), base), 'Vừa xong')
  assert.equal(draftUtils.formatRelativeDraftTime(new Date(base - 5 * 60_000).toISOString(), base), '5 phút trước')
  assert.equal(draftUtils.formatRelativeDraftTime(new Date(base - 3 * 3600_000).toISOString(), base), '3 giờ trước')
  assert.equal(draftUtils.formatRelativeDraftTime(new Date(base - 2 * 86400_000).toISOString(), base), '2 ngày trước')

  assert.match(mainLayoutSource, /!isCVEditor && <UnsavedCVDraftPrompt \/>/)
  assert.match(promptSource, /user\?\.role === 'CANDIDATE'/)
  assert.match(promptSource, /Bạn có CV chưa lưu/)
  assert.match(promptSource, /Hoàn thiện CV của bạn/)
  assert.match(promptSource, /pickLatestBuilderCV/)
  assert.match(promptSource, /completionPercent >= 100/)
  assert.match(promptSource, /Tiếp tục chỉnh sửa/)
  assert.match(promptSource, /Để sau/)
  assert.match(promptSource, /Xóa nháp/)
  assert.match(promptSource, /REVEAL_DELAY_MS = 1500/)
  assert.match(promptSource, /document\.readyState === 'complete'/)
  assert.match(promptSource, /motion-float-prompt-enter/)
  assert.match(promptSource, /motion-float-prompt-exit/)
  assert.match(createPageSource, /saveCVLocalDraft/)
  assert.match(createPageSource, /clearCVLocalDraft/)
  assert.match(editPageSource, /saveCVLocalDraft/)
  assert.match(editPageSource, /clearCVLocalDraft/)
})

test('Option B picks latest Builder CV (ignoring uploaded CVs) and tracks per-session server reminder dismissal', () => {
  const prevSession = globalThis.sessionStorage
  globalThis.sessionStorage = createMemoryStorage()
  try {
    const picked = draftUtils.pickLatestBuilderCV([
      { id: 'up-1', source_type: 'UPLOADED', updated_at: '2026-12-21T12:00:00Z' },
      { id: 'b-1', source_type: 'BUILDER', updated_at: '2026-12-19T08:00:00Z' },
      { id: 'b-2', source_type: 'BUILDER', updated_at: '2026-12-20T15:30:00Z' },
    ])
    assert.equal(picked?.id, 'b-2')
    assert.equal(draftUtils.pickLatestBuilderCV([{ id: 'up-1', source_type: 'UPLOADED', updated_at: '2026-12-21T12:00:00Z' }]), null)

    const token = 'b-2:2026-12-20T15:30:00Z'
    assert.equal(draftUtils.isServerCVReminderDismissed('user-a', token), false)
    draftUtils.dismissServerCVReminderForSession('user-a', token)
    assert.equal(draftUtils.isServerCVReminderDismissed('user-a', token), true)
    assert.equal(draftUtils.isServerCVReminderDismissed('user-a', 'b-2:2026-12-21T09:00:00Z'), false)
  } finally {
    globalThis.sessionStorage = prevSession
  }
})
