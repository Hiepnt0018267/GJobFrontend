import { useContext } from 'react'
import { Building2, ChevronRight, CreditCard, ReceiptText, ShieldCheck, UserRound } from 'lucide-react'
import { Link } from 'react-router-dom'
import AccountSecurityForm from '../../components/account/AccountSecurityForm'
import { AuthContext } from '../../contexts/AuthContext'
import { useUserAvatar } from '../../hooks/useUserAvatar'

function initialsFromName(name: string | undefined): string {
  if (!name?.trim()) return 'R'
  const parts = name.trim().split(/\s+/)
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

export default function RecruiterSettingsPage() {
  const auth = useContext(AuthContext)
  const user = auth?.user ?? null
  const avatarBlobUrl = useUserAvatar(user?.avatar_url)

  return (
    <main className="mx-auto max-w-5xl bg-white px-4 py-8 font-[Inter,sans-serif] sm:px-6 lg:px-8 lg:py-10">
      <h1 className="text-2xl font-bold tracking-tight text-[#1C1C1C] sm:text-[28px]">
        Cài đặt
      </h1>

      <div className="mt-7 grid grid-cols-1 items-start gap-7 lg:grid-cols-[300px_minmax(0,1fr)] lg:gap-10">
        {/* ── Left Column: RateIt-Style Hero Profile Card + Minimal Vertical Nav ── */}
        <aside className="space-y-5">
          {/* Solid Corporate Teal Hero Card */}
          <div className="rounded-2xl bg-gradient-to-br from-[#49BBBD] to-[#35A7A9] p-5 text-white shadow-sm">
            <div className="flex items-center gap-3.5">
              {avatarBlobUrl ? (
                <img
                  src={avatarBlobUrl}
                  alt={user?.full_name ?? 'Ảnh đại diện'}
                  className="h-14 w-14 shrink-0 rounded-full object-cover ring-2 ring-white/25"
                />
              ) : (
                <div
                  className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-white/15 text-base font-bold text-white ring-2 ring-white/25"
                  aria-hidden="true"
                >
                  {user?.full_name ? initialsFromName(user.full_name) : <UserRound size={22} />}
                </div>
              )}

              <div className="min-w-0">
                <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-semibold text-white">
                  <Building2 size={11} aria-hidden="true" />
                  Nhà tuyển dụng
                </span>
                <p className="mt-1 truncate text-base font-bold leading-snug text-white">
                  {user?.full_name || 'Tài khoản Nhà tuyển dụng'}
                </p>
                <p className="truncate text-xs text-white/70">
                  {user?.email || 'Quản lý doanh nghiệp & bảo mật'}
                </p>
              </div>
            </div>

            <Link
              to="/recruiter/profile/edit"
              className="mt-4 inline-flex w-full items-center justify-center rounded-xl bg-white px-4 py-2.5 text-xs font-bold text-[#2b8789] transition-colors hover:bg-white/90"
            >
              Cập nhật hồ sơ công ty
            </Link>
          </div>

          {/* Borderless Vertical Category Menu (RateIt Subscriptions / Invoice / User Management pattern) */}
          <nav aria-label="Danh mục cài đặt nhà tuyển dụng" className="space-y-1">
            <div
              aria-current="page"
              className="flex items-center justify-between rounded-xl bg-[#F5F6FA] px-4 py-3 text-sm font-semibold text-[#49BBBD]"
            >
              <span className="flex items-center gap-3">
                <ShieldCheck size={17} aria-hidden="true" />
                Tài khoản &amp; Bảo mật
              </span>
              <ChevronRight size={16} aria-hidden="true" />
            </div>

            <Link
              to="/recruiter/plans"
              className="group flex items-center justify-between rounded-xl px-4 py-3 text-sm font-medium text-slate-500 transition-colors hover:bg-[#F5F6FA] hover:text-[#49BBBD]"
            >
              <span className="flex items-center gap-3">
                <CreditCard size={17} className="text-slate-400 group-hover:text-[#49BBBD]" aria-hidden="true" />
                Quản lý dịch vụ
              </span>
              <ChevronRight size={16} className="text-slate-400 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
            </Link>

            <Link
              to="/recruiter/payments"
              className="group flex items-center justify-between rounded-xl px-4 py-3 text-sm font-medium text-slate-500 transition-colors hover:bg-[#F5F6FA] hover:text-[#49BBBD]"
            >
              <span className="flex items-center gap-3">
                <ReceiptText size={17} className="text-slate-400 group-hover:text-[#49BBBD]" aria-hidden="true" />
                Lịch sử giao dịch
              </span>
              <ChevronRight size={16} className="text-slate-400 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
            </Link>
          </nav>
        </aside>

        {/* ── Right Column: Tonal Detail Card ── */}
        <AccountSecurityForm variant="recruiter" />
      </div>
    </main>
  )
}
