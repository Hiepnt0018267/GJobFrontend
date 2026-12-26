import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import axios from 'axios'
import {
  AlertCircle,
  ArrowLeft,
  Award,
  Briefcase,
  Clock,
  Download,
  ExternalLink,
  FileText,
  FolderGit2,
  GraduationCap,
  Languages,
  LoaderCircle,
  Lock,
  MapPin,
  MessageSquare,
  MessageSquarePlus,
} from 'lucide-react'
import RecruiterConnectOutreachModal from '../../components/recruiter/RecruiterConnectOutreachModal'
import RecruiterTalentUpgradeGate from '../../components/recruiter/RecruiterTalentUpgradeGate'
import { useToast } from '../../hooks/useToast'
import { connectService } from '../../services/connectService'
import { recruiterTalentService } from '../../services/recruiterTalentService'
import type { ConnectOutreachStatusResponse } from '../../types/connect'
import { cvFileTypeLabel, formatFileSize, type CVDateValue } from '../../types/cv'
import type { RecruiterPublicCVDetail, RecruiterTalentDetail } from '../../types/talent'
import { getApiErrorStatus, isFeatureNotIncludedError } from '../../utils/apiError'
import { formatCVDateForDisplay } from '../../utils/cvDate'
import { safeExternalUrl } from '../../utils/publicUrl'
import { markTalentViewed } from '../../utils/viewedTalents'

function formatDateRange(
  start?: CVDateValue | null,
  end?: CVDateValue | null,
  isCurrent?: boolean,
): string {
  const s = formatCVDateForDisplay(start) || null
  const e = isCurrent ? 'Hiện tại' : formatCVDateForDisplay(end) || null
  if (s && e) return `${s} – ${e}`
  return s || e || ''
}

function PublicCVStructuredSections({ cv }: { cv: RecruiterPublicCVDetail }) {
  const links = [
    { label: 'GitHub', url: safeExternalUrl(cv.github_url) },
    { label: 'LinkedIn', url: safeExternalUrl(cv.linkedin_url) },
    { label: 'Portfolio', url: safeExternalUrl(cv.portfolio_url) },
  ].filter((item): item is { label: string; url: string } => Boolean(item.url))

  const hasStructuredContent =
    Boolean(cv.career_objective) ||
    links.length > 0 ||
    cv.skills.length > 0 ||
    cv.experiences.length > 0 ||
    cv.projects.length > 0 ||
    cv.educations.length > 0 ||
    cv.certificates.length > 0 ||
    cv.languages.length > 0

  if (!hasStructuredContent) {
    return (
      <p className="text-sm text-slate-500">
        {cv.has_uploaded_file
          ? 'CV này được ứng viên tải lên dưới dạng tệp. Bạn có thể xem hoặc tải tệp CV gốc ở nút phía trên.'
          : 'CV này chưa có nội dung chi tiết.'}
      </p>
    )
  }

  return (
    <div className="space-y-6">
      {cv.career_objective && (
        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Mục tiêu sự nghiệp
          </h3>
          <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-slate-800">
            {cv.career_objective}
          </p>
        </div>
      )}

      {links.length > 0 && (
        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Liên kết chuyên môn
          </h3>
          <div className="mt-2 flex flex-wrap gap-2">
            {links.map((item) => (
              <a
                key={item.label}
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-100"
              >
                {item.label}
                <ExternalLink size={12} />
              </a>
            ))}
          </div>
        </div>
      )}

      {cv.skills.length > 0 && (
        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">Kỹ năng</h3>
          <div className="mt-2 flex flex-wrap gap-2">
            {cv.skills
              .filter((s) => s.name)
              .map((skill, idx) => (
                <span
                  key={`${skill.name}-${idx}`}
                  className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-800"
                >
                  {skill.name}
                  {skill.level && <span className="text-[11px] text-slate-500">· {skill.level}</span>}
                </span>
              ))}
          </div>
        </div>
      )}

      {cv.experiences.length > 0 && (
        <div>
          <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
            <Briefcase size={14} /> Kinh nghiệm làm việc
          </h3>
          <div className="mt-3 space-y-4">
            {cv.experiences.map((exp, idx) => (
              <div key={idx} className="rounded-xl border border-slate-100 bg-slate-50/70 p-4">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div>
                    <p className="text-sm font-bold text-slate-900">{exp.position}</p>
                    <p className="text-xs font-medium text-slate-600">{exp.company_name}</p>
                  </div>
                  <span className="text-xs text-slate-500">
                    {formatDateRange(exp.start_date, exp.end_date, exp.is_current)}
                  </span>
                </div>
                {exp.description && (
                  <p className="mt-2 whitespace-pre-wrap text-xs leading-relaxed text-slate-700">
                    {exp.description}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {cv.projects.length > 0 && (
        <div>
          <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
            <FolderGit2 size={14} /> Dự án tiêu biểu
          </h3>
          <div className="mt-3 space-y-3">
            {cv.projects.map((proj, idx) => {
              const projUrl = safeExternalUrl(proj.project_url)
              const projPeriod = formatDateRange(proj.start_date, proj.end_date)
              return (
                <div key={idx} className="rounded-xl border border-slate-100 bg-slate-50/70 p-4">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-bold text-slate-900">{proj.name}</p>
                      {proj.role && <span className="text-xs text-slate-500">· {proj.role}</span>}
                    </div>
                    <div className="flex items-center gap-3">
                      {projPeriod && <span className="text-xs text-slate-500">{projPeriod}</span>}
                      {projUrl && (
                        <a
                          href={projUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-semibold text-slate-700 hover:underline"
                        >
                          Xem dự án <ExternalLink size={11} />
                        </a>
                      )}
                    </div>
                  </div>
                  {proj.description && (
                    <p className="mt-2 whitespace-pre-wrap text-xs leading-relaxed text-slate-700">
                      {proj.description}
                    </p>
                  )}
                  {proj.technologies && proj.technologies.length > 0 && (
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {proj.technologies.map((tech, tIdx) => (
                        <span
                          key={`${tech}-${tIdx}`}
                          className="rounded-md bg-white px-2 py-0.5 text-[11px] font-medium text-slate-700 ring-1 ring-slate-200"
                        >
                          {tech}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      )}

      {cv.educations.length > 0 && (
        <div>
          <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
            <GraduationCap size={14} /> Học vấn
          </h3>
          <div className="mt-3 space-y-3">
            {cv.educations.map((edu, idx) => (
              <div key={idx} className="rounded-xl border border-slate-100 bg-slate-50/70 p-4">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div>
                    <p className="text-sm font-bold text-slate-900">{edu.school_name}</p>
                    <p className="text-xs text-slate-600">
                      {(() => {
                        const parts: string[] = []
                        const degree = edu.degree?.trim()
                        const field = edu.field_of_study?.trim()
                        if (degree) parts.push(degree)
                        if (field && field.toLowerCase() !== degree?.toLowerCase()) parts.push(field)
                        return parts.join(' · ')
                      })()}
                    </p>
                  </div>
                  <span className="text-xs text-slate-500">
                    {formatDateRange(edu.start_date, edu.end_date, edu.is_current)}
                  </span>
                </div>
                {edu.description && (
                  <p className="mt-2 whitespace-pre-wrap text-xs text-slate-700">
                    {edu.description}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {cv.certificates.length > 0 && (
        <div>
          <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
            <Award size={14} /> Chứng chỉ
          </h3>
          <div className="mt-2 space-y-2">
            {cv.certificates.map((cert, idx) => {
              const issueDateText = formatCVDateForDisplay(cert.issue_date)
              const certUrl = safeExternalUrl(cert.credential_url)
              return (
                <div
                  key={idx}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50/70 px-4 py-2.5 text-xs"
                >
                  <div className="flex flex-wrap items-center gap-1.5">
                    {certUrl ? (
                      <a
                        href={certUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-semibold text-slate-900 hover:underline"
                      >
                        {cert.name}
                        <ExternalLink size={11} className="text-slate-400" />
                      </a>
                    ) : (
                      <span className="font-semibold text-slate-900">{cert.name}</span>
                    )}
                    {cert.organization && (
                      <span className="text-slate-500">· {cert.organization}</span>
                    )}
                  </div>
                  {issueDateText && <span className="text-slate-500">{issueDateText}</span>}
                </div>
              )
            })}
          </div>
        </div>
      )}

      {cv.languages.length > 0 && (
        <div>
          <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
            <Languages size={14} /> Ngoại ngữ
          </h3>
          <div className="mt-2 flex flex-wrap gap-2">
            {cv.languages
              .filter((l) => l.name)
              .map((lang, idx) => (
                <span
                  key={`${lang.name}-${idx}`}
                  className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-800"
                >
                  {lang.name}
                  {lang.proficiency ? ` · ${lang.proficiency}` : ''}
                </span>
              ))}
          </div>
        </div>
      )}
    </div>
  )
}

export default function RecruiterTalentDetailPage() {
  const { candidateId } = useParams<{ candidateId: string }>()
  const { error: toastError } = useToast()

  const [loading, setLoading] = useState(true)
  const [blocked, setBlocked] = useState(false)
  const [notFound, setNotFound] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [detail, setDetail] = useState<RecruiterTalentDetail | null>(null)
  const [fileBusy, setFileBusy] = useState(false)
  const [outreachStatus, setOutreachStatus] = useState<ConnectOutreachStatusResponse | null>(null)
  const [outreachModalOpen, setOutreachModalOpen] = useState(false)

  useEffect(() => {
    if (!candidateId) return
    const controller = new AbortController()
    let active = true

    recruiterTalentService
      .getTalentDetail(candidateId, controller.signal)
      .then((data) => {
        if (!active) return
        setDetail(data)
        markTalentViewed(data.candidate_id)
        setBlocked(false)
        setNotFound(false)
        setErrorMsg(null)
        connectService
          .getOutreachStatus(data.candidate_id, controller.signal)
          .then((statusData) => {
            if (active) setOutreachStatus(statusData)
          })
          .catch(() => {
            // Non-blocking status check
          })
      })
      .catch((err) => {
        if (!active || axios.isCancel(err)) return
        if (isFeatureNotIncludedError(err, 'TALENT_SEARCH_CONNECT')) {
          setBlocked(true)
          return
        }
        if (getApiErrorStatus(err) === 404) {
          setNotFound(true)
          return
        }
        setErrorMsg('Không thể tải CV ứng viên. Vui lòng thử lại.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
      controller.abort()
    }
  }, [candidateId])

  const openOrDownloadCVFile = async (download: boolean) => {
    if (!candidateId || !detail?.public_cv || fileBusy) return
    setFileBusy(true)
    try {
      const blob = await recruiterTalentService.fetchPublicCVFileBlob(candidateId)
      const blobUrl = URL.createObjectURL(blob)
      if (download) {
        const anchor = document.createElement('a')
        anchor.href = blobUrl
        anchor.download = detail.public_cv.original_filename || `${detail.public_cv.title}.pdf`
        document.body.appendChild(anchor)
        anchor.click()
        anchor.remove()
      } else {
        window.open(blobUrl, '_blank', 'noopener,noreferrer')
      }
      window.setTimeout(() => URL.revokeObjectURL(blobUrl), 60_000)
    } catch {
      toastError('Không thể mở tệp CV công khai này. Ứng viên có thể đã ẩn CV.')
    } finally {
      setFileBusy(false)
    }
  }

  const handleConnectClick = () => {
    setOutreachModalOpen(true)
  }

  if (loading) {
    return (
      <main className="mx-auto max-w-5xl px-4 py-7 sm:px-6 lg:px-8 space-y-4">
        <div className="h-40 animate-pulse rounded-2xl bg-slate-200" />
        <div className="h-64 animate-pulse rounded-2xl bg-slate-200" />
      </main>
    )
  }

  if (blocked) {
    return (
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <RecruiterTalentUpgradeGate />
      </main>
    )
  }

  if (notFound) {
    return (
      <main className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center">
          <AlertCircle size={32} className="mx-auto text-slate-400" />
          <h1 className="mt-3 text-lg font-bold text-slate-900">Hồ sơ không khả dụng</h1>
          <p className="mt-1 text-sm text-slate-500">
            Ứng viên này đã tắt chế độ công khai CV hoặc tài khoản không còn tồn tại.
          </p>
          <Link
            to="/recruiter/talents"
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#49BBBD] px-4 py-2 text-xs font-semibold text-white hover:bg-[#35A7A9]"
          >
            <ArrowLeft size={14} />
            Quay lại kho tìm CV
          </Link>
        </div>
      </main>
    )
  }

  if (errorMsg || !detail) {
    return (
      <main className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
        <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">
          {errorMsg || 'Không thể tải CV ứng viên.'}
        </div>
      </main>
    )
  }

  return (
    <main className="mx-auto max-w-5xl px-4 py-7 sm:px-6 lg:px-8 space-y-6">
      <div className="flex items-center justify-between">
        <Link
          to="/recruiter/talents"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 transition hover:text-slate-900"
        >
          <ArrowLeft size={14} />
          Quay lại danh sách tìm CV
        </Link>
      </div>

      {/* Candidate header card */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h1 className="text-xl font-bold text-slate-900">{detail.full_name}</h1>
            <p className="mt-0.5 text-sm font-medium text-slate-700">
              {detail.headline || detail.public_cv.title}
            </p>

            <div className="mt-3 flex flex-wrap gap-2 text-xs text-slate-600">
              {detail.location && (
                <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2.5 py-1">
                  <MapPin size={12} />
                  {detail.location}
                </span>
              )}
              {detail.experience_duration_label && (
                <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2.5 py-1">
                  <Briefcase size={12} />
                  Kinh nghiệm: {detail.experience_duration_label}
                </span>
              )}
              <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2.5 py-1">
                <Clock size={12} />
                Cập nhật{' '}
                {new Intl.DateTimeFormat('vi-VN', { dateStyle: 'medium' }).format(
                  new Date(detail.updated_at),
                )}
              </span>
            </div>
          </div>

          {outreachStatus?.exists && outreachStatus.conversation_id ? (
            outreachStatus.status === 'DECLINED' ? (
              <span className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-100 px-4 py-2.5 text-xs font-semibold text-slate-500">
                <Lock size={14} />
                Ứng viên đã từ chối kết nối
              </span>
            ) : (
              <Link
                to={`/recruiter/connect?conversation=${encodeURIComponent(outreachStatus.conversation_id)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[#49BBBD] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#35A7A9]"
              >
                <MessageSquare size={16} />
                {outreachStatus.status === 'PENDING'
                  ? 'Đang chờ phản hồi · Xem trên Connect'
                  : 'Mở trò chuyện Connect'}
              </Link>
            )
          ) : (
            <button
              type="button"
              onClick={handleConnectClick}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[#49BBBD] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#35A7A9]"
            >
              <MessageSquarePlus size={16} />
              Kết nối ứng viên
            </button>
          )}
        </div>

        {/* Privacy note */}
        <div className="mt-5 flex items-start gap-2 rounded-xl bg-slate-50 px-4 py-3 text-xs text-slate-600">
          <Lock size={14} className="mt-0.5 shrink-0 text-slate-500" />
          <span>
            Email và số điện thoại cá nhân của ứng viên được hệ thống ẩn để bảo vệ quyền riêng tư.
            Bấm <strong className="font-semibold text-slate-800">Kết nối ứng viên</strong> để gửi
            lời mời trao đổi trực tiếp qua GJob Connect khi ứng viên đồng ý.
          </span>
        </div>
      </section>

      {/* Public CV section */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6">
        <div className="flex flex-col gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2.5">
            <FileText size={18} className="text-slate-700" />
            <div>
              <h2 className="text-base font-bold text-slate-900">{detail.public_cv.title}</h2>
              <p className="text-xs text-slate-500">
                {detail.public_cv.source_type === 'BUILDER'
                  ? 'CV tạo trên GJob'
                  : `${detail.public_cv.original_filename ?? 'Tệp CV'} · ${cvFileTypeLabel(detail.public_cv.mime_type)} · ${formatFileSize(detail.public_cv.file_size)}`}
              </p>
            </div>
          </div>

          {detail.public_cv.has_uploaded_file && (
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={fileBusy}
                onClick={() => void openOrDownloadCVFile(false)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-50"
              >
                {fileBusy ? (
                  <LoaderCircle size={13} className="animate-spin" />
                ) : (
                  <ExternalLink size={13} />
                )}
                Xem tệp CV
              </button>
              <button
                type="button"
                disabled={fileBusy}
                onClick={() => void openOrDownloadCVFile(true)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#49BBBD] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#35A7A9] disabled:opacity-50"
              >
                <Download size={13} />
                Tải xuống
              </button>
            </div>
          )}
        </div>

        <div className="mt-5">
          <PublicCVStructuredSections cv={detail.public_cv} />
        </div>
      </section>

      <RecruiterConnectOutreachModal
        open={outreachModalOpen}
        candidateId={detail.candidate_id}
        candidateName={detail.full_name}
        candidateHeadline={detail.headline || detail.public_cv.title}
        onClose={() => setOutreachModalOpen(false)}
        onCreated={(conv) => {
          setOutreachModalOpen(false)
          setOutreachStatus({
            exists: true,
            conversation_id: conv.id,
            status: conv.status,
          })
        }}
      />
    </main>
  )
}
