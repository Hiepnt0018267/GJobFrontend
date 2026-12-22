import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { ExternalLink, MessageSquare, RefreshCw } from 'lucide-react'
import { useAuth } from '../../hooks/useAuth'
import { useConnectUnreadCount } from '../../hooks/useConnectUnreadCount'
import { resolveApiAssetUrl } from '../../services/api'
import { connectService } from '../../services/connectService'
import type { ConnectConversationItem } from '../../types/connect'
import {
  conversationStatusLabel,
  formatConnectBadgeCount,
  formatConnectRelativeTime,
  getInitials,
} from '../../utils/connectEvents'
import { safeImageUrl } from '../../utils/publicUrl'

type Props = {
  open: boolean
  onOpenChange: (open: boolean) => void
}

const PREVIEW_LIMIT = 6

export default function ConnectMenuButton({ open, onOpenChange }: Props) {
  const { user } = useAuth()
  const { unreadCount, pendingCount } = useConnectUnreadCount()
  const panelId = useId()
  const rootRef = useRef<HTMLDivElement>(null)
  const closeTimerRef = useRef<number | null>(null)

  const [items, setItems] = useState<ConnectConversationItem[]>([])
  const [loading, setLoading] = useState(false)
  const [hasError, setHasError] = useState(false)

  const role = user?.role === 'CANDIDATE' || user?.role === 'RECRUITER' ? user.role : null
  const isCandidate = role === 'CANDIDATE'
  const connectBasePath = isCandidate ? '/candidate/connect' : '/recruiter/connect'
  const badge = formatConnectBadgeCount(unreadCount, pendingCount, role ?? undefined)

  const cancelScheduledClose = () => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current)
      closeTimerRef.current = null
    }
  }

  const openFromHover = () => {
    cancelScheduledClose()
    if (!open) onOpenChange(true)
  }

  const scheduleHoverClose = () => {
    cancelScheduledClose()
    closeTimerRef.current = window.setTimeout(() => {
      closeTimerRef.current = null
      onOpenChange(false)
    }, 180)
  }

  useEffect(() => () => {
    if (closeTimerRef.current !== null) window.clearTimeout(closeTimerRef.current)
  }, [])

  const loadPreview = useCallback(async (signal?: AbortSignal) => {
    if (!role) return
    setLoading(true)
    setHasError(false)
    try {
      const res = await connectService.listConversations({ filter: 'all' }, signal)
      setItems(res.items.slice(0, PREVIEW_LIMIT))
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return
      if (signal?.aborted) return
      setHasError(true)
    } finally {
      if (!signal?.aborted) setLoading(false)
    }
  }, [role])

  useEffect(() => {
    if (!open || !role) return
    const controller = new AbortController()
    const timer = window.setTimeout(() => {
      void loadPreview(controller.signal)
    }, 0)
    return () => {
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [loadPreview, open, role, unreadCount, pendingCount])

  useEffect(() => {
    if (!open) return
    const handlePointerDown = (event: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        onOpenChange(false)
      }
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onOpenChange(false)
    }
    document.addEventListener('mousedown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [onOpenChange, open])

  if (!user || !role) return null

  const neutralTone = !isCandidate
  const triggerAccentClass = neutralTone
    ? 'focus-visible:ring-slate-950'
    : 'focus-visible:ring-[#49BBBD]'
  const triggerOpenClass = neutralTone
    ? 'border-slate-300 bg-slate-950 text-white'
    : 'border-[#49BBBD]/20 bg-[#49BBBD]/8 text-[#49BBBD]'
  const footerLinkClass = neutralTone
    ? 'text-slate-800 hover:bg-white focus-visible:ring-slate-950'
    : 'text-[#49BBBD] hover:bg-white focus-visible:ring-[#49BBBD]'
  const unreadDotClass = neutralTone
    ? 'bg-slate-950 ring-slate-950/12'
    : 'bg-[#49BBBD] ring-[#49BBBD]/15'
  const unreadRowClass = neutralTone
    ? 'bg-slate-50 hover:bg-slate-100/80'
    : 'bg-[#49BBBD]/6 hover:bg-[#49BBBD]/10'
  const retryActionClass = neutralTone
    ? 'text-slate-700 hover:bg-slate-100'
    : 'text-[#49BBBD] hover:bg-[#49BBBD]/8'

  const renderAvatar = (conv: ConnectConversationItem) => {
    if (isCandidate) {
      const logoUrl = safeImageUrl(resolveApiAssetUrl(conv.recruiter.company_logo_url))
      if (logoUrl) {
        return (
          <img
            src={logoUrl}
            alt={conv.recruiter.company_name}
            className="h-10 w-10 shrink-0 rounded-xl border border-slate-200 bg-white object-contain p-1"
          />
        )
      }
      return (
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#49BBBD]/12 text-xs font-bold text-[#2b8789]">
          {getInitials(conv.recruiter.company_name)}
        </span>
      )
    }
    return (
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-900 text-xs font-bold text-white">
        {getInitials(conv.candidate.full_name)}
      </span>
    )
  }

  return (
    <div
      ref={rootRef}
      className="relative shrink-0"
      onMouseEnter={openFromHover}
      onMouseLeave={scheduleHoverClose}
      onFocusCapture={() => {
        cancelScheduledClose()
        if (!open) onOpenChange(true)
      }}
      onBlurCapture={(event) => {
        if (
          !(event.relatedTarget instanceof Node) ||
          !event.currentTarget.contains(event.relatedTarget)
        ) {
          scheduleHoverClose()
        }
      }}
    >
      <a
        href={connectBasePath}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={
          badge
            ? `Mở GJob Connect, ${badge} tin nhắn hoặc lời mời chưa đọc`
            : 'Mở GJob Connect'
        }
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => onOpenChange(false)}
        className={`btn-press relative flex h-10 w-10 items-center justify-center rounded-xl border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 ${triggerAccentClass} ${
          open
            ? triggerOpenClass
            : 'border-slate-200/80 bg-white/75 text-slate-600 hover:border-slate-300 hover:bg-white hover:text-slate-950'
        }`}
      >
        <MessageSquare size={19} strokeWidth={2} aria-hidden="true" />
        {badge && (
          <span className="absolute -right-1.5 -top-1.5 min-w-5 rounded-full bg-rose-600 px-1.5 py-0.5 text-center text-[10px] font-extrabold leading-4 text-white shadow-sm ring-2 ring-white">
            {badge}
          </span>
        )}
      </a>

      {open && (
        <div className="fixed inset-x-3 top-[4.5rem] z-[70] sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:w-[25rem] sm:pt-1">
          <div className="motion-dropdown relative">
            <span
              aria-hidden="true"
              className="absolute right-[14px] top-0 z-10 hidden h-3.5 w-3.5 -translate-y-1/2 rotate-45 border-l border-t border-slate-200/80 bg-white sm:block"
            />
            <section
              id={panelId}
              role="dialog"
              aria-label="Tin nhắn và lời mời GJob Connect"
              className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-premium ring-1 ring-slate-900/5"
            >
            <header className="flex items-center justify-between gap-3 border-b border-slate-100 px-4 py-3.5">
              <div>
                <h2 className="text-sm font-extrabold text-slate-950 font-[Plus_Jakarta_Sans,sans-serif]">
                  GJob Connect
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Tin nhắn &amp; lời mời kết nối gần đây
                </p>
              </div>
              {badge && (
                <span
                  className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${
                    neutralTone
                      ? 'bg-slate-100 text-slate-800'
                      : 'bg-[#49BBBD]/12 text-[#2b8789]'
                  }`}
                >
                  {badge} mới
                </span>
              )}
            </header>

            <div className="max-h-[min(26rem,calc(100vh-10rem))] divide-y divide-slate-100 overflow-y-auto overscroll-contain">
              {loading && items.length === 0 ? (
                <div className="space-y-3 p-4" aria-label="Đang tải tin nhắn Connect">
                  {[0, 1, 2].map((n) => (
                    <div key={n} className="h-16 animate-pulse rounded-xl bg-slate-100" />
                  ))}
                </div>
              ) : hasError && items.length === 0 ? (
                <div className="px-5 py-9 text-center" role="alert">
                  <MessageSquare size={25} className="mx-auto text-slate-400" aria-hidden="true" />
                  <p className="mt-3 text-sm font-bold text-slate-800">
                    Không thể tải tin nhắn Connect
                  </p>
                  <button
                    type="button"
                    onClick={() => void loadPreview()}
                    className={`mt-3 inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold ${retryActionClass}`}
                  >
                    <RefreshCw size={13} aria-hidden="true" /> Thử lại
                  </button>
                </div>
              ) : items.length === 0 ? (
                <div className="px-5 py-10 text-center">
                  <MessageSquare size={25} className="mx-auto text-slate-300" aria-hidden="true" />
                  <p className="mt-3 text-sm font-bold text-slate-800">
                    Chưa có tin nhắn nào
                  </p>
                  <p className="mt-1 text-xs leading-5 text-slate-500">
                    {isCandidate
                      ? 'Lời mời kết nối từ nhà tuyển dụng và tin nhắn mới sẽ hiện tại đây.'
                      : 'Lời mời đã gửi và phản hồi từ ứng viên sẽ hiện tại đây.'}
                  </p>
                </div>
              ) : (
                items.map((conv) => {
                  const isUnread =
                    conv.unread_count > 0 || (isCandidate && conv.status === 'PENDING')
                  const statusInfo = conversationStatusLabel(conv, role)
                  return (
                    <a
                      key={conv.id}
                      href={`${connectBasePath}?conversation=${encodeURIComponent(conv.id)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => onOpenChange(false)}
                      className={`flex w-full items-start gap-3 px-4 py-3.5 text-left transition-colors ${
                        isUnread ? unreadRowClass : 'bg-white hover:bg-slate-50/80'
                      }`}
                    >
                      {renderAvatar(conv)}
                      <span className="min-w-0 flex-1">
                        <span className="flex items-start justify-between gap-2">
                          <span className="min-w-0 flex-1 truncate text-sm font-bold text-slate-950">
                            {conv.counterpart_name}
                          </span>
                          {isUnread && (
                            <span
                              className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ring-4 ${unreadDotClass}`}
                              aria-label="Chưa đọc"
                            />
                          )}
                        </span>
                        <span
                          className={`mt-0.5 line-clamp-2 block text-xs leading-5 ${
                            isUnread ? 'font-semibold text-slate-800' : 'text-slate-600'
                          }`}
                        >
                          {conv.status === 'PENDING' && isCandidate
                            ? `Lời mời kết nối: ${conv.last_message_preview || 'Muốn trao đổi cùng bạn trên GJob Connect'}`
                            : conv.last_message_preview || 'Bắt đầu cuộc trò chuyện mới'}
                        </span>
                        <span className="mt-1.5 flex items-center gap-2 text-[11px] font-medium text-slate-400">
                          <time dateTime={conv.last_message_at ?? conv.created_at}>
                            {formatConnectRelativeTime(conv.last_message_at ?? conv.created_at)}
                          </time>
                          {conv.status !== 'ACCEPTED' && (
                            <span
                              className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${
                                statusInfo.tone === 'pending'
                                  ? 'bg-amber-50 text-amber-800 ring-1 ring-amber-200'
                                  : 'bg-slate-100 text-slate-600'
                              }`}
                            >
                              {statusInfo.label}
                            </span>
                          )}
                          {conv.unread_count > 1 && (
                            <span className="font-bold text-rose-600">
                              {conv.unread_count} tin mới
                            </span>
                          )}
                        </span>
                      </span>
                    </a>
                  )
                })
              )}
            </div>

            <footer className="border-t border-slate-100 bg-slate-50/70 p-2">
              <a
                href={connectBasePath}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => onOpenChange(false)}
                className={`flex min-h-10 items-center justify-center gap-1.5 rounded-xl text-sm font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 ${footerLinkClass}`}
              >
                Mở GJob Connect
                <ExternalLink size={14} aria-hidden="true" />
              </a>
            </footer>
          </section>
          </div>
        </div>
      )}
    </div>
  )
}
