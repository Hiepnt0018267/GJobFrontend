import type { CVEditorPresentationDraft } from '../components/cv/cvEditorState'
import { isBuilderCV, type BuilderCVListItem, type CVCreateRequest, type CVListItem } from '../types/cv'

export const CV_DRAFT_UPDATED_EVENT = 'gjob:cv-draft-updated'
const DRAFT_KEY_PREFIX = 'gjob.cv.unsaved-draft:'
const DISMISS_KEY_PREFIX = 'gjob.cv.unsaved-draft.dismissed:'
const SERVER_DISMISS_KEY_PREFIX = 'gjob.cv.incomplete-reminder.dismissed:'
export const CV_DRAFT_TTL_MS = 14 * 24 * 60 * 60 * 1000 // 14 days

export type CVLocalDraftMode = 'create' | 'edit'

export type CVLocalDraft = {
  version: 1
  mode: CVLocalDraftMode
  cvId: string | null
  templateId: string
  templateName: string
  templateThumbnailUrl: string | null
  content: CVCreateRequest
  presentation: CVEditorPresentationDraft
  completionPercent: number
  updatedAt: string
}

function draftStorageKey(userId: string): string {
  return `${DRAFT_KEY_PREFIX}${userId}`
}

function dismissStorageKey(userId: string): string {
  return `${DISMISS_KEY_PREFIX}${userId}`
}

function serverDismissStorageKey(userId: string): string {
  return `${SERVER_DISMISS_KEY_PREFIX}${userId}`
}

function emitDraftUpdated(): void {
  if (typeof window === 'undefined') return
  window.dispatchEvent(new Event(CV_DRAFT_UPDATED_EVENT))
}

function nonEmpty(value: string | null | undefined): boolean {
  return typeof value === 'string' && value.trim().length > 0
}

/**
 * Computes a truthful 0..100 completion percentage from actual CV fields:
 * - Personal info (name + email or phone): 20%
 * - Career objective (>= 15 chars): 15%
 * - Experience (>= 1 valid item): 20%
 * - Education (>= 1 valid item): 15%
 * - Skills (>= 1 named skill): 15%
 * - Projects / Certificates / Languages (>= 1 valid item): 15%
 */
export function calculateCVCompletion(content: CVCreateRequest): number {
  let score = 0

  const info = content.personal_info
  const hasName = nonEmpty(info?.full_name)
  const hasContact = nonEmpty(info?.email) || nonEmpty(info?.phone)
  if (hasName && hasContact) score += 20
  else if (hasName || hasContact) score += 10

  if (typeof content.career_objective === 'string' && content.career_objective.trim().length >= 15) {
    score += 15
  }

  if (
    Array.isArray(content.experiences) &&
    content.experiences.some((item) => nonEmpty(item.company_name) || nonEmpty(item.position))
  ) {
    score += 20
  }

  if (
    Array.isArray(content.educations) &&
    content.educations.some((item) => nonEmpty(item.school_name))
  ) {
    score += 15
  }

  if (
    Array.isArray(content.skills) &&
    content.skills.some((item) => nonEmpty(item.name))
  ) {
    score += 15
  }

  const hasExtra =
    (Array.isArray(content.projects) && content.projects.some((item) => nonEmpty(item.name))) ||
    (Array.isArray(content.certificates) && content.certificates.some((item) => nonEmpty(item.name))) ||
    (Array.isArray(content.languages) && content.languages.some((item) => nonEmpty(item.name)))
  if (hasExtra) score += 15

  return Math.min(100, Math.max(0, score))
}

function isValidDraftShape(raw: unknown): raw is CVLocalDraft {
  if (!raw || typeof raw !== 'object') return false
  const obj = raw as Partial<CVLocalDraft>
  if (obj.version !== 1) return false
  if (obj.mode !== 'create' && obj.mode !== 'edit') return false
  if (obj.mode === 'edit' && !nonEmpty(obj.cvId)) return false
  if (!nonEmpty(obj.templateId)) return false
  if (!obj.content || typeof obj.content !== 'object') return false
  if (!obj.presentation || typeof obj.presentation !== 'object') return false
  if (!nonEmpty(obj.updatedAt)) return false
  const parsedTime = Date.parse(obj.updatedAt!)
  if (Number.isNaN(parsedTime)) return false
  return true
}

export function readCVLocalDraft(userId: string, nowMs = Date.now()): CVLocalDraft | null {
  if (!userId || typeof localStorage === 'undefined') return null
  try {
    const raw = localStorage.getItem(draftStorageKey(userId))
    if (!raw) return null
    const parsed: unknown = JSON.parse(raw)
    if (!isValidDraftShape(parsed)) {
      localStorage.removeItem(draftStorageKey(userId))
      return null
    }
    const ageMs = nowMs - Date.parse(parsed.updatedAt)
    if (ageMs > CV_DRAFT_TTL_MS) {
      localStorage.removeItem(draftStorageKey(userId))
      return null
    }
    return parsed
  } catch {
    return null
  }
}

export function saveCVLocalDraft(userId: string, draft: CVLocalDraft): void {
  if (!userId || typeof localStorage === 'undefined') return
  try {
    localStorage.setItem(draftStorageKey(userId), JSON.stringify(draft))
    emitDraftUpdated()
  } catch {
    // Ignore storage quota or privacy-mode failures cleanly
  }
}

export function clearCVLocalDraft(
  userId: string,
  match?: { mode?: CVLocalDraftMode; cvId?: string | null },
): void {
  if (!userId || typeof localStorage === 'undefined') return
  try {
    if (match) {
      const existing = readCVLocalDraft(userId)
      if (!existing) return
      if (match.mode && existing.mode !== match.mode) return
      if (match.cvId !== undefined && existing.cvId !== match.cvId) return
    }
    localStorage.removeItem(draftStorageKey(userId))
    if (typeof sessionStorage !== 'undefined') {
      sessionStorage.removeItem(dismissStorageKey(userId))
    }
    emitDraftUpdated()
  } catch {
    // Ignore storage errors
  }
}

export function dismissCVDraftForSession(userId: string, updatedAt: string): void {
  if (!userId || !updatedAt || typeof sessionStorage === 'undefined') return
  try {
    sessionStorage.setItem(dismissStorageKey(userId), updatedAt)
    emitDraftUpdated()
  } catch {
    // Ignore storage errors
  }
}

export function isCVDraftDismissed(userId: string, updatedAt: string): boolean {
  if (!userId || !updatedAt || typeof sessionStorage === 'undefined') return false
  try {
    return sessionStorage.getItem(dismissStorageKey(userId)) === updatedAt
  } catch {
    return false
  }
}

export function dismissServerCVReminderForSession(userId: string, token: string): void {
  if (!userId || !token || typeof sessionStorage === 'undefined') return
  try {
    sessionStorage.setItem(serverDismissStorageKey(userId), token)
    emitDraftUpdated()
  } catch {
    // Ignore storage errors
  }
}

export function isServerCVReminderDismissed(userId: string, token: string): boolean {
  if (!userId || !token || typeof sessionStorage === 'undefined') return false
  try {
    return sessionStorage.getItem(serverDismissStorageKey(userId)) === token
  } catch {
    return false
  }
}

export function pickLatestBuilderCV(items: CVListItem[]): BuilderCVListItem | null {
  const builders = items.filter((item): item is BuilderCVListItem => isBuilderCV(item))
  if (builders.length === 0) return null
  return builders.reduce((latest, current) => {
    const latestTs = Date.parse(latest.updated_at) || 0
    const currentTs = Date.parse(current.updated_at) || 0
    return currentTs > latestTs ? current : latest
  })
}

export function buildResumeDraftPath(draft: Pick<CVLocalDraft, 'mode' | 'cvId' | 'templateId'>): string {
  if (draft.mode === 'edit' && draft.cvId) {
    return `/candidate/cvs/${encodeURIComponent(draft.cvId)}/edit?resumeDraft=1`
  }
  return `/candidate/cvs/create?templateId=${encodeURIComponent(draft.templateId)}&resumeDraft=1`
}

export function formatRelativeDraftTime(iso: string, nowMs = Date.now()): string {
  const timestamp = Date.parse(iso)
  if (Number.isNaN(timestamp)) return 'Vừa xong'
  const diffSec = Math.max(0, Math.floor((nowMs - timestamp) / 1000))
  if (diffSec < 60) return 'Vừa xong'
  const diffMin = Math.floor(diffSec / 60)
  if (diffMin < 60) return `${diffMin} phút trước`
  const diffHour = Math.floor(diffMin / 60)
  if (diffHour < 24) return `${diffHour} giờ trước`
  const diffDay = Math.floor(diffHour / 24)
  if (diffDay < 30) return `${diffDay} ngày trước`
  const diffMonth = Math.floor(diffDay / 30)
  return `${diffMonth} tháng trước`
}
