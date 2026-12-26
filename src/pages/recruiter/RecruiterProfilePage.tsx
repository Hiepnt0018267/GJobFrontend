import {
  AlertCircle,
  Building2,
  Camera,
  CheckCircle2,
  Edit3,
  ExternalLink,
  FileText,
  Globe2,
  Mail,
  MapPin,
  Phone,
  Users,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import AccountAvatarDialog from '../../components/common/AccountAvatarDialog'
import { useDataRefreshVersion } from '../../hooks/useDataRefreshVersion'
import { useUserAvatar } from '../../hooks/useUserAvatar'
import { recruiterService } from '../../services/recruiterService'
import type { RecruiterProfile } from '../../types/recruiter'
import { recruiterErrorMessage } from '../../utils/apiError'
import { safeExternalUrl, safeImageUrl } from '../../utils/publicUrl'

const missing = (value: string | number | null) =>
  value === null || value === '' ? <span className="font-normal italic text-slate-400">Chưa cập nhật</span> : value

function ProfileSkeleton() {
  return (
    <div className="animate-pulse grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
      <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white">
        <div className="p-6 sm:p-7">
          <div className="flex items-center gap-4">
            <div className="h-16 w-16 rounded-2xl bg-slate-200" />
            <div className="space-y-2.5 flex-1">
              <div className="h-5 w-36 rounded-full bg-slate-200" />
              <div className="h-7 w-56 rounded-lg bg-slate-200" />
            </div>
          </div>
        </div>
        <div className="grid grid-cols-3 gap-4 border-y border-slate-100 bg-[#FAFBFD] p-5">
          <div className="h-11 rounded-xl bg-slate-200/70" />
          <div className="h-11 rounded-xl bg-slate-200/70" />
          <div className="h-11 rounded-xl bg-slate-200/70" />
        </div>
        <div className="p-6 sm:p-7 space-y-4">
          <div className="h-5 w-40 rounded bg-slate-200" />
          <div className="h-20 rounded-xl bg-slate-100" />
        </div>
      </div>
      <div className="h-80 rounded-2xl border border-slate-200/70 bg-[#F5F6FA]" />
    </div>
  )
}

export default function RecruiterProfilePage() {
  const refreshVersion = useDataRefreshVersion()
  const [profile, setProfile] = useState<RecruiterProfile | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [retry, setRetry] = useState(0)
  const [avatarDialogOpen, setAvatarDialogOpen] = useState(false)

  const avatarBlobUrl = useUserAvatar(profile?.avatar_url)

  useEffect(() => {
    let active = true
    recruiterService
      .getMyRecruiterProfile()
      .then((data) => {
        if (active) {
          setProfile(data)
          setError(null)
        }
      })
      .catch((requestError) => {
        if (active) setError(recruiterErrorMessage(requestError))
      })
    return () => {
      active = false
    }
  }, [refreshVersion, retry])

  const companyLogo = profile ? safeImageUrl(profile.company_logo_url) : null
  const websiteHref = profile ? safeExternalUrl(profile.company_website) : null
  const initials = (profile?.full_name ?? 'N')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('')

  return (
    <div className="min-h-screen bg-[#FAFBFD]">
      <main className="mx-auto max-w-6xl px-4 py-7 sm:px-6 lg:px-8">
        {!profile && !error && <ProfileSkeleton />}

        {error && (
          <div role="alert" className="rounded-2xl border border-slate-200/80 bg-white p-10 text-center shadow-2xs">
            <AlertCircle className="mx-auto text-red-500" size={32} aria-hidden="true" />
            <h1 className="mt-4 text-lg font-bold text-slate-900">Không thể tải hồ sơ</h1>
            <p className="mt-1.5 text-sm text-slate-500">{error}</p>
            <button
              type="button"
              onClick={() => {
                setError(null)
                setRetry((value) => value + 1)
              }}
              className="btn-press mt-5 rounded-xl bg-[#49BBBD] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#35A7A9]"
            >
              Thử lại
            </button>
          </div>
        )}

        {profile && (
          <>
            <section className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
              {/* Left Column: Clean White Company Profile Card */}
              <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-2xs">
                {/* Company Header */}
                <div className="p-6 sm:p-7">
                  <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                    <div className="flex min-w-0 items-center gap-4">
                      <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-1.5 shadow-2xs">
                        {companyLogo ? (
                          <img
                            src={companyLogo}
                            alt="Logo công ty"
                            className="h-full w-full object-contain"
                          />
                        ) : (
                          <span className="flex h-full w-full items-center justify-center rounded-xl bg-[#49BBBD]/12 text-lg font-bold text-[#2b8789]">
                            {(profile.company_name ?? profile.full_name).charAt(0).toUpperCase()}
                          </span>
                        )}
                      </div>

                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <h1 className="break-words text-xl font-bold tracking-tight text-slate-950 sm:text-2xl">
                            {profile.company_name || 'Chưa cập nhật tên công ty'}
                          </h1>
                          {profile.profile_completed ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-200/80">
                              <CheckCircle2 size={12} aria-hidden="true" />
                              Đủ điều kiện đăng tin
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800 ring-1 ring-inset ring-amber-200/80">
                              <AlertCircle size={12} aria-hidden="true" />
                              Còn thiếu {profile.missing_required_fields.length} thông tin
                            </span>
                          )}
                        </div>
                        <p className="mt-1 text-xs text-slate-500">
                          Thông tin được hiển thị công khai với ứng viên.
                        </p>
                      </div>
                    </div>

                    <Link
                      to="/recruiter/profile/edit"
                      className="btn-press inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[#49BBBD] px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#35A7A9]"
                    >
                      <Edit3 size={15} aria-hidden="true" />
                      Cập nhật hồ sơ
                    </Link>
                  </div>
                </div>

                {/* 3-Column Company Facts Strip */}
                <dl className="grid divide-y divide-slate-100 border-y border-slate-100 bg-[#FAFBFD]/80 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
                  <div className="flex items-center gap-3 px-5 py-4">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#49BBBD]/12 text-[#2b8789]">
                      <Globe2 size={16} aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <dt className="text-[11px] font-medium text-slate-400">Website</dt>
                      <dd className="mt-0.5 truncate text-sm font-semibold text-slate-900">
                        {websiteHref ? (
                          <a
                            href={websiteHref}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex max-w-full items-center gap-1 text-[#2b8789] hover:text-[#49BBBD] hover:underline"
                          >
                            <span className="truncate">{profile.company_website}</span>
                            <ExternalLink size={12} className="shrink-0" aria-hidden="true" />
                          </a>
                        ) : (
                          missing(profile.company_website)
                        )}
                      </dd>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 px-5 py-4">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#49BBBD]/12 text-[#2b8789]">
                      <Users size={16} aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <dt className="text-[11px] font-medium text-slate-400">Quy mô</dt>
                      <dd className="mt-0.5 truncate text-sm font-semibold text-slate-900">
                        {profile.company_size ? `${profile.company_size} nhân sự` : missing(null)}
                      </dd>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 px-5 py-4">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#49BBBD]/12 text-[#2b8789]">
                      <Building2 size={16} aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <dt className="text-[11px] font-medium text-slate-400">Ngành nghề</dt>
                      <dd className="mt-0.5 truncate text-sm font-semibold text-slate-900">
                        {missing(profile.industry)}
                      </dd>
                    </div>
                  </div>
                </dl>

                {/* Address & Company Description */}
                <div className="space-y-6 p-6 sm:p-7">
                  <div>
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#49BBBD]/10 text-[#2b8789]">
                        <MapPin size={15} aria-hidden="true" />
                      </span>
                      <h2 className="text-sm font-bold text-slate-950 sm:text-base">Địa chỉ trụ sở</h2>
                    </div>
                    <p className="mt-2.5 text-sm leading-6 text-slate-700">
                      {missing(profile.company_address)}
                    </p>
                  </div>

                  <div className="border-t border-slate-100 pt-6">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#49BBBD]/10 text-[#2b8789]">
                        <FileText size={15} aria-hidden="true" />
                      </span>
                      <h2 className="text-sm font-bold text-slate-950 sm:text-base">Giới thiệu công ty</h2>
                    </div>
                    <p className="mt-2.5 whitespace-pre-wrap text-sm leading-7 text-slate-600">
                      {missing(profile.company_description)}
                    </p>
                  </div>
                </div>
              </div>

              {/* Right Column: Side-by-Side RateIt Personal Account Card (#F5F6FA) */}
              <aside className="rounded-2xl border border-slate-200/70 bg-[#F5F6FA] p-6 lg:sticky lg:top-24">
                <div className="flex flex-col items-center border-b border-slate-200/70 pb-5 text-center">
                  <button
                    type="button"
                    onClick={() => setAvatarDialogOpen(true)}
                    aria-label={profile.avatar_url ? 'Đổi ảnh đại diện' : 'Thêm ảnh đại diện'}
                    className="group relative flex h-20 w-20 items-center justify-center rounded-full border-2 border-white bg-[#49BBBD] text-xl font-bold text-white shadow-sm ring-1 ring-slate-200/80 transition-transform hover:scale-[1.02] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#49BBBD]"
                  >
                    {avatarBlobUrl ? (
                      <img
                        src={avatarBlobUrl}
                        alt={`Ảnh đại diện của ${profile.full_name}`}
                        className="h-full w-full rounded-full object-cover object-center"
                      />
                    ) : (
                      <span className="select-none">{initials}</span>
                    )}
                    <span className="absolute inset-0 flex items-center justify-center rounded-full bg-slate-950/45 text-white opacity-0 transition-opacity duration-150 group-hover:opacity-100 group-focus-visible:opacity-100">
                      <Camera size={18} aria-hidden="true" />
                    </span>
                    <span
                      aria-hidden="true"
                      className="absolute -bottom-0.5 -right-0.5 flex h-7 w-7 items-center justify-center rounded-full border-2 border-[#F5F6FA] bg-white text-[#2b8789] shadow-xs transition-colors group-hover:bg-[#49BBBD] group-hover:text-white"
                    >
                      <Camera size={13} />
                    </span>
                  </button>

                  <h2 className="mt-3.5 text-base font-bold text-slate-950">{profile.full_name}</h2>
                  <span className="mt-1 inline-flex rounded-full bg-[#49BBBD]/12 px-2.5 py-0.5 text-[11px] font-semibold text-[#2b8789]">
                    Người phụ trách tài khoản
                  </span>
                </div>

                <div className="pt-5">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    Thông tin cá nhân
                  </h3>
                  <p className="mt-1.5 text-xs leading-5 text-slate-500">
                    Thông tin của người phụ trách tài khoản, được quản lý tách biệt với hồ sơ công ty.
                  </p>

                  <dl className="mt-4 space-y-3.5 text-sm">
                    <div className="flex items-start gap-2.5">
                      <Phone size={15} className="mt-0.5 shrink-0 text-slate-400" aria-hidden="true" />
                      <div className="min-w-0">
                        <dt className="text-[11px] font-medium text-slate-400">Điện thoại</dt>
                        <dd className="mt-0.5 font-semibold text-slate-900">{missing(profile.phone)}</dd>
                      </div>
                    </div>

                    <div className="flex items-start gap-2.5">
                      <Mail size={15} className="mt-0.5 shrink-0 text-slate-400" aria-hidden="true" />
                      <div className="min-w-0">
                        <dt className="text-[11px] font-medium text-slate-400">Email đăng nhập</dt>
                        <dd className="mt-0.5 break-all font-semibold text-slate-900">{profile.email}</dd>
                      </div>
                    </div>
                  </dl>
                </div>
              </aside>
            </section>

            <AccountAvatarDialog
              open={avatarDialogOpen}
              onClose={() => setAvatarDialogOpen(false)}
              fullName={profile.full_name}
              avatarUrl={profile.avatar_url}
              variant="recruiter"
            />
          </>
        )}
      </main>
    </div>
  )
}
