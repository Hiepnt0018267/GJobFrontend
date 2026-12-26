import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { Briefcase, LoaderCircle, Lock, Send, X } from 'lucide-react'
import { useToast } from '../../hooks/useToast'
import { connectService } from '../../services/connectService'
import { recruiterJobService } from '../../services/recruiterJobService'
import type { ConnectConversationItem } from '../../types/connect'
import type { RecruiterJob } from '../../types/job'
import { getApiErrorMessage } from '../../utils/apiError'
import {
  notifyConnectUpdated,
  openConnectTabAsync,
  RECRUITER_OUTREACH_TEMPLATES,
} from '../../utils/connectEvents'

type Props = {
  open: boolean
  candidateId: string
  candidateName: string
  candidateHeadline?: string | null
  onClose: () => void
  onCreated: (conversation: ConnectConversationItem) => void
}

export default function RecruiterConnectOutreachModal({
  open,
  candidateId,
  candidateName,
  candidateHeadline,
  onClose,
  onCreated,
}: Props) {
  const toast = useToast()
  const [message, setMessage] = useState('')
  const [selectedJobId, setSelectedJobId] = useState<string>('')
  const [jobs, setJobs] = useState<RecruiterJob[]>([])
  const [jobsLoading, setJobsLoading] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return
    const controller = new AbortController()
    const timer = window.setTimeout(async () => {
      setJobsLoading(true)
      try {
        const res = await recruiterJobService.getMyJobs(
          { status: 'APPROVED', page: 1, page_size: 30 },
          controller.signal,
        )
        setJobs(res.items)
      } catch {
        // Optional job attachment; ignore fetch error cleanly.
      } finally {
        if (!controller.signal.aborted) setJobsLoading(false)
      }
    }, 0)

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !submitting) onClose()
    }
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    document.addEventListener('keydown', onKeyDown)
    return () => {
      window.clearTimeout(timer)
      controller.abort()
      document.body.style.overflow = prevOverflow
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [onClose, open, submitting])

  if (!open) return null

  const trimmedLength = message.trim().length
  const isValid = trimmedLength >= 10 && trimmedLength <= 2000

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!isValid || submitting) return
    setSubmitting(true)
    setErrorMsg(null)
    try {
      const conv = await openConnectTabAsync(async () => {
        const created = await connectService.createOutreach({
          candidate_id: candidateId,
          initial_message: message.trim(),
          job_id: selectedJobId || null,
        })
        return {
          path: `/recruiter/connect?conversation=${encodeURIComponent(created.id)}`,
          result: created,
        }
      })
      notifyConnectUpdated()
      toast.success('Đã gửi lời mời kết nối qua GJob Connect!')
      onCreated(conv)
    } catch (err) {
      const text = getApiErrorMessage(err, 'Không thể gửi lời mời kết nối. Vui lòng thử lại.')
      setErrorMsg(text)
    } finally {
      setSubmitting(false)
    }
  }

  const modal = (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="connect-outreach-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !submitting) onClose()
      }}
    >
      <div className="max-h-[calc(100vh-2rem)] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl">
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 px-6 py-4">
          <div>
            <h2 id="connect-outreach-title" className="text-base font-bold text-slate-950">
              Gửi lời mời kết nối
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Tới <strong className="font-semibold text-slate-800">{candidateName}</strong>
              {candidateHeadline ? ` · ${candidateHeadline}` : ''}
            </p>
          </div>
          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
            aria-label="Đóng hộp thoại"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 px-6 py-5">
          {/* Optional job selector */}
          <div>
            <label
              htmlFor="connect-outreach-job"
              className="flex items-center gap-1.5 text-xs font-semibold text-slate-700"
            >
              <Briefcase size={13} className="text-slate-400" />
              Đính kèm tin tuyển dụng (không bắt buộc)
            </label>
            <select
              id="connect-outreach-job"
              value={selectedJobId}
              onChange={(e) => setSelectedJobId(e.target.value)}
              disabled={jobsLoading || submitting}
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-[#49BBBD] focus:outline-none focus:ring-2 focus:ring-[#49BBBD]/15"
            >
              <option value="">
                {jobsLoading ? 'Đang tải danh sách tin tuyển dụng...' : '-- Không đính kèm tin --'}
              </option>
              {jobs.map((job) => (
                <option key={job.id} value={job.id}>
                  {job.title}
                </option>
              ))}
            </select>
          </div>

          {/* Starter templates */}
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor="connect-outreach-message"
                className="text-xs font-semibold text-slate-700"
              >
                Lời nhắn mời kết nối <span className="text-rose-600">*</span>
              </label>
              <div className="flex flex-wrap gap-1.5">
                {RECRUITER_OUTREACH_TEMPLATES.map((tpl) => (
                  <button
                    key={tpl.label}
                    type="button"
                    disabled={submitting}
                    onClick={() => setMessage(tpl.content)}
                    className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[11px] font-medium text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-100"
                  >
                    + {tpl.label}
                  </button>
                ))}
              </div>
            </div>

            <textarea
              id="connect-outreach-message"
              rows={5}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              disabled={submitting}
              maxLength={2000}
              placeholder="Giới thiệu ngắn gọn về công ty, vị trí tuyển dụng và lý do bạn muốn kết nối với ứng viên (tối thiểu 10 ký tự)..."
              className="mt-1.5 w-full resize-none rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-[#49BBBD] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#49BBBD]/15"
            />
            <div className="mt-1 flex items-center justify-between text-[11px]">
              <span className={trimmedLength > 0 && trimmedLength < 10 ? 'text-amber-700' : 'text-slate-400'}>
                {trimmedLength < 10 ? 'Vui lòng nhập ít nhất 10 ký tự.' : 'Sẵn sàng gửi lời mời.'}
              </span>
              <span className="text-slate-400">{trimmedLength}/2000</span>
            </div>
          </div>

          <div className="flex items-start gap-2 rounded-xl bg-slate-50 px-3.5 py-2.5 text-[11px] leading-relaxed text-slate-600">
            <Lock size={13} className="mt-0.5 shrink-0 text-slate-400" />
            <span>
              Mỗi ứng viên chỉ nhận <strong>1 lời mời ban đầu</strong> để tránh làm phiền. Sau khi ứng viên bấm <strong>Đồng ý kết nối</strong>, hai bên có thể trao đổi trực tiếp trên GJob Connect.
            </span>
          </div>

          {errorMsg && (
            <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
              {errorMsg}
            </p>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-1">
            <button
              type="button"
              disabled={submitting}
              onClick={onClose}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={!isValid || submitting}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#49BBBD] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#35A7A9] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {submitting ? (
                <LoaderCircle size={14} className="animate-spin" />
              ) : (
                <Send size={13} />
              )}
              {submitting ? 'Đang gửi...' : 'Gửi lời mời kết nối'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )

  return typeof document !== 'undefined' ? createPortal(modal, document.body) : modal
}
