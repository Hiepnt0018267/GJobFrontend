import { useContext, useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  AlertCircle,
  ArrowUpRight,
  BadgeCheck,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  LockKeyhole,
  ShieldCheck,
  X,
} from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { tokenStorage } from '../../services/api'
import { AuthContext } from '../../contexts/AuthContext'
import { ToastContext } from '../../contexts/toastContextValue'
import { authService } from '../../services/authService'
import type { UserRole } from '../../types/auth'
import { authSecurityErrorMessage, passwordPolicyError } from '../../utils/authSecurity'
import GoogleAuthPanel from '../auth/GoogleAuthPanel'

type AccountSecurityFormProps = {
  variant?: 'candidate' | 'recruiter'
  defaultOpen?: boolean
}

function getPasswordStrength(pw: string): {
  bars: number
  label: string
  barClass: string
  textClass: string
} {
  if (!pw) return { bars: 0, label: '', barClass: 'bg-slate-200', textClass: 'text-slate-400' }
  const hasMinLen = pw.length >= 8
  const hasMixed = /[a-z]/.test(pw) && /[A-Z]/.test(pw)
  const hasNumberOrSymbol = /[\d\W_]/.test(pw)
  if (!hasMinLen) {
    return { bars: 1, label: 'Quá ngắn (tối thiểu 8 ký tự)', barClass: 'bg-rose-500', textClass: 'text-rose-600' }
  }
  if (pw.length >= 10 && hasMixed && hasNumberOrSymbol) {
    return { bars: 3, label: 'Mạnh', barClass: 'bg-emerald-500', textClass: 'text-emerald-600' }
  }
  if (hasMixed || hasNumberOrSymbol) {
    return { bars: 2, label: 'Trung bình', barClass: 'bg-amber-500', textClass: 'text-amber-600' }
  }
  return { bars: 1, label: 'Yếu (nên thêm chữ hoa hoặc số)', barClass: 'bg-rose-500', textClass: 'text-rose-600' }
}

function roleLabel(role: UserRole | undefined, variant: 'candidate' | 'recruiter'): string {
  if (role === 'ADMIN') return 'Quản trị viên'
  if (role === 'RECRUITER' || variant === 'recruiter') return 'Nhà tuyển dụng'
  return 'Ứng viên'
}

function formatJoinDate(iso: string | undefined): string | null {
  if (!iso) return null
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return null
  return new Intl.DateTimeFormat('vi-VN', { month: '2-digit', year: 'numeric' }).format(date)
}

export default function AccountSecurityForm({
  variant = 'candidate',
  defaultOpen = false,
}: AccountSecurityFormProps) {
  const navigate = useNavigate()
  const auth = useContext(AuthContext)
  const toast = useContext(ToastContext)
  const user = auth?.user ?? null

  const [modalOpen, setModalOpen] = useState(defaultOpen)
  const [googleModalOpen, setGoogleModalOpen] = useState(false)
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showCurrent, setShowCurrent] = useState(false)
  const [showNew, setShowNew] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  const hasLocalPassword = user?.has_local_password !== false
  const hasGoogleLinked = Boolean(user?.has_google_linked)
  const isRecruiter = variant === 'recruiter'
  const strength = getPasswordStrength(newPassword)
  const passwordsMatch = Boolean(confirmPassword) && newPassword === confirmPassword
  const passwordMismatch = Boolean(confirmPassword) && newPassword !== confirmPassword
  const joinedText = formatJoinDate(user?.created_at)

  const resetFormState = () => {
    setCurrentPassword('')
    setNewPassword('')
    setConfirmPassword('')
    setShowCurrent(false)
    setShowNew(false)
    setShowConfirm(false)
    setError('')
  }

  const openModal = () => {
    resetFormState()
    setModalOpen(true)
  }

  const closeModal = () => {
    if (submitting) return
    setModalOpen(false)
    resetFormState()
  }

  useEffect(() => {
    if (!modalOpen && !googleModalOpen) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      if (googleModalOpen) {
        setGoogleModalOpen(false)
        return
      }
      if (modalOpen && !submitting) {
        setModalOpen(false)
        setCurrentPassword('')
        setNewPassword('')
        setConfirmPassword('')
        setShowCurrent(false)
        setShowNew(false)
        setShowConfirm(false)
        setError('')
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [googleModalOpen, modalOpen, submitting])

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    if (hasLocalPassword && !currentPassword) {
      return setError('Vui lòng nhập mật khẩu hiện tại.')
    }
    const policyError = passwordPolicyError(newPassword)
    if (policyError) return setError(policyError)
    if (newPassword !== confirmPassword) return setError('Mật khẩu xác nhận không khớp.')

    setSubmitting(true)
    setError('')
    try {
      if (hasLocalPassword) {
        await authService.changePassword({
          current_password: currentPassword,
          new_password: newPassword,
        })
      } else {
        await authService.setPassword(newPassword)
      }
      if (auth) auth.logout()
      else tokenStorage.remove()
      navigate('/login', {
        replace: true,
        state: {
          message: hasLocalPassword
            ? 'Mật khẩu đã được thay đổi. Vui lòng đăng nhập lại.'
            : 'Mật khẩu đã được thiết lập. Vui lòng đăng nhập lại.',
        },
      })
    } catch (requestError) {
      setError(authSecurityErrorMessage(requestError))
    } finally {
      setSubmitting(false)
    }
  }

  const focusRing = isRecruiter
    ? 'focus:border-[#49BBBD] focus:ring-4 focus:ring-[#49BBBD]/15'
    : 'focus:border-[#49BBBD] focus:ring-4 focus:ring-[#49BBBD]/15'

  const inputClass = `w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2.5 pl-3.5 pr-11 text-sm text-slate-900 placeholder:text-slate-400 outline-none transition-[border-color,background-color,box-shadow] duration-150 focus:bg-white ${focusRing}`

  const primaryButtonClass = isRecruiter
    ? 'btn-press inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#49BBBD] px-4 py-2.5 text-xs sm:text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#35A7A9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#49BBBD] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-55'
    : 'btn-press inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#31999b] px-4 py-2.5 text-xs sm:text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#287f81] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#49BBBD] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-55'

  const modalIconBoxClass = isRecruiter
    ? 'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#49BBBD]/12 text-[#2b8789]'
    : 'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#49BBBD]/12 text-[#31999b]'

  const helpPath = isRecruiter ? '/help/recruiter' : '/help'

  const modalContent = modalOpen ? (
    <div
      className="motion-backdrop fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-[2px]"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) closeModal()
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="change-password-title"
        className="motion-dialog w-full max-w-md overflow-hidden rounded-3xl bg-white shadow-2xl ring-1 ring-slate-200/90"
      >
        {/* Modal Header */}
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 px-6 py-5">
          <div className="flex items-start gap-3.5">
            <span className={modalIconBoxClass}>
              <LockKeyhole size={19} aria-hidden="true" />
            </span>
            <div>
              <h2 id="change-password-title" className="text-lg font-bold tracking-tight text-slate-950">
                {hasLocalPassword ? 'Đổi mật khẩu' : 'Thiết lập mật khẩu'}
              </h2>
              <p className="mt-0.5 text-xs leading-5 text-slate-500">
                {hasLocalPassword
                  ? 'Nhập mật khẩu hiện tại và đặt mật khẩu mới an toàn hơn.'
                  : 'Tạo mật khẩu để có thể đăng nhập trực tiếp bằng email và mật khẩu.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={closeModal}
            disabled={submitting}
            aria-label="Đóng hộp thoại đổi mật khẩu"
            className="cursor-pointer rounded-full p-2 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 disabled:opacity-40"
          >
            <X size={18} />
          </button>
        </div>

        {/* Modal Form */}
        <form onSubmit={submit} noValidate className="px-6 py-5">
          <div className="space-y-4">
            {hasLocalPassword && (
              <div>
                <label htmlFor="current-password" className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Mật khẩu hiện tại
                </label>
                <div className="relative">
                  <input
                    id="current-password"
                    type={showCurrent ? 'text' : 'password'}
                    autoComplete="current-password"
                    autoFocus
                    required
                    value={currentPassword}
                    onChange={(event) => {
                      setCurrentPassword(event.target.value)
                      if (error) setError('')
                    }}
                    placeholder="Nhập mật khẩu hiện tại"
                    className={inputClass}
                  />
                  <button
                    type="button"
                    onClick={() => setShowCurrent((value) => !value)}
                    aria-label={showCurrent ? 'Ẩn mật khẩu hiện tại' : 'Hiện mật khẩu hiện tại'}
                    className="absolute inset-y-0 right-3 flex cursor-pointer items-center text-slate-400 transition-colors hover:text-slate-700"
                  >
                    {showCurrent ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>
            )}

            <div>
              <label htmlFor="new-password" className="mb-1.5 block text-xs font-semibold text-slate-700">
                Mật khẩu mới
              </label>
              <div className="relative">
                <input
                  id="new-password"
                  type={showNew ? 'text' : 'password'}
                  autoComplete="new-password"
                  autoFocus={!hasLocalPassword}
                  required
                  value={newPassword}
                  onChange={(event) => {
                    setNewPassword(event.target.value)
                    if (error) setError('')
                  }}
                  placeholder="Tối thiểu 8 ký tự"
                  className={inputClass}
                />
                <button
                  type="button"
                  onClick={() => setShowNew((value) => !value)}
                  aria-label={showNew ? 'Ẩn mật khẩu mới' : 'Hiện mật khẩu mới'}
                  className="absolute inset-y-0 right-3 flex cursor-pointer items-center text-slate-400 transition-colors hover:text-slate-700"
                >
                  {showNew ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              {newPassword && (
                <div className="mt-2 flex items-center gap-2" aria-live="polite">
                  <div className="flex gap-1" aria-hidden="true">
                    {[0, 1, 2].map((index) => (
                      <span
                        key={index}
                        className={`h-1 w-7 rounded-full transition-colors duration-200 ${
                          index < strength.bars ? strength.barClass : 'bg-slate-200'
                        }`}
                      />
                    ))}
                  </div>
                  <span className={`text-[11px] font-medium ${strength.textClass}`}>
                    {strength.label}
                  </span>
                </div>
              )}
            </div>

            <div>
              <label htmlFor="confirm-password" className="mb-1.5 block text-xs font-semibold text-slate-700">
                Xác nhận mật khẩu mới
              </label>
              <div className="relative">
                <input
                  id="confirm-password"
                  type={showConfirm ? 'text' : 'password'}
                  autoComplete="new-password"
                  required
                  value={confirmPassword}
                  onChange={(event) => {
                    setConfirmPassword(event.target.value)
                    if (error) setError('')
                  }}
                  placeholder="Nhập lại mật khẩu mới"
                  className={`${inputClass} ${
                    passwordMismatch
                      ? 'border-rose-300 focus:border-rose-400 focus:ring-rose-500/15'
                      : passwordsMatch
                        ? 'border-emerald-300 focus:border-emerald-500 focus:ring-emerald-500/15'
                        : ''
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm((value) => !value)}
                  aria-label={showConfirm ? 'Ẩn mật khẩu xác nhận' : 'Hiện mật khẩu xác nhận'}
                  className="absolute inset-y-0 right-3 flex cursor-pointer items-center text-slate-400 transition-colors hover:text-slate-700"
                >
                  {showConfirm ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              {passwordMismatch && (
                <p className="mt-1.5 text-[11px] font-medium text-rose-600">
                  Mật khẩu xác nhận không khớp.
                </p>
              )}
              {passwordsMatch && (
                <p className="mt-1.5 flex items-center gap-1 text-[11px] font-medium text-emerald-600">
                  <CheckCircle2 size={12} aria-hidden="true" />
                  Mật khẩu xác nhận khớp.
                </p>
              )}
            </div>
          </div>

          <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-slate-200/80 bg-slate-50 px-3.5 py-2.5 text-xs leading-5 text-slate-600">
            <ShieldCheck size={15} className="mt-0.5 shrink-0 text-slate-500" aria-hidden="true" />
            <span>Sau khi cập nhật thành công, GJob sẽ tự động đăng xuất để bảo vệ phiên làm việc của bạn.</span>
          </div>

          {error && (
            <div
              role="alert"
              className="motion-error mt-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700"
            >
              <AlertCircle size={15} className="mt-0.5 shrink-0 text-rose-500" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          {/* Modal Footer Actions */}
          <div className="mt-6 flex flex-col-reverse gap-2 border-t border-slate-100 pt-4 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={closeModal}
              disabled={submitting}
              className="cursor-pointer rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-50"
            >
              Hủy
            </button>
            <button type="submit" disabled={submitting} className={primaryButtonClass}>
              {submitting && <Loader2 size={16} className="animate-spin" aria-hidden="true" />}
              {hasLocalPassword ? 'Cập nhật mật khẩu' : 'Thiết lập mật khẩu'}
            </button>
          </div>
        </form>
      </section>
    </div>
  ) : null

  return (
    <>
      {/* ── RateIt-Style Soft Tonal Detail Panel (#F5F6FA on #FFFFFF canvas, borderless depth) ── */}
      <section
        className="rounded-2xl bg-[#F5F6FA] p-6 sm:p-8"
        aria-labelledby="account-management-panel-title"
      >
        <header className="pb-5">
          <h2 id="account-management-panel-title" className="text-lg font-bold tracking-tight text-slate-950">
            Quản lý tài khoản &amp; Bảo mật
          </h2>
          <p className="mt-1 text-xs leading-5 text-slate-500 sm:text-sm">
            Kiểm tra thông tin định danh, mật khẩu đăng nhập và phương thức liên kết tài khoản.
          </p>
        </header>

        <div className="divide-y divide-slate-200/80">
          {/* Section 1: Account Profile Summary (White fields inside #F5F6FA panel) */}
          <div className="py-5">
            <div className="mb-3.5">
              <h3 className="text-sm font-bold text-slate-900">Thông tin tài khoản</h3>
              <p className="mt-0.5 text-xs text-slate-500">
                Họ tên, địa chỉ email đăng ký và vai trò hoạt động trên GJob
              </p>
            </div>

            <div className="grid gap-2.5 sm:grid-cols-2">
              <div className="rounded-xl bg-white px-4 py-3">
                <p className="text-[11px] font-medium text-slate-400">Họ và tên</p>
                <p className="mt-0.5 truncate text-sm font-semibold text-slate-900">
                  {user?.full_name || 'Chưa cập nhật'}
                </p>
              </div>

              <div className="rounded-xl bg-white px-4 py-3">
                <p className="text-[11px] font-medium text-slate-400">Vai trò hệ thống</p>
                <div className="mt-0.5 flex items-center gap-2">
                  <span className="text-sm font-semibold text-slate-900">
                    {roleLabel(user?.role, variant)}
                  </span>
                  {joinedText && (
                    <span className="text-xs text-slate-400">· Từ {joinedText}</span>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white px-4 py-3 sm:col-span-2">
                <div className="min-w-0">
                  <p className="text-[11px] font-medium text-slate-400">Địa chỉ email đăng nhập</p>
                  <p className="mt-0.5 truncate text-sm font-semibold text-slate-900">
                    {user?.email || 'Chưa cập nhật email'}
                  </p>
                </div>
                {user?.email_verified && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700">
                    <BadgeCheck size={13} aria-hidden="true" />
                    Email đã xác minh
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Section 2: Password Row + Modal Trigger */}
          <div className="flex flex-col gap-4 py-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-sm font-bold text-slate-900">Mật khẩu đăng nhập</h3>
                {hasLocalPassword ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                    <CheckCircle2 size={11} aria-hidden="true" />
                    Đã thiết lập
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800">
                    Chưa thiết lập
                  </span>
                )}
              </div>
              <p className="mt-1 text-xs leading-5 text-slate-500">
                {hasLocalPassword
                  ? `Tài khoản ${user?.email || 'của bạn'} đang được bảo vệ bằng mật khẩu riêng.`
                  : 'Thiết lập mật khẩu để đăng nhập trực tiếp bằng email ngoài Google.'}
              </p>
            </div>

            <button
              type="button"
              onClick={openModal}
              className={`${primaryButtonClass} shrink-0 sm:min-w-[164px]`}
            >
              <KeyRound size={15} aria-hidden="true" />
              {hasLocalPassword ? 'Đổi mật khẩu' : 'Thiết lập mật khẩu'}
            </button>
          </div>

          {/* Section 3: Google Sign-In Row */}
          <div className="flex flex-col gap-3.5 py-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-sm font-bold text-slate-900">Đăng nhập với Google</h3>
                {hasGoogleLinked ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 ring-1 ring-emerald-200/80">
                    <CheckCircle2 size={11} aria-hidden="true" />
                    Đã liên kết
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full bg-slate-200/70 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                    Chưa liên kết
                  </span>
                )}
              </div>
              <p className="mt-1 text-xs leading-5 text-slate-500">
                {hasGoogleLinked
                  ? `Tài khoản ${user?.email ?? 'GJob'} đã được liên kết với Google để đăng nhập nhanh một chạm.`
                  : `Liên kết tài khoản Google (${user?.email ?? 'trùng email đăng nhập'}) để đăng nhập nhanh một chạm vào GJob.`}
              </p>
            </div>

            {!hasGoogleLinked && (
              <button
                type="button"
                onClick={() => setGoogleModalOpen(true)}
                className="btn-press inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-800 shadow-2xs transition-colors hover:border-[#49BBBD]/50 hover:text-[#2b8789] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#49BBBD] sm:min-w-[164px] sm:text-sm"
              >
                <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
                </svg>
                Liên kết Google
              </button>
            )}
          </div>

          {/* Section 4: Support & Legal Quick Links */}
          <div className="flex flex-col gap-3 pt-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-slate-900">Pháp lý &amp; Hỗ trợ</h3>
              <p className="mt-0.5 text-xs text-slate-500">
                Chính sách bảo vệ dữ liệu và trung tâm hướng dẫn sử dụng GJob.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
              <Link
                to="/privacy"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-xl bg-white px-3 py-2 text-slate-700 transition-colors hover:text-slate-950"
              >
                Bảo mật
                <ArrowUpRight size={13} className="text-slate-400" aria-hidden="true" />
              </Link>
              <Link
                to="/terms"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-xl bg-white px-3 py-2 text-slate-700 transition-colors hover:text-slate-950"
              >
                Điều khoản
                <ArrowUpRight size={13} className="text-slate-400" aria-hidden="true" />
              </Link>
              <Link
                to={helpPath}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-xl bg-white px-3 py-2 text-slate-700 transition-colors hover:text-slate-950"
              >
                Trợ giúp
                <ArrowUpRight size={13} className="text-slate-400" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {modalContent &&
        (typeof document !== 'undefined' ? createPortal(modalContent, document.body) : modalContent)}

      {googleModalOpen &&
        (() => {
          const googleModal = (
            <div
              className="motion-backdrop fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-[2px]"
              onMouseDown={(event) => {
                if (event.target === event.currentTarget) setGoogleModalOpen(false)
              }}
            >
              <section
                role="dialog"
                aria-modal="true"
                aria-labelledby="link-google-title"
                className="motion-dialog w-full max-w-md overflow-hidden rounded-3xl bg-white shadow-2xl ring-1 ring-slate-200/90"
              >
                <div className="flex items-start justify-between gap-4 border-b border-slate-100 px-6 py-5">
                  <div className="flex items-start gap-3.5">
                    <span className={modalIconBoxClass}>
                      <svg className="h-5 w-5" viewBox="0 0 24 24" aria-hidden="true">
                        <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                        <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                        <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                        <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
                      </svg>
                    </span>
                    <div>
                      <h2 id="link-google-title" className="text-lg font-bold tracking-tight text-slate-950">
                        Liên kết tài khoản Google
                      </h2>
                      <p className="mt-0.5 text-xs leading-5 text-slate-500">
                        Xác nhận tài khoản Google trùng khớp với email đăng nhập GJob của bạn.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setGoogleModalOpen(false)}
                    aria-label="Đóng cửa sổ liên kết Google"
                    className="cursor-pointer rounded-xl p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
                  >
                    <X size={18} />
                  </button>
                </div>

                <div className="space-y-4 px-6 py-5">
                  {user?.email && (
                    <div className="rounded-2xl border border-[#49BBBD]/25 bg-[#49BBBD]/[0.06] px-4 py-3 text-xs leading-5 text-slate-700">
                      Vui lòng chọn đúng tài khoản Google có địa chỉ{' '}
                      <strong className="font-semibold text-slate-950">{user.email}</strong> để liên kết an toàn.
                    </div>
                  )}

                  <GoogleAuthPanel
                    sessionLink
                    expectedEmail={user?.email}
                    onLinked={() => {
                      setGoogleModalOpen(false)
                      toast?.success('Đã liên kết tài khoản Google thành công.')
                    }}
                  />
                </div>
              </section>
            </div>
          )
          return typeof document !== 'undefined' ? createPortal(googleModal, document.body) : googleModal
        })()}
    </>
  )
}
