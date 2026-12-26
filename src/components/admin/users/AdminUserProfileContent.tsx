import { CalendarClock, Clock3, Mail, MapPin, Phone, UserRound } from 'lucide-react'
import type { AdminUserDetail } from '../../../types/adminUser'
import { formatJobTimestamp } from '../../../utils/jobDisplay'
import AdminUserAvatar from './AdminUserAvatar'
import { AdminUserRoleBadge, AdminUserStatusBadge } from './AdminUserBadges'
import AdminUserStatusActions from './AdminUserStatusActions'

type AdminUserProfileContentProps = {
  user: AdminUserDetail
  isCurrentUser: boolean
  onUpdated: (user: AdminUserDetail, action: 'activate' | 'deactivate') => void
  onConflict: () => void
}

export default function AdminUserProfileContent({
  user,
  isCurrentUser,
  onUpdated,
  onConflict,
}: AdminUserProfileContentProps) {
  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-2xs">
      {/* Unified Header Row: Identity on left, Status Action on right */}
      <div className="p-6 sm:p-7">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div className="flex min-w-0 items-center gap-4">
            <AdminUserAvatar name={user.full_name} url={user.avatar_url} size="lg" />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="break-words text-xl font-bold tracking-tight text-[#1C1C1C] sm:text-2xl">
                  {user.full_name}
                </h1>
                <AdminUserRoleBadge role={user.role} />
                <AdminUserStatusBadge status={user.account_status} />
              </div>
              <p className="mt-1.5 flex items-center gap-1.5 break-all text-sm text-slate-500">
                <Mail size={14} className="shrink-0 text-slate-400" aria-hidden="true" />
                {user.email}
              </p>
            </div>
          </div>

          <div className="shrink-0">
            <AdminUserStatusActions
              user={user}
              isCurrentUser={isCurrentUser}
              compact
              onUpdated={onUpdated}
              onConflict={onConflict}
            />
          </div>
        </div>
      </div>

      {/* Balanced 4-Column Metadata Strip */}
      <dl className="grid grid-cols-1 divide-y divide-slate-100 border-t border-slate-100 bg-[#FAFBFD]/80 sm:grid-cols-2 lg:grid-cols-4 lg:divide-x lg:divide-y-0">
        <div className="flex items-center gap-3 px-5 py-4">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-black/[0.05] text-[#1C1C1C]">
            <Phone size={16} aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <dt className="text-[11px] font-medium text-slate-400">Số điện thoại</dt>
            <dd className="truncate text-sm font-semibold text-slate-900">
              {user.phone ? user.phone : <span className="font-normal italic text-slate-400">Chưa cập nhật</span>}
            </dd>
          </div>
        </div>

        <div className="flex items-center gap-3 px-5 py-4">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-black/[0.05] text-[#1C1C1C]">
            <MapPin size={16} aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <dt className="text-[11px] font-medium text-slate-400">Địa chỉ</dt>
            <dd className="truncate text-sm font-semibold text-slate-900" title={user.address ?? undefined}>
              {user.address ? user.address : <span className="font-normal italic text-slate-400">Chưa cập nhật</span>}
            </dd>
          </div>
        </div>

        <div className="flex items-center gap-3 px-5 py-4">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-black/[0.05] text-[#1C1C1C]">
            <CalendarClock size={16} aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <dt className="text-[11px] font-medium text-slate-400">Ngày tạo tài khoản</dt>
            <dd className="truncate text-sm font-semibold text-slate-900">
              {formatJobTimestamp(user.created_at)}
            </dd>
          </div>
        </div>

        <div className="flex items-center gap-3 px-5 py-4">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-black/[0.05] text-[#1C1C1C]">
            <Clock3 size={16} aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <dt className="text-[11px] font-medium text-slate-400">Cập nhật gần nhất</dt>
            <dd className="truncate text-sm font-semibold text-slate-900">
              {formatJobTimestamp(user.updated_at)}
            </dd>
          </div>
        </div>
      </dl>

      {/* Bio Strip */}
      <div className="flex items-start gap-3 border-t border-slate-100 px-6 py-4 text-sm">
        <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-black/[0.05] text-[#1C1C1C]">
          <UserRound size={15} aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <p className="text-[11px] font-medium text-slate-400">Giới thiệu</p>
          <p className="mt-0.5 whitespace-pre-wrap break-words leading-6 text-slate-700">
            {user.bio ? user.bio : <span className="italic text-slate-400">Chưa cập nhật</span>}
          </p>
        </div>
      </div>
    </section>
  )
}
