import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router-dom'
import axios from 'axios'
import { AlertCircle, FileText, LoaderCircle, X } from 'lucide-react'
import { useToast } from '../../hooks/useToast'
import { candidatePublicProfileService } from '../../services/candidatePublicProfileService'
import { cvSourceLabel, type CVListItem } from '../../types/cv'
import type { CandidatePublicProfile } from '../../types/talent'

type Props = {
  open: boolean
  initialProfile: CandidatePublicProfile
  cvs: CVListItem[]
  onClose: () => void
  onSaved: (updated: CandidatePublicProfile) => void
}

function formatDateTime(value: string): string {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return new Intl.DateTimeFormat('vi-VN', {
    dateStyle: 'short',
    timeStyle: 'short',
  }).format(date)
}

function extractSaveError(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const detail = error.response?.data?.detail
    if (typeof detail === 'string' && detail.trim()) return detail
    if (Array.isArray(detail) && detail.length > 0) {
      const first = detail[0]
      if (first && typeof first.msg === 'string') {
        return first.msg.replace(/^Value error,\s*/i, '')
      }
    }
    if (!error.response) return 'Không thể kết nối tới máy chủ. Vui lòng thử lại.'
  }
  return 'Không thể lưu cấu hình công khai CV. Vui lòng thử lại.'
}

export default function CandidatePublicProfileModal({
  open,
  initialProfile,
  cvs,
  onClose,
  onSaved,
}: Props) {
  const { success: toastSuccess, error: toastError } = useToast()

  const defaultCvId =
    (initialProfile.public_cv_id && cvs.some((item) => item.id === initialProfile.public_cv_id)
      ? initialProfile.public_cv_id
      : null) ??
    cvs.find((item) => item.is_default)?.id ??
    cvs[0]?.id ??
    ''

  const [publicCvId, setPublicCvId] = useState<string>(defaultCvId)
  const [consentChecked, setConsentChecked] = useState<boolean>(initialProfile.is_public)
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return
    const handleKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape' && !saving) onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [open, saving, onClose])

  if (!open) return null

  const canSave = !saving && Boolean(publicCvId) && consentChecked

  const handleSave = async () => {
    setFormError(null)
    if (!publicCvId) {
      setFormError('Vui lòng chọn 1 CV để công khai cho Nhà tuyển dụng.')
      return
    }
    if (!consentChecked) {
      setFormError('Vui lòng xác nhận đồng ý để tiếp tục.')
      return
    }

    setSaving(true)
    try {
      const updated = await candidatePublicProfileService.updatePublicProfile({
        is_public: true,
        public_cv_id: publicCvId,
      })
      toastSuccess(
        initialProfile.is_public
          ? 'Đã cập nhật CV công khai thành công.'
          : 'Đã bật cho phép Nhà tuyển dụng tìm kiếm CV của bạn.',
      )
      onSaved(updated)
    } catch (err) {
      const message = extractSaveError(err)
      setFormError(message)
      toastError(message)
    } finally {
      setSaving(false)
    }
  }

  const modal = (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="public-cv-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !saving) onClose()
      }}
    >
      <div className="flex max-h-[88vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 border-b border-slate-100 px-6 py-4">
          <h2 id="public-cv-modal-title" className="text-base font-bold text-slate-900 sm:text-lg">
            Chọn CV bật cho phép NTD tìm kiếm
          </h2>
          <button
            type="button"
            disabled={saving}
            onClick={onClose}
            aria-label="Đóng cửa sổ"
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:opacity-40"
          >
            <X size={18} />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
          {formError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700"
            >
              <AlertCircle size={15} className="mt-0.5 shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          {cvs.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/70 p-6 text-center">
              <FileText size={28} className="mx-auto text-[#49BBBD]" />
              <p className="mt-2 text-sm font-semibold text-slate-900">
                Bạn chưa có CV nào trên GJob
              </p>
              <p className="mt-1 text-xs leading-relaxed text-slate-500">
                Hãy tạo CV trực tiếp hoặc tải lên CV PDF/DOCX để bật chế độ cho phép Nhà tuyển dụng
                tìm thấy bạn.
              </p>
              <Link
                to="/candidate/cvs"
                onClick={onClose}
                className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[#49BBBD] px-4 py-2 text-xs font-semibold text-white hover:bg-[#49BBBD]/90"
              >
                Tạo hoặc tải CV ngay
              </Link>
            </div>
          ) : (
            <div className="space-y-2.5">
              {cvs.map((cv) => {
                const selected = publicCvId === cv.id
                return (
                  <div
                    key={cv.id}
                    role="radio"
                    aria-checked={selected}
                    tabIndex={0}
                    onClick={() => {
                      setPublicCvId(cv.id)
                      setFormError(null)
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault()
                        setPublicCvId(cv.id)
                        setFormError(null)
                      }
                    }}
                    className={`flex cursor-pointer items-center gap-3.5 rounded-xl border p-3.5 transition ${
                      selected
                        ? 'border-[#49BBBD] bg-teal-50/40'
                        : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/60'
                    }`}
                  >
                    {/* TopCV-style single-select toggle pill */}
                    <span
                      aria-hidden="true"
                      className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
                        selected ? 'bg-[#49BBBD]' : 'bg-slate-200'
                      }`}
                    >
                      <span
                        className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
                          selected ? 'translate-x-6' : 'translate-x-1'
                        }`}
                      />
                    </span>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <p className="truncate text-sm font-semibold text-slate-900">{cv.title}</p>
                        {cv.is_default && (
                          <span className="rounded-full bg-teal-50 px-2 py-0.5 text-[10px] font-semibold text-[#49BBBD]">
                            Mặc định
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 truncate text-xs text-slate-500">
                        {cvSourceLabel(cv)}
                        {cv.updated_at ? ` | Cập nhật ${formatDateTime(cv.updated_at)}` : ''}
                      </p>
                    </div>
                  </div>
                )
              })}
            </div>
          )}

          {/* Privacy note mirroring TopCV dialog */}
          <p className="border-t border-slate-100 pt-3.5 text-xs italic leading-relaxed text-slate-500">
            * Khi tắt cho phép tìm kiếm, NTD sẽ không thể tìm thấy và chủ động kết nối với bạn.
            Email và số điện thoại cá nhân luôn được ẩn khỏi kho ứng viên công khai.
          </p>
        </div>

        {/* Footer with consent checkbox */}
        {cvs.length > 0 && (
          <div className="flex flex-col gap-3 border-t border-slate-100 bg-slate-50/70 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              {!consentChecked && (
                <p className="mb-1 text-[11px] font-medium text-red-600">
                  Vui lòng xác nhận đồng ý để tiếp tục
                </p>
              )}
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={consentChecked}
                  onChange={(e) => {
                    setConsentChecked(e.target.checked)
                    if (e.target.checked) setFormError(null)
                  }}
                  className="h-4 w-4 rounded border-slate-300 accent-[#49BBBD]"
                />
                <span>Tôi đồng ý cho phép NTD tìm kiếm hồ sơ của tôi</span>
              </label>
            </div>

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                disabled={saving}
                onClick={onClose}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-40"
              >
                Hủy
              </button>
              <button
                type="button"
                disabled={!canSave}
                onClick={() => void handleSave()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#49BBBD] px-5 py-2 text-xs font-semibold text-white transition hover:bg-[#49BBBD]/90 disabled:cursor-not-allowed disabled:opacity-45"
              >
                {saving && <LoaderCircle size={14} className="animate-spin" />}
                Lưu
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )

  return typeof document !== 'undefined' ? createPortal(modal, document.body) : modal
}
