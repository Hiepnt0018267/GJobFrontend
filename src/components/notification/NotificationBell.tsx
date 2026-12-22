import { useEffect, useId, useRef } from 'react'
import { Bell, BellOff, CheckCheck, LoaderCircle, RefreshCw } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import { useNotifications } from '../../hooks/useNotifications'
import { useToast } from '../../hooks/useToast'
import {
  getNotificationTargetPath,
  notificationBadgeText,
  notificationBellLabel,
  notificationCenterPath,
} from '../../utils/notification'
import { isConnectPath, openConnectInNewTab } from '../../utils/connectEvents'
import type { NotificationItem as NotificationItemType } from '../../types/notification'
import NotificationItem from './NotificationItem'

type Props = {
  open: boolean
  onOpenChange: (open: boolean) => void
}

function isAbortError(error: unknown): boolean {
  return error instanceof DOMException && error.name === 'AbortError'
}

export default function NotificationBell({ open, onOpenChange }: Props) {
  const { user } = useAuth()
  const notifications = useNotifications()
  const { identityId, refreshPreview } = notifications
  const toast = useToast()
  const navigate = useNavigate()
  const panelId = useId()
  const rootRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const closeTimerRef = useRef<number | null>(null)
  const mouseInsideRef = useRef(false)
  const previousIdentityRef = useRef(identityId)

  const badge = notificationBadgeText(notifications.unreadCount)

  const cancelScheduledClose = () => {
    if (closeTimerRef.current === null) return
    window.clearTimeout(closeTimerRef.current)
    closeTimerRef.current = null
  }

  const openFromHover = () => {
    mouseInsideRef.current = true
    cancelScheduledClose()
    if (!open) onOpenChange(true)
  }

  const scheduleHoverClose = () => {
    mouseInsideRef.current = false
    cancelScheduledClose()
    closeTimerRef.current = window.setTimeout(() => {
      closeTimerRef.current = null
      onOpenChange(false)
    }, 180)
  }

  useEffect(() => () => {
    if (closeTimerRef.current !== null) window.clearTimeout(closeTimerRef.current)
  }, [])

  useEffect(() => {
    if (previousIdentityRef.current !== identityId) {
      previousIdentityRef.current = identityId
      onOpenChange(false)
    }
  }, [identityId, onOpenChange])

  useEffect(() => {
    if (!open) return
    void refreshPreview()
  }, [open, refreshPreview])

  useEffect(() => {
    if (!open) return
    const handlePointerDown = (event: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) onOpenChange(false)
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      onOpenChange(false)
      triggerRef.current?.focus()
    }
    document.addEventListener('mousedown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [onOpenChange, open])

  if (!user) return null
  const centerPath = notificationCenterPath(user.role)
  const neutralTone = user.role !== 'CANDIDATE'
  const triggerAccentClass = neutralTone ? 'focus-visible:ring-slate-950' : 'focus-visible:ring-[#49BBBD]'
  const triggerOpenClass = neutralTone
    ? 'border-slate-300 bg-slate-950 text-white'
    : 'border-[#49BBBD]/20 bg-[#49BBBD]/8 text-[#49BBBD]'
  const actionClass = neutralTone ? 'text-slate-700 hover:bg-slate-100' : 'text-[#49BBBD] hover:bg-[#49BBBD]/8'
  const spinnerClass = neutralTone ? 'text-slate-950' : 'text-[#49BBBD]'
  const footerLinkClass = neutralTone
    ? 'text-slate-800 hover:bg-white focus-visible:ring-slate-950'
    : 'text-[#49BBBD] hover:bg-white focus-visible:ring-[#49BBBD]'

  const handleSelect = async (item: NotificationItemType) => {
    const requestIdentity = identityId
    const targetPath = getNotificationTargetPath({ role: user.role, notificationType: item.type, targetType: item.target_type, targetId: item.target_id })
    if (!item.is_read) {
      try {
        await notifications.markOne(item)
      } catch (error) {
        if (!isAbortError(error)) toast.error('Chưa thể đánh dấu thông báo đã đọc. Vui lòng thử lại.')
        return
      }
    }
    if (previousIdentityRef.current !== requestIdentity) return
    onOpenChange(false)
    if (targetPath) {
      if (isConnectPath(targetPath)) openConnectInNewTab(targetPath, navigate)
      else navigate(targetPath)
    }
  }

  const handleMarkAll = async () => {
    try {
      await notifications.markAll()
      toast.success('Đã đánh dấu tất cả thông báo là đã đọc.')
    } catch (error) {
      if (!isAbortError(error)) toast.error('Chưa thể cập nhật thông báo. Vui lòng thử lại.')
    }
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
        if (!(event.relatedTarget instanceof Node) || !event.currentTarget.contains(event.relatedTarget)) scheduleHoverClose()
      }}
    >
      <button
        ref={triggerRef}
        type="button"
        aria-label={notificationBellLabel(notifications.unreadCount)}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => {
          cancelScheduledClose()
          onOpenChange(mouseInsideRef.current ? true : !open)
        }}
        className={`btn-press relative flex h-10 w-10 items-center justify-center rounded-xl border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 ${triggerAccentClass} ${open ? triggerOpenClass : 'border-slate-200/80 bg-white/75 text-slate-600 hover:border-slate-300 hover:bg-white hover:text-slate-950'}`}
      >
        <Bell size={19} strokeWidth={2} aria-hidden="true" />
        {badge && (
          <span className="absolute -right-1.5 -top-1.5 min-w-5 rounded-full bg-rose-600 px-1.5 py-0.5 text-center text-[10px] font-extrabold leading-4 text-white shadow-sm ring-2 ring-white">
            {badge}
          </span>
        )}
      </button>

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
              aria-label="Thông báo gần đây"
              className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-premium ring-1 ring-slate-900/5"
            >
          <header className="flex items-center justify-between gap-3 border-b border-slate-100 px-4 py-3.5">
            <div>
              <h2 className="text-sm font-extrabold text-slate-950 font-[Plus_Jakarta_Sans,sans-serif]">Thông báo</h2>
              <p className="mt-0.5 text-xs text-slate-500">Cập nhật mới nhất dành cho bạn</p>
            </div>
            <button
              type="button"
              disabled={notifications.markAllPending || (notifications.unreadCount ?? 0) === 0}
              onClick={() => void handleMarkAll()}
              className={`inline-flex min-h-9 items-center gap-1.5 rounded-lg px-2.5 text-xs font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-45 ${actionClass}`}
            >
              {notifications.markAllPending ? <LoaderCircle size={14} className={`animate-spin ${spinnerClass}`} aria-hidden="true" /> : <CheckCheck size={14} aria-hidden="true" />}
              Đánh dấu tất cả đã đọc
            </button>
          </header>

          <div className="max-h-[min(26rem,calc(100vh-10rem))] divide-y divide-slate-100 overflow-y-auto overscroll-contain">
            {notifications.previewLoading && notifications.previewItems.length === 0 ? (
              <div className="space-y-3 p-4" aria-label="Đang tải thông báo">
                {[0, 1, 2].map((item) => <div key={item} className="h-16 animate-pulse rounded-xl bg-slate-100" />)}
              </div>
            ) : notifications.previewError && notifications.previewItems.length === 0 ? (
              <div className="px-5 py-9 text-center" role="alert">
                <BellOff size={25} className="mx-auto text-slate-400" aria-hidden="true" />
                <p className="mt-3 text-sm font-bold text-slate-800">Không thể tải thông báo</p>
                <button type="button" onClick={() => void notifications.refreshPreview()} className={`mt-3 inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold ${actionClass}`}>
                  <RefreshCw size={13} aria-hidden="true" /> Thử lại
                </button>
              </div>
            ) : notifications.previewItems.length === 0 ? (
              <div className="px-5 py-10 text-center">
                <Bell size={25} className="mx-auto text-slate-300" aria-hidden="true" />
                <p className="mt-3 text-sm font-bold text-slate-800">Không còn thông báo chưa đọc</p>
                <p className="mt-1 text-xs leading-5 text-slate-500">Thông báo đã đọc vẫn được lưu trong trung tâm thông báo.</p>
              </div>
            ) : notifications.previewItems.map((item) => (
              <NotificationItem
                key={item.id}
                item={item}
                compact
                actionable={Boolean(getNotificationTargetPath({ role: user.role, notificationType: item.type, targetType: item.target_type, targetId: item.target_id }))}
                pending={notifications.pendingIds.has(item.id)}
                onSelect={handleSelect}
                tone={neutralTone ? 'neutral' : 'teal'}
              />
            ))}
          </div>

          <footer className="border-t border-slate-100 bg-slate-50/70 p-2">
            <Link to={centerPath} onClick={() => onOpenChange(false)} className={`flex min-h-10 items-center justify-center rounded-xl text-sm font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 ${footerLinkClass}`}>
              Xem tất cả thông báo
            </Link>
          </footer>
          </section>
          </div>
        </div>
      )}
    </div>
  )
}
