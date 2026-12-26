import {
  Banknote,
  BriefcaseBusiness,
  Building2,
  CalendarDays,
  Clock3,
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
import AdminJobModerationActions from './AdminJobModerationActions'
import AdminJobPublisherInfo from './AdminJobPublisherInfo'
import AdminJobStatusBadge from './AdminJobStatusBadge'
import type { AdminJob } from '../../../types/adminJob'
import {
  employmentLabel,
  experienceRequirementLabel,
  formatJobTimestamp,
  formatSalary,
  getJobTaxonomyDisplay,
  levelLabel,
  workModeLabel,
} from '../../../utils/jobDisplay'

type AdminJobReviewContentProps = {
  job: AdminJob
  onUpdated: (job: AdminJob, action: 'approve' | 'reject') => void
  onConflict: () => void
}

export default function AdminJobReviewContent({ job, onUpdated, onConflict }: AdminJobReviewContentProps) {
  const taxonomyDisplay = getJobTaxonomyDisplay(job)
  const createdDateFormatted = new Intl.DateTimeFormat('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(new Date(job.created_at))

  return (
    <div className="space-y-6">
      {/* Clean SaaS Header Card + 4-Metric KPI Strip (Admin Monochrome) */}
      <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-2xs">
        <div className="p-6 sm:p-7">
          <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-start">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2.5">
                <AdminJobStatusBadge status={job.status} />
                <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-400">
                  <Clock3 size={13} aria-hidden="true" />
                  Cập nhật {formatJobTimestamp(job.updated_at)}
                </span>
              </div>

              <h1 className="mt-3 break-words text-2xl font-bold leading-snug tracking-tight text-[#1C1C1C] sm:text-[28px]">
                {job.title}
              </h1>

              <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm text-slate-500">
                <span className="inline-flex items-center gap-1.5 font-medium text-slate-700">
                  <Building2 size={15} className="text-[#1C1C1C]" aria-hidden="true" />
                  {job.company_name}
                </span>
                <span className="text-slate-300" aria-hidden="true">•</span>
                <span className="inline-flex items-center gap-1.5">
                  <MapPin size={15} className="text-slate-400" aria-hidden="true" />
                  {job.location || 'Chưa cập nhật địa điểm'}
                </span>
              </div>
            </div>

            <div className="w-full shrink-0 rounded-2xl border border-slate-200/70 bg-[#F5F6FA] p-4 lg:w-auto lg:min-w-[290px] lg:max-w-sm">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Quyết định kiểm duyệt
              </h2>
              <div className="mt-2.5">
                <AdminJobModerationActions job={job} onUpdated={onUpdated} onConflict={onConflict} />
              </div>
            </div>
          </div>
        </div>

        {/* 4 Key Metrics Strip */}
        <div className="grid grid-cols-2 divide-y divide-slate-100 border-t border-slate-100 bg-[#FAFBFD]/80 sm:grid-cols-4 sm:divide-x sm:divide-y-0">
          <div className="flex items-center gap-3 px-5 py-4">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-black/[0.05] text-[#1C1C1C]">
              <Banknote size={17} aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="text-[11px] font-medium text-slate-400">Mức lương</p>
              <p className="truncate text-sm font-bold text-[#1C1C1C]">{formatSalary(job)}</p>
            </div>
          </div>

          <div className="flex items-center gap-3 px-5 py-4">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-black/[0.05] text-[#1C1C1C]">
              <UsersRound size={17} aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="text-[11px] font-medium text-slate-400">Số lượng tuyển</p>
              <p className="truncate text-sm font-semibold text-slate-900">{job.vacancies} vị trí</p>
            </div>
          </div>

          <div className="flex items-center gap-3 px-5 py-4">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-black/[0.05] text-[#1C1C1C]">
              <BriefcaseBusiness size={17} aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="text-[11px] font-medium text-slate-400">Hình thức</p>
              <p className="truncate text-sm font-semibold text-slate-900">{employmentLabel(job.employment_type)}</p>
            </div>
          </div>

          <div className="flex items-center gap-3 px-5 py-4">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-black/[0.05] text-[#1C1C1C]">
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

      {/* 2-Column Content: 70% JD Details + 30% Sticky #F5F6FA Audit Sidebar */}
      <section className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <article className="space-y-7 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-2xs sm:p-8">
          <section>
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-black/[0.05] text-[#1C1C1C]">
                <FileText size={16} aria-hidden="true" />
              </span>
              <h2 className="text-base font-bold text-slate-950 sm:text-lg">Mô tả công việc</h2>
            </div>
            <p className="mt-3.5 whitespace-pre-wrap break-words text-sm leading-7 text-slate-600">{job.description}</p>
          </section>

          <section className="border-t border-slate-100 pt-7">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-black/[0.05] text-[#1C1C1C]">
                <ListChecks size={16} aria-hidden="true" />
              </span>
              <h2 className="text-base font-bold text-slate-950 sm:text-lg">Yêu cầu ứng viên</h2>
            </div>
            <p className="mt-3.5 whitespace-pre-wrap break-words text-sm leading-7 text-slate-600">
              {job.requirements ? job.requirements : <span className="italic text-slate-400">Chưa cập nhật</span>}
            </p>
          </section>

          <section className="border-t border-slate-100 pt-7">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-black/[0.05] text-[#1C1C1C]">
                <Gift size={16} aria-hidden="true" />
              </span>
              <h2 className="text-base font-bold text-slate-950 sm:text-lg">Quyền lợi</h2>
            </div>
            <p className="mt-3.5 whitespace-pre-wrap break-words text-sm leading-7 text-slate-600">
              {job.benefits ? job.benefits : <span className="italic text-slate-400">Chưa cập nhật</span>}
            </p>
          </section>

          {job.skills && job.skills.length > 0 && (
            <section className="border-t border-slate-100 pt-7">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-black/[0.05] text-[#1C1C1C]">
                  <Sparkles size={16} aria-hidden="true" />
                </span>
                <h2 className="text-base font-bold text-slate-950 sm:text-lg">Kỹ năng yêu cầu</h2>
              </div>
              <div className="mt-3.5 flex flex-wrap gap-2">
                {job.skills.map((skill) => (
                  <span
                    key={skill}
                    className="rounded-full border border-black/[0.08] bg-black/[0.04] px-3 py-1 text-xs font-semibold text-[#1C1C1C]"
                  >
                    {skill}
                  </span>
                ))}
              </div>
            </section>
          )}
        </article>

        <div className="space-y-5 lg:sticky lg:top-24">
          <aside className="rounded-2xl border border-slate-200/70 bg-[#F5F6FA] p-6">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">Thông tin kiểm duyệt</h2>
            <dl className="mt-4 divide-y divide-slate-200/70 text-sm">
              <div className="py-3.5 first:pt-0">
                <dt className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                  <Layers size={14} className="text-slate-400" aria-hidden="true" />
                  Ngành nghề &amp; Vị trí
                </dt>
                <dd className="mt-1.5 flex flex-wrap items-center gap-2 font-semibold text-slate-900">
                  <span>{taxonomyDisplay.primaryName}</span>
                  {taxonomyDisplay.isInactive && (
                    <span className="rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold text-amber-700 ring-1 ring-amber-200">
                      Danh mục tạm ẩn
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
                <dd className="mt-1 font-semibold text-slate-900">{formatJobTimestamp(job.updated_at)}</dd>
              </div>
            </dl>
          </aside>

          <AdminJobPublisherInfo job={job} />
        </div>
      </section>
    </div>
  )
}
