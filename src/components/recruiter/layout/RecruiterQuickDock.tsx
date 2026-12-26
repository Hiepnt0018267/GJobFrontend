import { ArrowUp, CreditCard, ExternalLink, Headset, HelpCircle, MessageSquarePlus, X } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import SupportPopover from '../../support/SupportPopover'

export type RecruiterQuickDockProps = {
  onOpenFeedback: () => void
}

const SUPPORT_BUTTON_ID = 'recruiter-quick-dock-support'

export default function RecruiterQuickDock({ onOpenFeedback }: RecruiterQuickDockProps) {
  const navigate = useNavigate()
  const dockRef = useRef<HTMLElement>(null)
  const [expanded, setExpanded] = useState(false)
  const [isSupportOpen, setIsSupportOpen] = useState(false)
  const [showScrollTop, setShowScrollTop] = useState(false)

  useEffect(() => {
    const handleScroll = () => setShowScrollTop(window.scrollY > 300)
    handleScroll()
    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  useEffect(() => {
    if (!expanded) return
    const handlePointerDown = (event: MouseEvent | TouchEvent) => {
      if (dockRef.current && !dockRef.current.contains(event.target as Node)) {
        setExpanded(false)
      }
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setExpanded(false)
    }
    document.addEventListener('pointerdown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [expanded])

  const handleScrollToTop = useCallback(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [])

  const handleOpenFeedback = () => {
    setExpanded(false)
    setIsSupportOpen(false)
    onOpenFeedback()
  }

  const handleToggleSupport = () => {
    setExpanded(false)
    setIsSupportOpen((prev) => !prev)
  }

  return (
    <aside
      ref={dockRef}
      aria-label="Hỗ trợ và góp ý nhà tuyển dụng"
      className="fixed bottom-5 right-4 sm:bottom-6 sm:right-6 z-40 flex flex-col items-end gap-2.5"
    >
      {/* Expanded speed-dial actions (TopCV Employer style, monochrome GJob palette) */}
      {expanded && (
        <div
          role="menu"
          aria-label="Tác vụ góp ý và hỗ trợ"
          className="flex flex-col items-end gap-2"
        >
          <Link
            to="/help/recruiter?category=recruiter-jobs"
            target="_blank"
            rel="noopener noreferrer"
            role="menuitem"
            onClick={() => setExpanded(false)}
            style={{ animationDelay: '60ms' }}
            className="motion-dropdown-up btn-press group flex items-center gap-2.5 focus-visible:outline-none"
          >
            <span className="inline-flex items-center gap-1.5 rounded-xl bg-[#49BBBD] px-3 py-1.5 text-xs font-semibold text-white shadow-md transition-colors group-hover:bg-[#35A7A9]">
              Trung tâm trợ giúp
              <ExternalLink size={11} className="opacity-75" aria-hidden="true" />
            </span>
            <span className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-[#49BBBD] shadow-md transition-all group-hover:scale-105 group-hover:border-[#49BBBD]">
              <HelpCircle size={18} aria-hidden="true" />
            </span>
          </Link>

          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setExpanded(false)
              navigate('/recruiter/plans')
            }}
            style={{ animationDelay: '30ms' }}
            className="motion-dropdown-up btn-press group flex items-center gap-2.5 focus-visible:outline-none"
          >
            <span className="rounded-xl bg-[#49BBBD] px-3 py-1.5 text-xs font-semibold text-white shadow-md transition-colors group-hover:bg-[#35A7A9]">
              Gói dịch vụ & nâng cấp
            </span>
            <span className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-[#49BBBD] shadow-md transition-all group-hover:scale-105 group-hover:border-[#49BBBD]">
              <CreditCard size={18} aria-hidden="true" />
            </span>
          </button>

          <button
            type="button"
            role="menuitem"
            id="recruiter-quick-dock-feedback"
            onClick={handleOpenFeedback}
            className="motion-dropdown-up btn-press group flex items-center gap-2.5 focus-visible:outline-none"
          >
            <span className="rounded-xl bg-[#49BBBD] px-3 py-1.5 text-xs font-semibold text-white shadow-md transition-colors group-hover:bg-[#35A7A9]">
              Góp ý sản phẩm
            </span>
            <span className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-[#49BBBD] shadow-md transition-all group-hover:scale-105 group-hover:border-[#49BBBD]">
              <MessageSquarePlus size={18} aria-hidden="true" />
            </span>
          </button>
        </div>
      )}

      {/* Optional scroll-to-top button when collapsed */}
      {!expanded && showScrollTop && (
        <button
          type="button"
          onClick={handleScrollToTop}
          aria-label="Cuộn lên đầu trang"
          title="Lên đầu trang"
          className="motion-popover-up btn-press flex h-10 w-10 items-center justify-center rounded-full border border-slate-200/90 bg-white/95 text-slate-600 shadow-md backdrop-blur-md transition-[transform,border-color,color] duration-150 hover:-translate-y-0.5 hover:border-[#49BBBD] hover:text-[#49BBBD] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#49BBBD]"
        >
          <ArrowUp size={17} aria-hidden="true" />
        </button>
      )}

      {/* Compact stacked primary dock: Expand/Close + Tư vấn */}
      <div className="flex flex-col overflow-hidden rounded-2xl bg-[#49BBBD] text-white shadow-xl ring-1 ring-[#49BBBD]/25">
        <button
          type="button"
          aria-expanded={expanded}
          aria-label={expanded ? 'Đóng menu góp ý' : 'Mở menu góp ý sản phẩm'}
          onClick={() => {
            setIsSupportOpen(false)
            setExpanded((prev) => !prev)
          }}
          className="btn-press flex w-14 flex-col items-center justify-center gap-0.5 py-2.5 transition-colors hover:bg-[#35A7A9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white/60"
        >
          {expanded ? <X size={18} aria-hidden="true" /> : <MessageSquarePlus size={18} aria-hidden="true" />}
          <span className="text-[10px] font-semibold leading-tight">{expanded ? 'Đóng' : 'Góp ý'}</span>
        </button>

        <div className="h-px w-full bg-white/15" aria-hidden="true" />

        <button
          type="button"
          id={SUPPORT_BUTTON_ID}
          aria-expanded={isSupportOpen}
          aria-label="Mở trung tâm hỗ trợ và tư vấn"
          onClick={handleToggleSupport}
          className={`btn-press flex w-14 flex-col items-center justify-center gap-0.5 py-2.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white/60 ${
            isSupportOpen ? 'bg-[#35A7A9]' : 'hover:bg-[#35A7A9]'
          }`}
        >
          <Headset size={18} aria-hidden="true" />
          <span className="text-[10px] font-semibold leading-tight">Tư vấn</span>
        </button>
      </div>

      {/* Support Popover (Recruiter variant) */}
      {isSupportOpen && (
        <SupportPopover
          isOpen={isSupportOpen}
          onClose={() => setIsSupportOpen(false)}
          audience="recruiter"
          triggerButtonId={SUPPORT_BUTTON_ID}
        />
      )}
    </aside>
  )
}
