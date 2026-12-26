import { Suspense, useEffect, useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import FeedbackIntentModal from '../components/feedback/FeedbackIntentModal'
import FeedbackModal from '../components/feedback/FeedbackModal'
import WorkspaceRouteFallback from '../components/feedback/WorkspaceRouteFallback'
import WorkspaceNavigationFeedback from '../components/motion/WorkspaceNavigationFeedback'
import WorkspaceScrollManager from '../components/motion/WorkspaceScrollManager'
import RecruiterMobileDrawer from '../components/recruiter/layout/RecruiterMobileDrawer'
import RecruiterQuickDock from '../components/recruiter/layout/RecruiterQuickDock'
import RecruiterSidebar from '../components/recruiter/layout/RecruiterSidebar'
import RecruiterTopbar from '../components/recruiter/layout/RecruiterTopbar'
import PageTransition from '../components/motion/PageTransition'
import { useSidebarCollapsed } from '../hooks/useSidebarCollapsed'

export default function RecruiterLayout() {
  const { pathname } = useLocation()
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [notificationOpen, setNotificationOpen] = useState(false)
  const [sidebarHovered, setSidebarHovered] = useState(false)
  const [sidebarCollapsed, setSidebarCollapsed] = useSidebarCollapsed('gjob.recruiter.sidebar-collapsed')
  const [intentOpen, setIntentOpen] = useState(false)
  const [feedbackOpen, setFeedbackOpen] = useState(false)

  useEffect(() => {
    const frame = requestAnimationFrame(() => { setDrawerOpen(false); setNotificationOpen(false) })
    return () => cancelAnimationFrame(frame)
  }, [pathname])

  useEffect(() => {
    const closeOnEscape = (event: KeyboardEvent) => { if (event.key === 'Escape') setDrawerOpen(false) }
    document.addEventListener('keydown', closeOnEscape)
    return () => document.removeEventListener('keydown', closeOnEscape)
  }, [])

  const toggleDrawer = () => { setDrawerOpen((open) => !open); setNotificationOpen(false) }
  const changeNotificationOpen = (open: boolean) => { setNotificationOpen(open); if (open) setDrawerOpen(false) }

  return (
    <div className={`recruiter-workspace min-h-screen bg-white font-recruiter lg:grid lg:transition-[grid-template-columns] lg:duration-[var(--motion-normal)] lg:ease-[var(--ease-gjob)] ${sidebarCollapsed && !sidebarHovered ? 'lg:grid-cols-[4.5rem_minmax(0,1fr)]' : 'lg:grid-cols-[15rem_minmax(0,1fr)]'}`}>
      <WorkspaceNavigationFeedback />
      <WorkspaceScrollManager />
      <RecruiterSidebar
        collapsed={sidebarCollapsed}
        hoverExpanded={sidebarHovered}
        onHoverChange={setSidebarHovered}
        onToggleCollapse={() => setSidebarCollapsed((collapsed) => !collapsed)}
      />
      <div className="min-w-0 flex flex-col">
        <RecruiterTopbar
          drawerOpen={drawerOpen}
          notificationOpen={notificationOpen}
          onToggleDrawer={toggleDrawer}
          onNotificationOpenChange={changeNotificationOpen}
        />
        <div className="min-w-0 flex-1">
          <PageTransition>
            <Suspense fallback={<WorkspaceRouteFallback />}>
              <Outlet />
            </Suspense>
          </PageTransition>
        </div>
      </div>
      <RecruiterMobileDrawer open={drawerOpen} onClose={() => setDrawerOpen(false)} />
      <RecruiterQuickDock onOpenFeedback={() => setIntentOpen(true)} />
      <FeedbackIntentModal
        open={intentOpen}
        onClose={() => setIntentOpen(false)}
        onSelectFeedback={() => setFeedbackOpen(true)}
        audience="recruiter"
      />
      <FeedbackModal
        open={feedbackOpen}
        onClose={() => setFeedbackOpen(false)}
        audience="recruiter"
      />
    </div>
  )
}
