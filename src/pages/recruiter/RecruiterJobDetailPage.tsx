import {
  AlertCircle,
  ArrowLeft,
  Banknote,
  BriefcaseBusiness,
  Building2,
  CalendarDays,
  Clock3,
  FilePenLine,
  FileText,
  Gift,
  GraduationCap,
  Laptop,
  Layers,
  ListChecks,
  MapPin,
  Sparkles,
  TrendingUp,
  UsersRound,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import JobStatusBadge from '../../components/recruiter/JobStatusBadge'
import { useDataRefreshVersion } from '../../hooks/useDataRefreshVersion'
import { recruiterJobService } from '../../services/recruiterJobService'
import type { RecruiterJob } from '../../types/job'
import { recruiterJobErrorMessage } from '../../utils/apiError'
import {
  employmentLabel,
  experienceRequirementLabel,
  formatJobTimestamp,
  formatSalary,
  getJobTaxonomyDisplay,
  levelLabel,
  workModeLabel,
} from '../../utils/jobDisplay'

function JobDetailSkeleton() {
  return (
    <div className="mt-5 animate-pulse space-y-6">
      <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white">
        <div className="p-6 sm:p-7">
          <div className="h-6 w-28 rounded-full bg-slate-200" />
          <div className="mt-4 h-8 w-2/3 rounded-lg bg-slate-200" />
          <div className="mt-3 h-4 w-48 rounded bg-slate-100" />
        </div>
        <div className="grid grid-cols-2 border-t border-slate-100 bg-[#FAFBFD] p-5 sm:grid-cols-4 gap-4">
          <div className="h-12 rounded-xl bg-slate-200/70" />
          <div className="h-12 rounded-xl bg-slate-200/70" />
          <div className="h-12 rounded-xl bg-slate-200/70" />
          <div className="h-12 rounded-xl bg-slate-200/70" />
        </div>
      </div>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="h-80 rounded-2xl border border-slate-200/80 bg-white" />
        <div className="h-72 rounded-2xl border border-slate-200/70 bg-[#F5F6FA]" />
      </div>
    </div>
  )
}

export default function RecruiterJobDetailPage() {
  const { id = '' } = useParams()
  const refreshVersion = useDataRefreshVersion()
  const [job, setJob] = useState<RecruiterJob | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [retryCount, setRetryCount] = useState(0)

  useEffect(() => {
    let active = true
    recruiterJobService
      .getMyJob(id)
      .then((value) => {
        if (active) {
          setJob(value)
          setError(null)
        }
      })
      .catch((requestError) => {
        if (active) setError(recruiterJobErrorMessage(requestError))
      })
    return () => {
      active = false
    }
  }, [id, refreshVersion, retryCount])

  const taxonomyDisplay = job ? getJobTaxonomyDisplay(job) : null
  const createdDateFormatted = job
    ? new Intl.DateTimeFormat('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' }).format(new Date(job.created_at))
    : ''
  const updatedTimestampFormatted = job ? formatJobTimestamp(job.updated_at) : ''

  return (
    <div className="min-h-screen bg-[#FAFBFD]">
      <main className="mx-auto max-w-6xl px-4 py-7 sm:px-6 lg:px-8">
        <Link
          to="/recruiter/jobs"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-500 transition-colors hover:text-[#49BBBD]"
        >
          <ArrowLeft size={16} aria-hidden="true" />
          Quản lý tin tuyển dụng
        </Link>

        {!job && !error && <JobDetailSkeleton />}

        {error && (
          <div role="alert" className="mt-5 rounded-2xl border border-slate-200/80 bg-white p-10 text-center shadow-2xs">
            <AlertCircle className="mx-auto text-red-500" size={32} aria-hidden="true" />
            <p className="mt-4 text-base font-semibold text-slate-900">{error}</p>
            <button
              type="button"
              onClick={() => {
                setError(null)
                setRetryCount((count) => count + 1)
              }}
              className="btn-press mt-5 inline-flex items-center justify-center rounded-xl bg-[#49BBBD] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#35A7A9]"
            >
              Thử lại
            </button>
          </div>
        )}

        {job && (
          <>
            {/* Clean SaaS Header Card + 4-Metric KPI Strip */}
            <section className="mt-5 overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-2xs">
              <div className="p-6 sm:p-7">
                <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-start">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <JobStatusBadge status={job.status} />
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-400">
                        <Clock3 size={13} aria-hidden="true" />
                        Cập nhật {updatedTimestampFormatted}
                      </span>
                    </div>

                    <h1 className="mt-3 text-2xl font-bold leading-snug tracking-tight text-slate-950 sm:text-[28px]">
                      {job.title}
                    </h1>

                    <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm text-slate-500">
                      <span className="inline-flex items-center gap-1.5 font-medium text-slate-700">
                        <Building2 size={15} className="text-[#49BBBD]" aria-hidden="true" />
                        {job.company_name}
                      </span>
                      <span className="text-slate-300" aria-hidden="true">•</span>
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin size={15} className="text-slate-400" aria-hidden="true" />
                        {job.location || 'Chưa cập nhật địa điểm'}
                      </span>
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-2.5">
                    {job.status !== 'CLOSED' && (
                      <Link
                        to={`/recruiter/jobs/${job.id}/edit`}
                        className="btn-press inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:border-[#49BBBD]/50 hover:bg-[#49BBBD]/5 hover:text-[#2b8789]"
                      >
                        <FilePenLine size={16} aria-hidden="true" />
                        Chỉnh sửa
                      </Link>
                    )}
                    <Link
                      to={`/recruiter/jobs/${job.id}/applications`}
                      className="btn-press inline-flex items-center justify-center gap-2 rounded-xl bg-[#49BBBD] px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#35A7A9]"
                    >
                      <UsersRound size={16} aria-hidden="true" />
                      Xem ứng viên
                    </Link>
                  </div>
                </div>
              </div>

              {/* 4 Key Metrics Strip */}
              <div className="grid grid-cols-2 divide-y divide-slate-100 border-t border-slate-100 bg-[#FAFBFD]/80 sm:grid-cols-4 sm:divide-x sm:divide-y-0">
                <div className="flex items-center gap-3 px-5 py-4">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#49BBBD]/12 text-[#2b8789]">
                    <Banknote size={17} aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[11px] font-medium text-slate-400">Mức lương</p>
                    <p className="truncate text-sm font-bold text-[#2b8789]">{formatSalary(job)}</p>
                  </div>
                </div>

                <div className="flex items-center gap-3 px-5 py-4">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#49BBBD]/12 text-[#2b8789]">
                    <UsersRound size={17} aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[11px] font-medium text-slate-400">Số lượng tuyển</p>
                    <p className="truncate text-sm font-semibold text-slate-900">{job.vacancies} vị trí</p>
                  </div>
                </div>

                <div className="flex items-center gap-3 px-5 py-4">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#49BBBD]/12 text-[#2b8789]">
                    <BriefcaseBusiness size={17} aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[11px] font-medium text-slate-400">Hình thức</p>
                    <p className="truncate text-sm font-semibold text-slate-900">{employmentLabel(job.employment_type)}</p>
                  </div>
                </div>

                <div className="flex items-center gap-3 px-5 py-4">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#49BBBD]/12 text-[#2b8789]">
                    <GraduationCap size={17} aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[11px] font-medium text-slate-400">Kinh nghiệm</p>
                    <p className="truncate text-sm font-semibold text-slate-900">
                      {experienceRequirementLabel(job.experience_requirement)}
                    </p>
                  </div>
                </div>
              </div>
            </section>

            {/* 2-Column Content: 70% JD Details + 30% RateIt Soft-Gray Sticky Sidebar */}
            <section className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
              {/* Left: Job Description Card */}
              <div className="space-y-7 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-2xs sm:p-8">
                <div>
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#49BBBD]/10 text-[#2b8789]">
                      <FileText size={16} aria-hidden="true" />
                    </span>
                    <h2 className="text-base font-bold text-slate-950 sm:text-lg">Mô tả công việc</h2>
                  </div>
                  <p className="mt-3.5 whitespace-pre-wrap text-sm leading-7 text-slate-600">{job.description}</p>
                </div>

                <div className="border-t border-slate-100 pt-7">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#49BBBD]/10 text-[#2b8789]">
                      <ListChecks size={16} aria-hidden="true" />
                    </span>
                    <h2 className="text-base font-bold text-slate-950 sm:text-lg">Yêu cầu ứng viên</h2>
                  </div>
                  <p className="mt-3.5 whitespace-pre-wrap text-sm leading-7 text-slate-600">
                    {job.requirements ? job.requirements : <span className="italic text-slate-400">Chưa cập nhật</span>}
                  </p>
                </div>

                <div className="border-t border-slate-100 pt-7">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#49BBBD]/10 text-[#2b8789]">
                      <Gift size={16} aria-hidden="true" />
                    </span>
                    <h2 className="text-base font-bold text-slate-950 sm:text-lg">Quyền lợi</h2>
                  </div>
                  <p className="mt-3.5 whitespace-pre-wrap text-sm leading-7 text-slate-600">
                    {job.benefits ? job.benefits : <span className="italic text-slate-400">Chưa cập nhật</span>}
                  </p>
                </div>

                {job.skills && job.skills.length > 0 && (
                  <div className="border-t border-slate-100 pt-7">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#49BBBD]/10 text-[#2b8789]">
                        <Sparkles size={16} aria-hidden="true" />
                      </span>
                      <h2 className="text-base font-bold text-slate-950 sm:text-lg">Kỹ năng yêu cầu</h2>
                    </div>
                    <div className="mt-3.5 flex flex-wrap gap-2">
                      {job.skills.map((skill) => (
                        <span
                          key={skill}
                          className="rounded-full border border-[#49BBBD]/25 bg-[#49BBBD]/10 px-3 py-1 text-xs font-semibold text-[#2b8789]"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Right: Sticky Summary Sidebar (#F5F6FA RateIt surface) */}
              <aside className="rounded-2xl border border-slate-200/70 bg-[#F5F6FA] p-6 lg:sticky lg:top-24">
                <h2 className="text-base font-bold text-slate-950">Thông tin chi tiết</h2>

                <dl className="mt-4 divide-y divide-slate-200/70 text-sm">
                  <div className="py-3.5 first:pt-0">
                    <dt className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                      <Layers size={14} className="text-slate-400" aria-hidden="true" />
                      Ngành nghề & Vị trí
                    </dt>
                    <dd className="mt-1.5 flex flex-wrap items-center gap-2 font-semibold text-slate-900">
                      <span>{taxonomyDisplay?.primaryName}</span>
                      {taxonomyDisplay?.isInactive && (
                        <span className="rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold text-amber-700 ring-1 ring-amber-200">
                          Tạm ẩn
                        </span>
                      )}
                    </dd>
                  </div>

                  <div className="py-3.5">
                    <dt className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                      <TrendingUp size={14} className="text-slate-400" aria-hidden="true" />
                      Cấp bậc
                    </dt>
                    <dd className="mt-1 font-semibold text-slate-900">{levelLabel(job.level)}</dd>
                  </div>

                  <div className="py-3.5">
                    <dt className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                      <Laptop size={14} className="text-slate-400" aria-hidden="true" />
                      Cách thức làm việc
                    </dt>
                    <dd className="mt-1 font-semibold text-slate-900">{workModeLabel(job.work_mode)}</dd>
                  </div>

                  <div className="py-3.5">
                    <dt className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                      <MapPin size={14} className="text-slate-400" aria-hidden="true" />
                      Địa điểm làm việc
                    </dt>
                    <dd className="mt-1 font-semibold text-slate-900">
                      {job.location ? job.location : <span className="font-normal italic text-slate-400">Chưa cập nhật</span>}
                    </dd>
                  </div>

                  <div className="py-3.5">
                    <dt className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                      <CalendarDays size={14} className="text-slate-400" aria-hidden="true" />
                      Ngày đăng tin
                    </dt>
                    <dd className="mt-1 font-semibold text-slate-900">{createdDateFormatted}</dd>
                  </div>

                  <div className="py-3.5 last:pb-0">
                    <dt className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                      <Clock3 size={14} className="text-slate-400" aria-hidden="true" />
                      Cập nhật gần nhất
                    </dt>
                    <dd className="mt-1 font-semibold text-slate-900">{updatedTimestampFormatted}</dd>
                  </div>
                </dl>
              </aside>
            </section>
          </>
        )}
      </main>
    </div>
  )
}
