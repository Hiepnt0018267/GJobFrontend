import { PanelLeftClose, PanelLeftOpen } from 'lucide-react'
import { useState } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { recruiterNavigationGroups } from '../../../config/recruiterNavigation'
import { useAuth } from '../../../hooks/useAuth'
import { useConnectUnreadCount } from '../../../hooks/useConnectUnreadCount'
import { formatConnectBadgeCount } from '../../../utils/connectEvents'
import RecruiterAccountMenu from './RecruiterAccountMenu'
import GJobLogo from '../../brand/GJobLogo'

type Props = { collapsed?: boolean; hoverExpanded?: boolean; onHoverChange?: (hovered: boolean) => void; onNavigate?: () => void; onToggleCollapse?: () => void; mobile?: boolean }

export default function RecruiterSidebar({ collapsed = false, hoverExpanded = false, onHoverChange, onNavigate, onToggleCollapse, mobile = false }: Props) {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const { user, logout } = useAuth()
  const { unreadCount: connectUnread, pendingCount: connectPending } = useConnectUnreadCount()
  const connectBadge = formatConnectBadgeCount(connectUnread, connectPending, 'RECRUITER')
  const [accountOpen, setAccountOpen] = useState(false)
  const compact = collapsed && !mobile
  const expanded = !compact || hoverExpanded
  const handleMouseEnter = () => { if (compact) onHoverChange?.(true) }
  const handleMouseLeave = () => { if (compact) onHoverChange?.(false) }
  const handleLogout = () => { logout(); setAccountOpen(false); onNavigate?.(); navigate('/login', { replace: true }) }

  return (
    <aside
      className={mobile ? 'flex h-full w-72 flex-col bg-[#F5F6FA]' : `sticky top-0 hidden h-screen min-w-0 flex-col border-r border-slate-200/80 bg-[#F5F6FA] lg:flex ${accountOpen ? 'z-40' : ''}`}
      aria-label="Điều hướng nhà tuyển dụng"
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      <div className={`flex h-[68px] items-center border-b border-slate-200/80 ${expanded ? 'px-5' : 'justify-center px-0'}`}>
        <Link
          to="/recruiter"
          onClick={onNavigate}
          className={`group flex min-w-0 items-center rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#49BBBD] ${expanded ? 'gap-3' : 'justify-center'}`}
          aria-label="GJob — Trang chủ tuyển dụng"
          title={compact && !hoverExpanded ? 'GJob' : undefined}
        >
          <GJobLogo palette="brand" variant={expanded ? 'wordmark' : 'mark'} className={expanded ? 'h-8 w-auto transition-transform duration-200 group-hover:scale-[1.03]' : 'h-9 w-9 transition-transform duration-200 group-hover:scale-105'} />
        </Link>
      </div>
      <nav className={`flex-1 overflow-y-auto py-5 ${expanded ? 'px-3' : 'px-2'}`} aria-label="Các khu vực nhà tuyển dụng">
        <div className={expanded ? 'space-y-6' : 'space-y-5'}>
          {recruiterNavigationGroups.map((group) => (
            <section key={group.label}>
              <p className={expanded ? 'px-3 text-xs font-normal text-slate-400 font-[Inter,sans-serif]' : 'sr-only'}>
                {group.label}
              </p>
              <div className={expanded ? 'mt-1.5 space-y-1' : 'space-y-2'}>
                {group.items.map(({ to, label, icon: Icon, isActive }) => {
                  const active = isActive(pathname)
                  const activeClass = 'bg-[#49BBBD] text-white font-medium shadow-xs'
                  const inactiveClass = 'text-slate-600 hover:bg-white/80 hover:text-slate-900'

                  const isConnectItem = to === '/recruiter/connect'
                  const linkClass = `group relative flex h-9.5 items-center rounded-xl text-sm transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#49BBBD] font-[Inter,sans-serif] ${expanded ? 'gap-3 px-3' : 'justify-center px-0'} ${active ? activeClass : inactiveClass}`
                  const content = (
                    <>
                      <Icon
                        size={17}
                        className={active ? 'text-white shrink-0' : 'text-slate-400 shrink-0 transition-colors group-hover:text-[#49BBBD]'}
                        aria-hidden="true"
                      />
                      <span className={expanded ? 'flex-1 truncate whitespace-nowrap transition-opacity duration-150 opacity-100' : 'sr-only'}>{label}</span>
                      {isConnectItem && connectBadge && (
                        expanded ? (
                          <span className={`inline-flex h-5 min-w-[20px] shrink-0 items-center justify-center rounded-full px-1.5 text-[10px] font-bold ${active ? 'bg-white text-[#49BBBD]' : 'bg-[#49BBBD] text-white'}`}>
                            {connectBadge}
                          </span>
                        ) : (
                          <span
                            className={`absolute right-1.5 top-1.5 h-2 w-2 rounded-full ring-2 ${active ? 'bg-white ring-[#49BBBD]' : 'bg-[#49BBBD] ring-[#F5F6FA]'}`}
                            aria-hidden="true"
                          />
                        )
                      )}
                    </>
                  )

                  if (isConnectItem) {
                    return (
                      <a
                        key={to}
                        href={to}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={onNavigate}
                        className={linkClass}
                        aria-label={!expanded ? label : undefined}
                        title={!expanded ? label : undefined}
                      >
                        {content}
                      </a>
                    )
                  }

                  return (
                    <NavLink
                      key={to}
                      to={to}
                      onClick={onNavigate}
                      className={linkClass}
                      aria-current={active ? 'page' : undefined}
                      aria-label={!expanded ? label : undefined}
                      title={!expanded ? label : undefined}
                    >
                      {content}
                    </NavLink>
                  )
                })}
              </div>
            </section>
          ))}
        </div>
      </nav>
      <div className={`border-t border-slate-200/80 py-3 ${expanded ? 'px-3' : 'px-2'}`}>
        {user && (
          <RecruiterAccountMenu
            name={user.full_name}
            email={user.email}
            avatarUrl={user.avatar_url}
            open={accountOpen}
            compact={!expanded}
            idSuffix={mobile ? 'mobile' : 'desktop'}
            onOpen={() => setAccountOpen(true)}
            onToggle={() => setAccountOpen((open) => !open)}
            onClose={() => setAccountOpen(false)}
            onNavigate={onNavigate}
            onLogout={handleLogout}
          />
        )}
        {!mobile && (
          <button
            type="button"
            onClick={onToggleCollapse}
            className={`mt-1 flex h-10 w-full items-center rounded-xl text-sm font-medium text-slate-600 transition-colors duration-150 hover:bg-[#49BBBD]/[0.08] hover:text-[#2b8789] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#49BBBD] ${expanded ? 'gap-3 px-3' : 'justify-center px-0'}`}
            aria-label={compact ? 'Mở rộng thanh điều hướng' : 'Thu gọn thanh điều hướng'}
            title={!expanded ? 'Mở rộng thanh điều hướng' : undefined}
          >
            {compact ? (
              <PanelLeftOpen size={18} aria-hidden="true" />
            ) : (
              <>
                <PanelLeftClose size={18} aria-hidden="true" />
                <span>Thu gọn</span>
              </>
            )}
          </button>
        )}
      </div>
    </aside>
  )
}
