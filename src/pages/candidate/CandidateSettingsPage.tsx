import { useContext } from 'react'
import { Briefcase, ChevronRight, FileText, HelpCircle, ShieldCheck, UserRound } from 'lucide-react'
import { Link } from 'react-router-dom'
import AccountSecurityForm from '../../components/account/AccountSecurityForm'
import { AuthContext } from '../../contexts/AuthContext'
import { useUserAvatar } from '../../hooks/useUserAvatar'

function initialsFromName(name: string | undefined): string {
  if (!name?.trim()) return 'U'
  const parts = name.trim().split(/\s+/)
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

export default function CandidateSettingsPage() {
  const auth = useContext(AuthContext)
  const user = auth?.user ?? null
  const avatarBlobUrl = useUserAvatar(user?.avatar_url)

  return (
    <div className="min-h-[calc(100vh-64px)] bg-white">
      <main className="mx-auto max-w-5xl px-4 py-9 sm:px-6 lg:px-8 lg:py-12">
        <h1 className="text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
          Cài đặt
        </h1>

        <div className="mt-7 grid grid-cols-1 items-start gap-7 lg:grid-cols-[300px_minmax(0,1fr)] lg:gap-10">
          {/* ── Left Column: RateIt-Style Hero Profile Card + Minimal Vertical Nav ── */}
          <aside className="space-y-5">
            {/* Solid Teal Hero Card */}
            <div className="rounded-2xl bg-gradient-to-br from-[#2b8f91] to-[#49BBBD] p-5 text-white shadow-sm">
              <div className="flex items-center gap-3.5">
                {avatarBlobUrl ? (
                  <img
                    src={avatarBlobUrl}
                    alt={user?.full_name ?? 'Ảnh đại diện'}
                    className="h-14 w-14 shrink-0 rounded-full object-cover ring-2 ring-white/40"
                  />
                ) : (
                  <div
                    className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-white/20 text-base font-bold text-white ring-2 ring-white/35"
                    aria-hidden="true"
                  >
                    {user?.full_name ? initialsFromName(user.full_name) : <UserRound size={22} />}
                  </div>
                )}

                <div className="min-w-0">
                  <span className="inline-flex items-center gap-1 rounded-full bg-white/20 px-2.5 py-0.5 text-[11px] font-semibold text-white">
                    <Briefcase size={11} aria-hidden="true" />
                    Ứng viên
                  </span>
                  <p className="mt-1 truncate text-base font-bold leading-snug text-white">
                    {user?.full_name || 'Tài khoản Ứng viên'}
                  </p>
                  <p className="truncate text-xs text-white/80">
                    {user?.email || 'Quản lý hồ sơ & bảo mật'}
                  </p>
                </div>
              </div>

              <Link
                to="/candidate/profile"
                className="mt-4 inline-flex w-full items-center justify-center rounded-xl bg-white px-4 py-2.5 text-xs font-bold text-[#237577] shadow-2xs transition-colors hover:bg-teal-50"
              >
                Hoàn thiện hồ sơ cá nhân
              </Link>
            </div>

            {/* Borderless Vertical Category Menu */}
            <nav aria-label="Danh mục cài đặt ứng viên" className="space-y-1">
              <div
                aria-current="page"
                className="flex items-center justify-between rounded-xl bg-[#F5F6FA] px-4 py-3 text-sm font-semibold text-[#237577]"
              >
                <span className="flex items-center gap-3">
                  <ShieldCheck size={17} aria-hidden="true" />
                  Tài khoản &amp; Bảo mật
                </span>
                <ChevronRight size={16} aria-hidden="true" />
              </div>

              <Link
                to="/candidate/cvs"
                className="group flex items-center justify-between rounded-xl px-4 py-3 text-sm font-medium text-slate-500 transition-colors hover:bg-[#F5F6FA] hover:text-slate-900"
              >
                <span className="flex items-center gap-3">
                  <FileText size={17} className="text-slate-400 group-hover:text-slate-700" aria-hidden="true" />
                  Quản lý CV của tôi
                </span>
                <ChevronRight size={16} className="text-slate-400 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
              </Link>

              <Link
                to="/help"
                target="_blank"
                rel="noopener noreferrer"
                className="group flex items-center justify-between rounded-xl px-4 py-3 text-sm font-medium text-slate-500 transition-colors hover:bg-[#F5F6FA] hover:text-slate-900"
              >
                <span className="flex items-center gap-3">
                  <HelpCircle size={17} className="text-slate-400 group-hover:text-slate-700" aria-hidden="true" />
                  Trung tâm trợ giúp
                </span>
                <ChevronRight size={16} className="text-slate-400 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
              </Link>
            </nav>
          </aside>

          {/* ── Right Column: Tonal Detail Card ── */}
          <AccountSecurityForm variant="candidate" />
        </div>
      </main>
    </div>
  )
}
