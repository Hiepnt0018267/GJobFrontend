import {
  AlertCircle,
  ArrowLeft,
  ArrowUpRight,
  BriefcaseBusiness,
  CalendarClock,
  Clock3,
  FileText,
  RefreshCw,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import AdminHeader from '../../components/admin/AdminHeader'
import AdminApplicationStatusBadge from '../../components/admin/audit/AdminApplicationStatusBadge'
import AdminCVPreviewReadOnly from '../../components/admin/audit/AdminCVPreviewReadOnly'
import AdminUserAvatar from '../../components/admin/users/AdminUserAvatar'
import { useDataRefreshVersion } from '../../hooks/useDataRefreshVersion'
import { adminAuditService } from '../../services/adminAuditService'
import type { AdminAuditApplicationDetail } from '../../types/adminAudit'
import { cvFileTypeLabel, formatFileSize } from '../../types/cv'
import { adminAuditErrorMessage, getApiErrorStatus } from '../../utils/apiError'
import { formatJobTimestamp } from '../../utils/jobDisplay'

function getReturnTo(state: unknown) {
  return state && typeof state === 'object' && 'returnTo' in state && typeof state.returnTo === 'string'
    ? state.returnTo
    : '/admin/applications'
}

function DetailSkeleton() {
  return (
    <div className="animate-pulse grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]" aria-busy="true">
      <div className="space-y-5">
        <div className="h-32 rounded-2xl border border-slate-200/80 bg-white" />
        <div className="h-64 rounded-2xl border border-slate-200/80 bg-white" />
      </div>
      <div className="h-96 rounded-2xl border border-slate-200/70 bg-[#F5F6FA]" />
    </div>
  )
}

export default function AdminApplicationDetailPage() {
  const { id } = useParams<{ id: string }>()
  const location = useLocation()
  const refreshVersion = useDataRefreshVersion()
  const [application, setApplication] = useState<AdminAuditApplicationDetail | null>(null)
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
    Promise.resolve()
      .then(() => {
        if (!preserveData) setIsLoading(true)
        setError(null)
        setIsNotFound(false)
        if (!id) throw new Error('missing-application-id')
        return adminAuditService.getApplication(id)
      })
      .then((response) => {
        if (active) setApplication(response)
      })
      .catch((requestError: unknown) => {
        if (!active) return
        setIsNotFound(
          (requestError instanceof Error && requestError.message === 'missing-application-id') ||
            getApiErrorStatus(requestError) === 404,
        )
        setError(
          requestError instanceof Error && requestError.message === 'missing-application-id'
            ? 'Đơn ứng tuyển không còn tồn tại.'
            : adminAuditErrorMessage(requestError, 'detail', 'application'),
        )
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

  const isUploaded = application?.cv.source_type === 'UPLOADED' || !application?.cv.template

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

        {isLoading && !application && (
          <div className="mt-5">
            <DetailSkeleton />
          </div>
        )}

        {!isLoading && error && !application && (
          <section
            role="alert"
            className="mt-5 rounded-2xl border border-slate-200/80 bg-white px-6 py-14 text-center shadow-2xs"
          >
            <AlertCircle className="mx-auto text-red-600" size={34} aria-hidden="true" />
            <h1 className="mt-4 text-xl font-bold text-slate-950">
              {isNotFound ? 'Đơn ứng tuyển không còn tồn tại.' : 'Không thể tải chi tiết đơn ứng tuyển.'}
            </h1>
            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">{error}</p>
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

        {application && (
          <section
            aria-label="Chi tiết đơn ứng tuyển"
            className="mt-5 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px]"
          >
            {/* Left Column: Candidate Header Card + CV Preview */}
            <div className="min-w-0 space-y-5">
              <header className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs sm:p-6">
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                  <div className="flex min-w-0 items-center gap-4">
                    <AdminUserAvatar
                      name={application.candidate.full_name}
                      url={application.candidate.avatar_url}
                      size="lg"
                    />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <h1 className="break-words text-xl font-bold tracking-tight text-[#1C1C1C] sm:text-2xl">
                          {application.candidate.full_name}
                        </h1>
                        <AdminApplicationStatusBadge status={application.status} />
                      </div>
                      <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 sm:text-sm">
                        <Link
                          to={`/admin/jobs/${application.job_id}`}
                          className="inline-flex items-center gap-1 font-medium text-slate-700 transition-colors hover:text-[#1C1C1C] hover:underline"
                        >
                          <BriefcaseBusiness size={14} className="text-[#1C1C1C]" aria-hidden="true" />
                          <span className="truncate">{application.job.title}</span>
                        </Link>
                        <span className="text-slate-300" aria-hidden="true">•</span>
                        <span className="inline-flex items-center gap-1">
                          <CalendarClock size={14} className="text-slate-400" aria-hidden="true" />
                          Nộp {formatJobTimestamp(application.created_at)}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </header>

              <article aria-labelledby="application-cv-preview" className="min-w-0">
                <h2 id="application-cv-preview" className="sr-only">
                  Xem CV
                </h2>
                <AdminCVPreviewReadOnly cv={application.cv} />
              </article>
            </div>

            {/* Right Column: Unified Sticky #F5F6FA Info Sidebar */}
            <aside
              aria-label="Thông tin liên quan"
              className="rounded-2xl border border-slate-200/70 bg-[#F5F6FA] p-5 lg:sticky lg:top-24"
            >
              <div className="divide-y divide-slate-200/70">
                {/* Candidate */}
                <div className="pb-5">
                  <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">Ứng viên</h2>
                  <Link
                    to={`/admin/users/${application.candidate_id}`}
                    className="group mt-2.5 flex items-start justify-between gap-2 text-sm font-bold text-[#1C1C1C] hover:underline"
                  >
                    <span className="break-words">{application.candidate.full_name}</span>
                    <ArrowUpRight
                      size={15}
                      className="mt-0.5 shrink-0 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#1C1C1C]"
                      aria-hidden="true"
                    />
                  </Link>
                  <p className="mt-1 break-all text-xs text-slate-500">{application.candidate.email}</p>
                </div>

                {/* Job */}
                <div className="py-5">
                  <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">Tin tuyển dụng</h2>
                  <Link
                    to={`/admin/jobs/${application.job_id}`}
                    className="group mt-2.5 flex items-start justify-between gap-2 text-sm font-bold text-[#1C1C1C] hover:underline"
                  >
                    <span className="break-words">{application.job.title}</span>
                    <ArrowUpRight
                      size={15}
                      className="mt-0.5 shrink-0 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#1C1C1C]"
                      aria-hidden="true"
                    />
                  </Link>
                  <p className="mt-1 break-words text-xs font-medium text-slate-500">
                    {application.job.company_name}
                  </p>
                </div>

                {/* CV & Timestamps */}
                <div className="pt-5">
                  <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">CV đã nộp</h2>
                  <Link
                    to={`/admin/cvs/${application.cv_id}`}
                    className="group mt-2.5 flex items-start justify-between gap-2 text-sm font-bold text-[#1C1C1C] hover:underline"
                  >
                    <span className="inline-flex min-w-0 items-start gap-1.5 break-words">
                      <FileText size={14} className="mt-0.5 shrink-0 text-slate-400" aria-hidden="true" />
                      <span>{application.cv.title}</span>
                    </span>
                    <ArrowUpRight
                      size={15}
                      className="mt-0.5 shrink-0 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#1C1C1C]"
                      aria-hidden="true"
                    />
                  </Link>
                  <p className="mt-1.5 text-xs text-slate-500">
                    {isUploaded
                      ? `${cvFileTypeLabel(application.cv.mime_type)} · ${formatFileSize(application.cv.file_size)}`
                      : `Mẫu: ${application.cv.template?.name}`}
                  </p>
                  <p className="mt-3.5 flex items-center gap-1.5 text-[11px] text-slate-500">
                    <Clock3 size={12} className="text-slate-400" aria-hidden="true" />
                    Cập nhật {formatJobTimestamp(application.updated_at)}
                  </p>
                </div>
              </div>
            </aside>
          </section>
        )}
      </main>
    </div>
  )
}
