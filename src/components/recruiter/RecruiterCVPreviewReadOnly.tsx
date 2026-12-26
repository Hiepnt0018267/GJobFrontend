import { Download, Eye, FileText } from 'lucide-react'
import { useState } from 'react'
import CVBuilderPreview from '../cv/CVBuilderPreview'
import { recruiterApplicationService } from '../../services/recruiterApplicationService'
import type { RecruiterApplicationDetail } from '../../types/recruiterApplication'
import { cvFileTypeLabel, formatFileSize, type CVCreateRequest } from '../../types/cv'

type Props = { applicationId: string; cv: RecruiterApplicationDetail['cv'] }

function toPreviewData(cv: RecruiterApplicationDetail['cv']): CVCreateRequest {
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

export default function RecruiterCVPreviewReadOnly({ applicationId, cv }: Props) {
  const fileName = cv.original_filename || cv.title
  const [downloading, setDownloading] = useState(false)

  const openFile = async (download: boolean) => {
    if (downloading) return
    setDownloading(true)
    try {
      const response = await recruiterApplicationService.getApplicationCVFile(applicationId)
      const url = URL.createObjectURL(response.data)
      if (download) {
        const link = document.createElement('a')
        link.href = url
        link.download = fileName
        link.click()
      } else {
        window.open(url, '_blank', 'noopener,noreferrer')
      }
      window.setTimeout(() => URL.revokeObjectURL(url), 60_000)
    } finally {
      setDownloading(false)
    }
  }

  if (cv.source_type === 'UPLOADED' || !cv.template) {
    return (
      <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs sm:p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex min-w-0 items-center gap-3.5">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#49BBBD]/12 text-[#2b8789]">
              <FileText size={20} aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Tệp CV đính kèm
              </p>
              <h3 className="mt-0.5 truncate text-base font-bold text-slate-950">{fileName}</h3>
              <p className="mt-0.5 text-xs text-slate-500">
                {cvFileTypeLabel(cv.mime_type)} · {formatFileSize(cv.file_size)}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void openFile(false)}
              disabled={downloading}
              className="btn-press inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:border-[#49BBBD]/50 hover:text-[#2b8789] disabled:opacity-60"
            >
              <Eye size={15} aria-hidden="true" />
              Xem tệp
            </button>
            <button
              type="button"
              onClick={() => void openFile(true)}
              disabled={downloading}
              className="btn-press inline-flex items-center gap-1.5 rounded-xl border border-[#49BBBD]/35 bg-[#49BBBD]/10 px-3.5 py-2 text-xs font-semibold text-[#2b8789] transition-colors hover:bg-[#49BBBD] hover:text-white disabled:opacity-60"
            >
              <Download size={15} aria-hidden="true" />
              Tải xuống
            </button>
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
      photoEndpoint={`/api/v1/recruiters/applications/${applicationId}/cv-photo`}
      photoVersion={cv.updated_at}
      className="overflow-hidden rounded-2xl border border-slate-200/80 shadow-2xs"
    />
  )
}
