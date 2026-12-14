const STORAGE_KEY = 'gjob_recruiter_viewed_talents_v1'
const MAX_STORED = 200

export function getViewedTalentIds(): Set<string> {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return new Set()
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return new Set()
    return new Set(parsed.filter((item): item is string => typeof item === 'string'))
  } catch {
    return new Set()
  }
}

export function markTalentViewed(candidateId: string): void {
  if (!candidateId) return
  try {
    const existing = Array.from(getViewedTalentIds()).filter((id) => id !== candidateId)
    existing.unshift(candidateId)
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(existing.slice(0, MAX_STORED)))
  } catch {
    // Ignore storage quota or private-mode restrictions
  }
}
