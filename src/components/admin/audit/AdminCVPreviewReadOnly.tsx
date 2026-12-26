import { FileText } from 'lucide-react'
import CVBuilderPreview from '../../cv/CVBuilderPreview'
import type { AdminAuditCVDetail } from '../../../types/adminAudit'
import { cvFileTypeLabel, formatFileSize, type CVCreateRequest } from '../../../types/cv'

type Props = { cv: AdminAuditCVDetail }

function toPreviewData(cv: AdminAuditCVDetail): CVCreateRequest {
  return {
    title: cv.title,
    template_id: cv.template_id ?? '',
    personal_info: cv.personal_info,
    career_objective: cv.career_objective,
    educations: cv.educations,
    experiences: cv.experiences,
    skills: cv.skills,
    projects: cv.projects,
    certificates: cv.certificates,
    languages: cv.languages,
  }
}

export default function AdminCVPreviewReadOnly({ cv }: Props) {
  if (cv.source_type === 'UPLOADED' || !cv.template) {
    return (
      <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs sm:p-6">
        <div className="flex items-center gap-3.5">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-black/[0.05] text-[#1C1C1C]">
            <FileText size={20} aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Tệp CV tải lên
            </p>
            <h3 className="mt-0.5 truncate text-base font-bold text-slate-950">
              {cv.original_filename || cv.title}
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              {cvFileTypeLabel(cv.mime_type)} · {formatFileSize(cv.file_size)}
            </p>
          </div>
        </div>
      </section>
    )
  }

  return (
    <CVBuilderPreview
      cv={toPreviewData(cv)}
      template={cv.template}
      hasManagedPhoto={cv.has_managed_photo}
      photoEndpoint={`/api/v1/admin/cvs/${cv.id}/photo`}
      photoVersion={cv.updated_at}
      className="overflow-hidden rounded-2xl border border-slate-200/80 shadow-2xs"
    />
  )
}
