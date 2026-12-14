import { useEffect, useState } from 'react'
import axios from 'axios'
import {
  AlertCircle,
  CheckCircle2,
  FileText,
  LoaderCircle,
  Lock,
  RefreshCw,
} from 'lucide-react'
import { useToast } from '../../hooks/useToast'
import { candidatePublicProfileService } from '../../services/candidatePublicProfileService'
import { cvService } from '../../services/cvService'
import type { CVListItem } from '../../types/cv'
import type { CandidatePublicProfile } from '../../types/talent'
import CandidatePublicProfileModal from './CandidatePublicProfileModal'

export default function CandidatePublicProfileCard() {
  const { success: toastSuccess, error: toastError } = useToast()

  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [profile, setProfile] = useState<CandidatePublicProfile | null>(null)
  const [cvs, setCvs] = useState<CVListItem[]>([])

  const [modalOpen, setModalOpen] = useState(false)
  const [modalVersion, setModalVersion] = useState(0)
  const [confirmTurnOff, setConfirmTurnOff] = useState(false)
  const [turningOff, setTurningOff] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    let active = true

    Promise.all([
      candidatePublicProfileService.getPublicProfile(controller.signal),
      cvService.getCVs(controller.signal).catch(() => ({ items: [], total: 0 })),
    ])
      .then(([profileData, cvList]) => {
        if (!active) return
        setProfile(profileData)
        setCvs(cvList.items)
        setLoadError(null)
      })
      .catch((err) => {
        if (!active || axios.isCancel(err)) return
        setLoadError('Không thể tải cài đặt công khai CV.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
      controller.abort()
    }
  }, [])

  const openCvModal = () => {
    setConfirmTurnOff(false)
    setModalVersion((v) => v + 1)
    setModalOpen(true)
  }

  const handleToggleSwitch = () => {
    if (!profile || turningOff) return
    if (!profile.is_public) {
      openCvModal()
    } else {
      setConfirmTurnOff(true)
    }
  }

  const handleConfirmTurnOff = async () => {
    if (!profile || turningOff) return
    setTurningOff(true)
    try {
      const updated = await candidatePublicProfileService.updatePublicProfile({
        is_public: false,
        public_cv_id: profile.public_cv_id,
      })
      setProfile(updated)
      setConfirmTurnOff(false)
      toastSuccess('Đã tắt cho phép NTD tìm kiếm hồ sơ.')
    } catch {
      toastError('Không thể tắt công khai lúc này. Vui lòng thử lại.')
    } finally {
      setTurningOff(false)
    }
  }

  const isPublic = Boolean(profile?.is_public && profile?.public_cv)

  return (
    <section
      id="public-profile"
      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm shadow-slate-200/50"
    >
      {loading ? (
        <div className="animate-pulse space-y-3">
          <div className="flex items-center justify-between">
            <div className="h-4 w-36 rounded bg-slate-200" />
            <div className="h-6 w-11 rounded-full bg-slate-200" />
          </div>
          <div className="h-3 w-full rounded bg-slate-100" />
          <div className="h-3 w-4/5 rounded bg-slate-100" />
          <div className="h-9 w-32 rounded-full bg-slate-200" />
        </div>
      ) : loadError || !profile ? (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl bg-red-50 p-3 text-xs text-red-700"
        >
          <AlertCircle size={15} className="mt-0.5 shrink-0" />
          <span>{loadError ?? 'Không thể tải cài đặt công khai CV.'}</span>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Top toggle row mirroring TopCV right column */}
          <div className="flex items-center justify-between gap-3">
            <span
              className={`text-sm font-bold ${
                isPublic ? 'text-[#49BBBD]' : 'text-slate-600'
              }`}
            >
              {isPublic ? 'Đang Bật tìm việc' : 'Đang Tắt tìm việc'}
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={isPublic}
              aria-label="Bật hoặc tắt công khai hồ sơ tìm việc"
              disabled={turningOff}
              onClick={handleToggleSwitch}
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors disabled:opacity-50 ${
                isPublic ? 'bg-[#49BBBD]' : 'bg-slate-300'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
                  isPublic ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          {/* Inline confirm box when turning OFF */}
          {confirmTurnOff && (
            <div className="rounded-xl border border-amber-200 bg-amber-50/80 p-3 text-xs text-amber-900">
              <p className="font-semibold">Tắt cho phép NTD tìm kiếm hồ sơ?</p>
              <p className="mt-1 leading-relaxed text-amber-800">
                CV của bạn sẽ được ẩn khỏi kho ứng viên ngay lập tức. Bạn có thể bật lại bất kỳ lúc
                nào.
              </p>
              <div className="mt-2.5 flex items-center justify-end gap-2">
                <button
                  type="button"
                  disabled={turningOff}
                  onClick={() => setConfirmTurnOff(false)}
                  className="rounded-lg border border-amber-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Hủy
                </button>
                <button
                  type="button"
                  disabled={turningOff}
                  onClick={() => void handleConfirmTurnOff()}
                  className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1 text-xs font-semibold text-white hover:bg-black disabled:opacity-50"
                >
                  {turningOff && <LoaderCircle size={12} className="animate-spin" />}
                  Xác nhận tắt
                </button>
              </div>
            </div>
          )}

          {/* Benefits list */}
          <div className="space-y-2 text-xs text-slate-500">
            <p className="font-medium text-slate-600">Khi bật tìm việc:</p>
            <p className="flex items-start gap-2 leading-relaxed">
              <CheckCircle2
                size={14}
                className={`mt-0.5 shrink-0 ${isPublic ? 'text-[#49BBBD]' : 'text-slate-300'}`}
              />
              <span>
                Nhà tuyển dụng có thể <strong className="text-slate-700">tìm thấy CV</strong> và
                mang đến cho bạn những cơ hội phù hợp.
              </span>
            </p>
            <p className="flex items-start gap-2 leading-relaxed">
              <CheckCircle2
                size={14}
                className={`mt-0.5 shrink-0 ${isPublic ? 'text-[#49BBBD]' : 'text-slate-300'}`}
              />
              <span>
                Thông tin kinh nghiệm, học vấn và kỹ năng từ CV sẽ được hiển thị gọn gàng cho NTD.
              </span>
            </p>
          </div>

          <hr className="border-slate-100" />

          {/* Cho phép NTD tìm kiếm hồ sơ */}
          <div className="space-y-3">
            <h2 className="text-sm font-bold text-slate-900">Cho phép NTD tìm kiếm hồ sơ</h2>

            {isPublic && profile.public_cv ? (
              <div className="space-y-3">
                <div className="rounded-xl border border-teal-100 bg-teal-50/50 p-3.5 text-xs space-y-1">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-[#49BBBD]">
                    CV đang công khai
                  </p>
                  <p className="flex items-center gap-1.5 font-bold text-slate-900">
                    <FileText size={14} className="shrink-0 text-[#49BBBD]" />
                    <span className="truncate">{profile.public_cv.title}</span>
                  </p>
                </div>

                <button
                  type="button"
                  onClick={openCvModal}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#49BBBD] bg-white px-4 py-1.5 text-xs font-semibold text-[#49BBBD] transition hover:bg-teal-50"
                >
                  <RefreshCw size={12} />
                  Đổi CV công khai
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                <p className="text-xs leading-relaxed text-slate-600">
                  Bạn <strong className="text-slate-800">chưa bật</strong> cho phép NTD tìm kiếm hồ
                  sơ. Hãy chọn CV để các doanh nghiệp uy tín có thể chủ động kết nối với bạn.
                </p>
                <button
                  type="button"
                  onClick={openCvModal}
                  className="inline-flex items-center justify-center rounded-full border border-[#49BBBD] bg-white px-4 py-1.5 text-xs font-semibold text-[#49BBBD] transition hover:bg-teal-50"
                >
                  Chọn CV ngay
                </button>
              </div>
            )}

            {/* Bottom privacy card */}
            <div className="flex items-start gap-2 rounded-xl bg-slate-50 p-3 text-[11px] leading-relaxed text-slate-600">
              <Lock size={13} className="mt-0.5 shrink-0 text-slate-400" />
              <span>
                Khi bạn cho phép Nhà tuyển dụng (NTD) tìm kiếm hồ sơ, các NTD có thể tiếp cận thông
                tin kinh nghiệm làm việc, học vấn, kỹ năng… trên CV của bạn. Email và số điện thoại
                cá nhân luôn được ẩn.
              </span>
            </div>
          </div>
        </div>
      )}

      {profile && (
        <CandidatePublicProfileModal
          key={modalVersion}
          open={modalOpen}
          initialProfile={profile}
          cvs={cvs}
          onClose={() => setModalOpen(false)}
          onSaved={(updated) => {
            setProfile(updated)
            setModalOpen(false)
          }}
        />
      )}
    </section>
  )
}
