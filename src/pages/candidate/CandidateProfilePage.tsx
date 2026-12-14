import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import axios from 'axios'
import {
  AlertCircle,
  CheckCircle2,
  FileText,
  Loader2,
  Mail,
  MapPin,
  Phone,
  Sparkles,
  User as UserIcon,
} from 'lucide-react'
import CandidatePublicProfileCard from '../../components/candidate/CandidatePublicProfileCard'
import AvatarUploader from '../../components/common/AvatarUploader'
import { useAuth } from '../../hooks/useAuth'
import { useDataRefreshVersion } from '../../hooks/useDataRefreshVersion'
import { useToast } from '../../hooks/useToast'
import { userService } from '../../services/userService'
import type { UpdateProfileRequest, User } from '../../types/auth'

const BIO_MAX = 500

function isValidPhone(value: string): boolean {
  return /^(\+84|0)[0-9]{9}$/.test(value.replace(/\s/g, ''))
}

function mapLoadError(err: unknown): string {
  if (!axios.isAxiosError(err)) return 'Đã xảy ra lỗi không xác định.'
  const status = err.response?.status
  if (status === 401) return 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.'
  if (!err.response) return 'Không thể kết nối đến máy chủ. Kiểm tra kết nối mạng của bạn.'
  return 'Không thể tải thông tin tài khoản. Vui lòng thử lại.'
}

function mapSaveError(err: unknown): string {
  if (!axios.isAxiosError(err)) return 'Đã xảy ra lỗi không xác định. Vui lòng thử lại.'
  const status = err.response?.status
  switch (status) {
    case 400:
    case 422:
      return 'Thông tin nhập vào chưa đúng định dạng. Vui lòng kiểm tra lại.'
    case 401:
      return 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.'
    case 403:
      return 'Bạn không có quyền thực hiện thao tác này.'
    default:
      if (!err.response) return 'Không thể kết nối đến máy chủ.'
      return status && status >= 500
        ? 'Máy chủ đang gặp sự cố. Vui lòng thử lại sau.'
        : 'Cập nhật thất bại. Vui lòng thử lại.'
  }
}

function ProfilePageSkeleton() {
  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)]">
      <div className="animate-pulse space-y-5 rounded-2xl border border-slate-200 bg-white p-6">
        <div className="h-5 w-48 rounded bg-slate-200" />
        {[0, 1, 2, 3, 4].map((i) => (
          <div key={i} className="space-y-2">
            <div className="h-3.5 w-24 rounded bg-slate-200" />
            <div className="h-11 w-full rounded-xl bg-slate-100" />
          </div>
        ))}
      </div>
      <div className="space-y-5">
        <div className="h-44 animate-pulse rounded-2xl border border-slate-200 bg-white p-5" />
        <div className="h-64 animate-pulse rounded-2xl border border-slate-200 bg-white p-5" />
      </div>
    </div>
  )
}

export default function CandidateProfilePage() {
  const { updateUser } = useAuth()
  const { success: toastSuccess, error: toastError } = useToast()
  const refreshVersion = useDataRefreshVersion()

  const [profile, setProfile] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [requestVersion, setRequestVersion] = useState(0)

  // Inline editable form fields
  const [fullName, setFullName] = useState('')
  const [phone, setPhone] = useState('')
  const [address, setAddress] = useState('')
  const [bio, setBio] = useState('')
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false

    userService
      .getCurrentUser()
      .then((data) => {
        if (cancelled) return
        setProfile(data)
        setFullName(data.full_name ?? '')
        setPhone(data.phone ?? '')
        setAddress(data.address ?? '')
        setBio(data.bio ?? '')
        setLoadError(null)
      })
      .catch((err) => {
        if (!cancelled) setLoadError(mapLoadError(err))
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [refreshVersion, requestVersion])

  const completeness = useMemo(() => {
    if (!profile) return { percent: 0, filledCount: 0, total: 5 }
    const fields = [
      Boolean(fullName.trim()),
      Boolean(profile.email?.trim()),
      Boolean(phone.trim()),
      Boolean(address.trim()),
      Boolean(bio.trim()),
    ]
    const filledCount = fields.filter(Boolean).length
    return {
      percent: Math.round((filledCount / fields.length) * 100),
      filledCount,
      total: fields.length,
    }
  }, [profile, fullName, phone, address, bio])

  const isDirty = useMemo(() => {
    if (!profile) return false
    return (
      fullName.trim() !== (profile.full_name ?? '').trim() ||
      phone.trim() !== (profile.phone ?? '').trim() ||
      address.trim() !== (profile.address ?? '').trim() ||
      bio.trim() !== (profile.bio ?? '').trim()
    )
  }, [profile, fullName, phone, address, bio])

  const nameError = fullName.trim() === '' ? 'Họ và tên là bắt buộc.' : undefined
  const phoneError =
    phone.trim() && !isValidPhone(phone)
      ? 'Số điện thoại không hợp lệ (VD: 0901234567 hoặc +84901234567).'
      : undefined
  const bioError = bio.length > BIO_MAX ? `Giới thiệu tối đa ${BIO_MAX} ký tự.` : undefined
  const canSave = !saving && isDirty && !nameError && !phoneError && !bioError

  const resetEdits = () => {
    if (!profile) return
    setFullName(profile.full_name ?? '')
    setPhone(profile.phone ?? '')
    setAddress(profile.address ?? '')
    setBio(profile.bio ?? '')
    setSaveError(null)
  }

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    if (!canSave || !profile) return

    setSaveError(null)
    setSaving(true)
    const payload: UpdateProfileRequest = {
      full_name: fullName.trim(),
      phone: phone.trim() || null,
      address: address.trim() || null,
      bio: bio.trim() || null,
    }

    try {
      await updateUser(payload)
      setProfile((prev) =>
        prev
          ? {
              ...prev,
              full_name: payload.full_name ?? prev.full_name,
              phone: payload.phone ?? null,
              address: payload.address ?? null,
              bio: payload.bio ?? null,
            }
          : prev,
      )
      toastSuccess('Đã lưu thông tin cá nhân thành công.')
    } catch (err) {
      const msg = mapSaveError(err)
      setSaveError(msg)
      toastError(msg)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
        {/* Breadcrumb */}
        <nav
          className="mb-6 flex items-center gap-2 text-xs text-slate-400"
          aria-label="breadcrumb"
        >
          <Link to="/" className="transition-colors hover:text-[#49BBBD]">
            Trang chủ
          </Link>
          <span>/</span>
          <span className="font-medium text-slate-600">Hồ sơ cá nhân</span>
        </nav>

        {loading && <ProfilePageSkeleton />}

        {!loading && loadError && (
          <div
            role="alert"
            className="flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-5 text-sm text-red-700"
          >
            <AlertCircle size={17} className="mt-0.5 shrink-0 text-red-500" />
            <div>
              <p className="mb-1 font-semibold">Không thể tải thông tin</p>
              <p>{loadError}</p>
              <button
                type="button"
                onClick={() => {
                  setLoading(true)
                  setLoadError(null)
                  setRequestVersion((v) => v + 1)
                }}
                className="mt-2 text-xs font-semibold text-red-600 underline hover:no-underline"
              >
                Thử lại
              </button>
            </div>
          </div>
        )}

        {!loading && !loadError && profile && (
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)] lg:items-start">
            {/* ── LEFT COLUMN (~63%): Inline Editable Personal Info ── */}
            <section className="rounded-2xl border border-slate-200 bg-white shadow-sm shadow-slate-200/50">
              <div className="border-b border-slate-100 px-6 py-5">
                <h1 className="text-lg font-bold text-slate-900">Cài đặt thông tin cá nhân</h1>
                <p className="mt-1 text-xs text-slate-500">
                  <span className="font-semibold text-red-500">(*)</span> Các thông tin bắt buộc
                </p>
              </div>

              <form onSubmit={handleSubmit} noValidate className="space-y-5 px-6 py-6">
                {saveError && (
                  <div
                    role="alert"
                    className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
                  >
                    <AlertCircle size={16} className="mt-0.5 shrink-0 text-red-500" />
                    <span>{saveError}</span>
                  </div>
                )}

                {/* Full Name */}
                <div>
                  <label
                    htmlFor="profile-fullname"
                    className="mb-1.5 flex items-center gap-1.5 text-sm font-medium text-slate-700"
                  >
                    <UserIcon size={14} className="text-slate-400" />
                    Họ và tên <span className="text-red-500">*</span>
                  </label>
                  <input
                    id="profile-fullname"
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Nhập họ và tên của bạn"
                    className={`w-full rounded-xl border px-4 py-2.5 text-sm text-slate-900 outline-none transition ${
                      nameError
                        ? 'border-red-400 bg-white focus:ring-2 focus:ring-red-400/30'
                        : 'border-slate-200 bg-white focus:border-[#49BBBD] focus:ring-2 focus:ring-[#49BBBD]/20'
                    }`}
                  />
                  {nameError && (
                    <p className="mt-1 flex items-center gap-1 text-xs text-red-600">
                      <AlertCircle size={12} /> {nameError}
                    </p>
                  )}
                </div>

                {/* Phone */}
                <div>
                  <label
                    htmlFor="profile-phone"
                    className="mb-1.5 flex items-center gap-1.5 text-sm font-medium text-slate-700"
                  >
                    <Phone size={14} className="text-slate-400" />
                    Số điện thoại
                  </label>
                  <input
                    id="profile-phone"
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="VD: 0901234567"
                    className={`w-full rounded-xl border px-4 py-2.5 text-sm text-slate-900 outline-none transition ${
                      phoneError
                        ? 'border-red-400 bg-white focus:ring-2 focus:ring-red-400/30'
                        : 'border-slate-200 bg-white focus:border-[#49BBBD] focus:ring-2 focus:ring-[#49BBBD]/20'
                    }`}
                  />
                  {phoneError && (
                    <p className="mt-1 flex items-center gap-1 text-xs text-red-600">
                      <AlertCircle size={12} /> {phoneError}
                    </p>
                  )}
                </div>

                {/* Email (Read-only like TopCV) */}
                <div>
                  <label
                    htmlFor="profile-email"
                    className="mb-1.5 flex items-center gap-1.5 text-sm font-medium text-slate-700"
                  >
                    <Mail size={14} className="text-slate-400" />
                    Email
                  </label>
                  <input
                    id="profile-email"
                    type="email"
                    value={profile.email}
                    disabled
                    readOnly
                    className="w-full cursor-not-allowed rounded-xl border border-slate-200 bg-slate-100 px-4 py-2.5 text-sm text-slate-500"
                  />
                </div>

                {/* Address */}
                <div>
                  <label
                    htmlFor="profile-address"
                    className="mb-1.5 flex items-center gap-1.5 text-sm font-medium text-slate-700"
                  >
                    <MapPin size={14} className="text-slate-400" />
                    Địa chỉ
                  </label>
                  <input
                    id="profile-address"
                    type="text"
                    maxLength={500}
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="Nhập địa chỉ hiện tại (VD: Hai Bà Trưng, Hà Nội)"
                    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 outline-none transition focus:border-[#49BBBD] focus:ring-2 focus:ring-[#49BBBD]/20"
                  />
                </div>

                {/* Bio */}
                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <label
                      htmlFor="profile-bio"
                      className="flex items-center gap-1.5 text-sm font-medium text-slate-700"
                    >
                      <FileText size={14} className="text-slate-400" />
                      Giới thiệu bản thân
                    </label>
                    <span
                      className={`text-xs ${
                        bio.length > BIO_MAX ? 'font-semibold text-red-600' : 'text-slate-400'
                      }`}
                    >
                      {bio.length}/{BIO_MAX}
                    </span>
                  </div>
                  <textarea
                    id="profile-bio"
                    rows={4}
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    placeholder="Mô tả ngắn gọn về bản thân, định hướng nghề nghiệp hoặc thế mạnh của bạn..."
                    className={`w-full rounded-xl border px-4 py-2.5 text-sm leading-relaxed text-slate-900 outline-none transition ${
                      bioError
                        ? 'border-red-400 bg-white focus:ring-2 focus:ring-red-400/30'
                        : 'border-slate-200 bg-white focus:border-[#49BBBD] focus:ring-2 focus:ring-[#49BBBD]/20'
                    }`}
                  />
                  {bioError && (
                    <p className="mt-1 flex items-center gap-1 text-xs text-red-600">
                      <AlertCircle size={12} /> {bioError}
                    </p>
                  )}
                </div>

                {/* Actions */}
                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <button
                    type="submit"
                    disabled={!canSave}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#49BBBD] px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-[#49BBBD]/90 active:bg-[#49BBBD]/80 disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    {saving && <Loader2 size={15} className="animate-spin" />}
                    Lưu
                  </button>

                  {isDirty && !saving && (
                    <button
                      type="button"
                      onClick={resetEdits}
                      className="rounded-xl px-4 py-2.5 text-xs font-semibold text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
                    >
                      Hủy thay đổi
                    </button>
                  )}
                </div>
              </form>
            </section>

            {/* ── RIGHT COLUMN (~37%): Avatar & Welcome + Public Profile Toggle ── */}
            <aside className="space-y-5">
              {/* Card 1: Avatar + Identity + Compact Completeness */}
              <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm shadow-slate-200/50">
                <div className="flex items-center gap-4">
                  <AvatarUploader
                    avatarUrl={profile.avatar_url}
                    fullName={fullName || profile.full_name}
                    size="lg"
                    accentColor="#49BBBD"
                    onUploaded={(newUrl) =>
                      setProfile((prev) => (prev ? { ...prev, avatar_url: newUrl } : prev))
                    }
                    onDeleted={() =>
                      setProfile((prev) => (prev ? { ...prev, avatar_url: null } : prev))
                    }
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs text-slate-500">Chào bạn trở lại,</p>
                    <p className="truncate text-base font-bold text-slate-900">
                      {fullName || profile.full_name}
                    </p>
                    <span className="mt-1.5 inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                      <CheckCircle2 size={11} className="text-emerald-500" />
                      Ứng viên · Đã xác thực
                    </span>
                  </div>
                </div>

                {/* Compact Completeness Bar */}
                <div className="mt-4 border-t border-slate-100 pt-4">
                  <div className="flex items-center justify-between text-xs">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-slate-700">
                      <Sparkles
                        size={13}
                        className={
                          completeness.percent === 100 ? 'text-emerald-500' : 'text-[#49BBBD]'
                        }
                      />
                      Độ hoàn thiện hồ sơ
                    </span>
                    <span
                      className={`font-bold ${
                        completeness.percent === 100 ? 'text-emerald-600' : 'text-[#49BBBD]'
                      }`}
                    >
                      {completeness.percent}%
                    </span>
                  </div>
                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        completeness.percent === 100
                          ? 'bg-emerald-500'
                          : completeness.percent >= 60
                          ? 'bg-[#49BBBD]'
                          : 'bg-amber-500'
                      }`}
                      style={{ width: `${completeness.percent}%` }}
                    />
                  </div>
                  <p className="mt-1.5 text-[11px] text-slate-500">
                    {completeness.percent === 100
                      ? 'Hồ sơ cá nhân của bạn đã hoàn thiện đầy đủ.'
                      : `Đã điền ${completeness.filledCount}/${completeness.total} mục thông tin cá nhân.`}
                  </p>
                </div>
              </section>

              {/* Card 2: Public Profile Discovery Toggle + Modal Launcher */}
              <CandidatePublicProfileCard />
            </aside>
          </div>
        )}
      </main>
    </div>
  )
}
