import { FileText, Info, Sparkles, X } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import { useDataRefreshVersion } from '../../hooks/useDataRefreshVersion'
import { resolveApiAssetUrl } from '../../services/api'
import { cvService } from '../../services/cvService'
import { cvTemplateService } from '../../services/cvTemplateService'
import { cvToEditableData, isBuilderCV } from '../../types/cv'
import {
  buildResumeDraftPath,
  calculateCVCompletion,
  clearCVLocalDraft,
  CV_DRAFT_UPDATED_EVENT,
  dismissCVDraftForSession,
  dismissServerCVReminderForSession,
  formatRelativeDraftTime,
  isCVDraftDismissed,
  isServerCVReminderDismissed,
  pickLatestBuilderCV,
  readCVLocalDraft,
} from '../../utils/cvLocalDraft'
import { safeImageUrl } from '../../utils/publicUrl'

type ServerIncompleteCV = {
  userId: string
  cvId: string
  title: string
  templateName: string
  templateThumbnailUrl: string | null
  completionPercent: number
  updatedAt: string
}

const REVEAL_DELAY_MS = 1500
const EXIT_DURATION_MS = 220

// Lightweight session cache for template thumbnails to avoid repeated catalog requests
let cachedTemplateThumbnails: Map<string, string | null> | null = null

async function getTemplateThumbnailUrl(templateId: string): Promise<string | null> {
  if (!cachedTemplateThumbnails) {
    try {
      const catalog = await cvTemplateService.getCVTemplates()
      cachedTemplateThumbnails = new Map(
        catalog.items.map((tpl) => [tpl.id, tpl.thumbnail_url ?? null]),
      )
    } catch {
      return null
    }
  }
  return cachedTemplateThumbnails.get(templateId) ?? null
}

export default function UnsavedCVDraftPrompt() {
  const { user, isAuthenticated } = useAuth()
  const refreshVersion = useDataRefreshVersion()
  const location = useLocation()
  const navigate = useNavigate()
  const [syncVersion, setSyncVersion] = useState(0)
  const [thumbFailedUrl, setThumbFailedUrl] = useState<string | null>(null)
  const [serverCandidate, setServerCandidate] = useState<ServerIncompleteCV | null>(null)
  const [revealedForUserId, setRevealedForUserId] = useState<string | null>(null)
  const [isExiting, setIsExiting] = useState(false)
  const exitTimerRef = useRef<number | null>(null)

  const isCandidate = Boolean(isAuthenticated && user?.role === 'CANDIDATE')
  const userId = isCandidate && user ? user.id : ''

  useEffect(() => {
    return () => {
      if (exitTimerRef.current !== null) {
        window.clearTimeout(exitTimerRef.current)
      }
    }
  }, [])

  useEffect(() => {
    if (!userId) return
    const refresh = () => setSyncVersion((v) => v + 1)
    const onStorage = (event: StorageEvent) => {
      if (!event.key || event.key.startsWith('gjob.cv.unsaved-draft:')) {
        refresh()
      }
    }
    window.addEventListener(CV_DRAFT_UPDATED_EVENT, refresh)
    window.addEventListener('storage', onStorage)
    window.addEventListener('focus', refresh)
    return () => {
      window.removeEventListener(CV_DRAFT_UPDATED_EVENT, refresh)
      window.removeEventListener('storage', onStorage)
      window.removeEventListener('focus', refresh)
    }
  }, [userId])

  const isHiddenRoute =
    location.pathname === '/candidate/cvs/create' ||
    /^\/candidate\/cvs\/[^/]+\/edit$/.test(location.pathname) ||
    location.pathname.startsWith('/candidate/connect')

  // Wait until page load completes, then delay 1.5s before gently revealing the prompt
  useEffect(() => {
    if (!userId || isHiddenRoute) return
    let revealTimer: number | null = null

    const scheduleReveal = () => {
      if (revealTimer !== null) return
      revealTimer = window.setTimeout(() => {
        setRevealedForUserId(userId)
      }, REVEAL_DELAY_MS)
    }

    if (document.readyState === 'complete') {
      scheduleReveal()
    } else {
      window.addEventListener('load', scheduleReveal, { once: true })
    }

    return () => {
      window.removeEventListener('load', scheduleReveal)
      if (revealTimer !== null) {
        window.clearTimeout(revealTimer)
      }
    }
  }, [isHiddenRoute, userId])

  const isRevealReady = Boolean(userId && revealedForUserId === userId)

  // Priority 1: Unsaved local CV draft (localStorage)
  const localDraft = useMemo(() => {
    void syncVersion
    if (!userId || isHiddenRoute) return null
    const stored = readCVLocalDraft(userId)
    if (!stored) return null
    if (isCVDraftDismissed(userId, stored.updatedAt)) return null
    return stored
  }, [isHiddenRoute, syncVersion, userId])

  // Priority 2: Latest saved Builder CV in DB with completion < 100% (cross-device / after login)
  useEffect(() => {
    if (!userId || isHiddenRoute || localDraft) return
    const controller = new AbortController()
    let active = true

    cvService
      .getCVs(controller.signal)
      .then(async (list) => {
        if (!active) return
        const latestBuilder = pickLatestBuilderCV(list.items)
        if (!latestBuilder) {
          setServerCandidate(null)
          return
        }
        const dismissToken = `${latestBuilder.id}:${latestBuilder.updated_at}`
        if (isServerCVReminderDismissed(userId, dismissToken)) {
          setServerCandidate(null)
          return
        }
        const detail = await cvService.getCV(latestBuilder.id, controller.signal)
        if (!active || !isBuilderCV(detail)) return
        const completionPercent = calculateCVCompletion(cvToEditableData(detail))
        if (completionPercent >= 100) {
          setServerCandidate(null)
          return
        }
        const templateThumbnailUrl = await getTemplateThumbnailUrl(detail.template_id)
        if (!active) return
        setServerCandidate({
          userId,
          cvId: detail.id,
          title: detail.title,
          templateName: detail.template.name,
          templateThumbnailUrl,
          completionPercent,
          updatedAt: detail.updated_at,
        })
      })
      .catch(() => {
        // Non-blocking reminder: ignore transient or aborted network errors
      })

    return () => {
      active = false
      controller.abort()
    }
  }, [isHiddenRoute, localDraft, refreshVersion, userId])

  const activeServerReminder = useMemo(() => {
    void syncVersion
    if (localDraft || !userId || isHiddenRoute) return null
    if (!serverCandidate || serverCandidate.userId !== userId) return null
    const token = `${serverCandidate.cvId}:${serverCandidate.updatedAt}`
    if (isServerCVReminderDismissed(userId, token)) return null
    return serverCandidate
  }, [isHiddenRoute, localDraft, serverCandidate, syncVersion, userId])

  const activeMode: 'draft' | 'incomplete-saved' | null = localDraft
    ? 'draft'
    : activeServerReminder
      ? 'incomplete-saved'
      : null

  if (!activeMode || !isRevealReady) return null

  const isDraft = activeMode === 'draft' && localDraft !== null
  const title = isDraft
    ? localDraft.content.title.trim() || localDraft.templateName || 'CV chưa đặt tên'
    : activeServerReminder!.title.trim() || activeServerReminder!.templateName || 'CV của bạn'
  const templateName = isDraft ? localDraft.templateName : activeServerReminder!.templateName
  const rawThumb = isDraft
    ? localDraft.templateThumbnailUrl
    : activeServerReminder!.templateThumbnailUrl
  const percent = Math.min(
    100,
    Math.max(
      0,
      Math.round(isDraft ? localDraft.completionPercent : activeServerReminder!.completionPercent),
    ),
  )
  const updatedAt = isDraft ? localDraft.updatedAt : activeServerReminder!.updatedAt
  const isLowProgress = percent < 30
  const resolvedThumb = safeImageUrl(resolveApiAssetUrl(rawThumb))
  const showThumb = Boolean(resolvedThumb && thumbFailedUrl !== resolvedThumb)
  const lastEditedLabel = formatRelativeDraftTime(updatedAt)

  const runWithExit = (commit: () => void) => {
    if (isExiting) return
    setIsExiting(true)
    if (exitTimerRef.current !== null) {
      window.clearTimeout(exitTimerRef.current)
    }
    exitTimerRef.current = window.setTimeout(() => {
      exitTimerRef.current = null
      commit()
      setIsExiting(false)
    }, EXIT_DURATION_MS)
  }

  const handleDismiss = () => {
    if (isDraft) {
      const targetUpdatedAt = localDraft.updatedAt
      runWithExit(() => dismissCVDraftForSession(userId, targetUpdatedAt))
    } else if (activeServerReminder) {
      const targetToken = `${activeServerReminder.cvId}:${activeServerReminder.updatedAt}`
      runWithExit(() => dismissServerCVReminderForSession(userId, targetToken))
    }
  }

  const handleDiscard = () => {
    runWithExit(() => clearCVLocalDraft(userId))
  }

  const handleResume = () => {
    if (isExiting) return
    if (isDraft) {
      navigate(buildResumeDraftPath(localDraft))
    } else if (activeServerReminder) {
      navigate(`/candidate/cvs/${encodeURIComponent(activeServerReminder.cvId)}/edit`)
    }
  }

  return (
    <aside
      role="region"
      aria-label={isDraft ? 'Nhắc nhở CV chưa lưu' : 'Nhắc nhở hoàn thiện CV'}
      className={`${
        isExiting ? 'motion-float-prompt-exit' : 'motion-float-prompt-enter'
      } fixed bottom-5 left-4 z-40 w-[min(360px,calc(100vw-2rem))] rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xl shadow-slate-900/12 ring-1 ring-slate-900/5 sm:bottom-6 sm:left-6`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-white shadow-xs ${
              isDraft ? 'bg-amber-500' : 'bg-[#49BBBD]'
            }`}
            aria-hidden="true"
          >
            {isDraft ? <Info size={20} strokeWidth={2.2} /> : <Sparkles size={19} strokeWidth={2.2} />}
          </span>
          <div className="min-w-0">
            <h2 className="text-sm font-bold leading-snug text-slate-950">
              {isDraft ? 'Bạn có CV chưa lưu' : 'Hoàn thiện CV của bạn'}
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              {isDraft
                ? 'Hoàn tất để không mất dữ liệu'
                : 'Bổ sung thông tin để tăng tỷ lệ phản hồi'}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleDismiss}
          aria-label={isDraft ? 'Đóng thông báo CV chưa lưu' : 'Đóng nhắc nhở hoàn thiện CV'}
          className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#49BBBD]"
        >
          <X size={16} aria-hidden="true" />
        </button>
      </div>

      <div
        className={`mt-3.5 flex items-center gap-3 rounded-xl border p-3 ${
          isDraft
            ? 'border-amber-300/80 bg-amber-50/20'
            : 'border-teal-200/80 bg-teal-50/25'
        }`}
      >
        <div className="flex h-[68px] w-[50px] shrink-0 items-center justify-center overflow-hidden rounded-lg border border-slate-200/90 bg-white shadow-2xs">
          {showThumb && resolvedThumb ? (
            <img
              src={resolvedThumb}
              alt={templateName}
              onError={() => setThumbFailedUrl(resolvedThumb)}
              className="h-full w-full object-cover object-top"
            />
          ) : (
            <FileText size={20} className="text-[#49BBBD]" aria-hidden="true" />
          )}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <FileText size={13} className="shrink-0 text-slate-500" aria-hidden="true" />
            <p className="truncate text-xs font-bold text-slate-900" title={title}>
              {title}
            </p>
          </div>

          <div className="mt-1.5 flex items-center justify-between gap-2 text-[11px]">
            <span className="text-slate-600">Tiến độ hoàn thành</span>
            <span
              className={`font-bold tabular-nums ${
                isLowProgress ? 'text-amber-600' : 'text-[#15999B]'
              }`}
            >
              {percent}%
            </span>
          </div>

          <div
            className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-200/80"
            role="progressbar"
            aria-valuenow={percent}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={`Tiến độ hoàn thành CV ${percent}%`}
          >
            <div
              className={`h-full rounded-full transition-[width] duration-300 ${
                isLowProgress ? 'bg-amber-500' : 'bg-[#49BBBD]'
              }`}
              style={{ width: `${Math.max(percent, 3)}%` }}
            />
          </div>

          <div className="mt-1.5 flex items-center justify-between gap-2 text-[11px] text-slate-500">
            <span className="truncate">
              {isDraft ? 'Chỉnh sửa lần cuối' : 'Cập nhật lần cuối'}: {lastEditedLabel}
            </span>
            {isDraft && (
              <button
                type="button"
                onClick={handleDiscard}
                className="shrink-0 font-medium text-slate-400 transition-colors hover:text-rose-600 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
              >
                Xóa nháp
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="mt-3.5 grid grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={handleDismiss}
          className="inline-flex h-9.5 items-center justify-center rounded-full bg-slate-100 px-3.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-200/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400"
        >
          Để sau
        </button>
        <button
          type="button"
          onClick={handleResume}
          className="btn-press inline-flex h-9.5 items-center justify-center rounded-full bg-[#49BBBD] px-3.5 text-xs font-bold text-white shadow-xs transition-colors hover:bg-[#3fa8aa] active:bg-[#389799] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#49BBBD] focus-visible:ring-offset-2"
        >
          Tiếp tục chỉnh sửa
        </button>
      </div>
    </aside>
  )
}
