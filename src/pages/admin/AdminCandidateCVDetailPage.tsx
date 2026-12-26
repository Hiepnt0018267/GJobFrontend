/* eslint-disable react-hooks/set-state-in-effect */
import {
  AlertCircle,
  ArrowLeft,
  ArrowUpRight,
  CalendarClock,
  FileText,
  RefreshCw,
  Star,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import AdminHeader from '../../components/admin/AdminHeader'
import AdminCVPreviewReadOnly from '../../components/admin/audit/AdminCVPreviewReadOnly'
import AdminUserAvatar from '../../components/admin/users/AdminUserAvatar'
import { useDataRefreshVersion } from '../../hooks/useDataRefreshVersion'
import { adminAuditService } from '../../services/adminAuditService'
import type { AdminAuditCVDetail } from '../../types/adminAudit'
import { cvFileTypeLabel, formatFileSize } from '../../types/cv'
import { adminAuditErrorMessage, getApiErrorStatus } from '../../utils/apiError'
import { formatJobTimestamp } from '../../utils/jobDisplay'

const getReturnTo = (state: unknown) =>
  state && typeof state === 'object' && 'returnTo' in state && typeof state.returnTo === 'string'
    ? state.returnTo
    : '/admin/cvs'

export default function AdminCandidateCVDetailPage() {
  const { id } = useParams<{ id: string }>()
  const location = useLocation()
  const refreshVersion = useDataRefreshVersion()
  const [cv, setCV] = useState<AdminAuditCVDetail | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [isNotFound, setIsNotFound] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [requestVersion, setRequestVersion] = useState(0)
  const keepVisible = useRef(false)
  const returnTo = getReturnTo(location.state)

  useEffect(() => {
    let active = true
    const preserveData = keepVisible.current
    keepVisible.current = false
    if (!preserveData) setIsLoading(true)
    setError(null)
    setIsNotFound(false)
    if (!id) {
      setError('CV ứng viên không còn tồn tại.')
      setIsNotFound(true)
      setIsLoading(false)
      return () => {
        active = false
      }
    }
    adminAuditService
      .getCandidateCV(id)
      .then((response) => {
        if (active) setCV(response)
      })
      .catch((requestError: unknown) => {
        if (!active) return
        setIsNotFound(getApiErrorStatus(requestError) === 404)
        setError(adminAuditErrorMessage(requestError, 'detail', 'cv'))
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })
    return () => {
      active = false
    }
  }, [id, refreshVersion, requestVersion])

  const reload = (preserveData = false) => {
    keepVisible.current = preserveData
    setRequestVersion((version) => version + 1)
  }
  const isUploaded = cv?.source_type === 'UPLOADED' || !cv?.template

  return (
    <div className="min-h-screen bg-[#FAFBFD]">
      <AdminHeader />
      <main className="mx-auto max-w-6xl px-4 py-7 sm:px-6 lg:px-8">
        <Link
          to={returnTo}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-500 transition-colors hover:text-[#1C1C1C]"
        >
          <ArrowLeft size={16} aria-hidden="true" />
          Quay lại danh sách
        </Link>

        {isLoading && !cv && (
          <div className="mt-5 animate-pulse grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]" aria-busy="true">
            <div className="space-y-5">
              <div className="h-28 rounded-2xl border border-slate-200/80 bg-white" />
              <div className="h-[520px] rounded-2xl border border-slate-200/80 bg-white" />
            </div>
            <div className="h-72 rounded-2xl border border-slate-200/70 bg-[#F5F6FA]" />
          </div>
        )}

        {!isLoading && error && !cv && (
          <section
            role="alert"
            className="mt-5 rounded-2xl border border-slate-200/80 bg-white px-6 py-14 text-center shadow-2xs"
          >
            <AlertCircle className="mx-auto text-red-600" size={34} aria-hidden="true" />
            <h1 className="mt-4 text-xl font-bold text-slate-950">
              {isNotFound ? 'CV ứng viên không còn tồn tại.' : 'Không thể tải chi tiết CV.'}
            </h1>
            <p className="mt-2 text-sm text-slate-500">{error}</p>
            {!isNotFound && (
              <button
                type="button"
                onClick={() => reload()}
                className="btn-press mt-6 inline-flex items-center gap-2 rounded-xl bg-[#1C1C1C] px-4 py-2.5 text-sm font-semibold text-white hover:bg-black"
              >
                <RefreshCw size={16} aria-hidden="true" />
                Thử lại
              </button>
            )}
          </section>
        )}

        {cv && (
          <section className="mt-5 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
            {/* Left Column: Clean CV Header + Read-Only Preview */}
            <div className="min-w-0 space-y-5">
              <header className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs sm:p-6">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h1 className="break-words text-xl font-bold tracking-tight text-[#1C1C1C] sm:text-2xl">
                    {cv.title}
                  </h1>
                  {cv.is_default && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-800 ring-1 ring-amber-200/80">
                      <Star size={12} aria-hidden="true" />
                      CV mặc định
                    </span>
                  )}
                </div>
                <p className="mt-1.5 inline-flex items-center gap-1.5 text-xs text-slate-500">
                  <CalendarClock size={14} className="text-slate-400" aria-hidden="true" />
                  Cập nhật {formatJobTimestamp(cv.updated_at)}
                </p>
              </header>

              <article aria-labelledby="cv-audit-preview" className="min-w-0">
                <h2 id="cv-audit-preview" className="sr-only">
                  Nội dung CV
                </h2>
                <AdminCVPreviewReadOnly cv={cv} />
              </article>
            </div>

            {/* Right Column: Sticky #F5F6FA Metadata Sidebar */}
            <aside className="rounded-2xl border border-slate-200/70 bg-[#F5F6FA] p-5 lg:sticky lg:top-24">
              <div className="divide-y divide-slate-200/70">
                <div className="pb-5">
                  <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">Chủ sở hữu</h2>
                  <div className="mt-3 flex items-center gap-3">
                    <AdminUserAvatar name={cv.candidate.full_name} url={cv.candidate.avatar_url} size="sm" />
                    <div className="min-w-0 flex-1">
                      <Link
                        to={`/admin/users/${cv.candidate_id}`}
                        className="group inline-flex max-w-full items-center gap-1 text-sm font-bold text-[#1C1C1C] hover:underline"
                      >
                        <span className="truncate">{cv.candidate.full_name}</span>
                        <ArrowUpRight size={14} className="shrink-0 text-slate-400 group-hover:text-[#1C1C1C]" aria-hidden="true" />
                      </Link>
                      <p className="truncate text-xs text-slate-500">{cv.candidate.email}</p>
                    </div>
                  </div>
                </div>

                <div className="pt-5">
                  <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    {isUploaded ? 'Thông tin tệp CV' : 'Mẫu CV đang tham chiếu'}
                  </h2>
                  {isUploaded ? (
                    <div className="mt-3 space-y-1.5 text-xs text-slate-600">
                      <p className="flex items-start gap-1.5 font-semibold text-slate-900">
                        <FileText size={14} className="mt-0.5 shrink-0 text-slate-400" aria-hidden="true" />
                        <span className="break-words">{cv.original_filename || cv.title}</span>
                      </p>
                      <p className="text-slate-500">
                        {cvFileTypeLabel(cv.mime_type)} · {formatFileSize(cv.file_size)}
                      </p>
                    </div>
                  ) : (
                    <div className="mt-3">
                      <p className="break-words text-sm font-bold text-slate-900">{cv.template?.name}</p>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-semibold text-slate-700 ring-1 ring-slate-200/80">
                          {cv.template?.layout_key}
                        </span>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                            cv.template?.is_active
                              ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/80'
                              : 'bg-slate-200/70 text-slate-600'
                          }`}
                        >
                          {cv.template?.is_active ? 'Đang hoạt động' : 'Ngừng hoạt động'}
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </aside>
          </section>
        )}
      </main>
    </div>
  )
}
