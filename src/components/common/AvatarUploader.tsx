import { useRef, useState, useId } from 'react'
import { AlertCircle, Camera, CheckCircle2, Loader2, Trash2, X } from 'lucide-react'
import { useAuth } from '../../hooks/useAuth'
import { useUserAvatar } from '../../hooks/useUserAvatar'
import { userService } from '../../services/userService'

type AvatarUploaderProps = {
  avatarUrl?: string | null
  fullName: string
  size?: 'md' | 'lg' | 'xl'
  editable?: boolean
  accentColor?: string
  onUploaded?: (newUrl: string | null) => void
  onDeleted?: () => void
}

const MAX_FILE_SIZE = 5 * 1024 * 1024 // 5MB
const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp']

export default function AvatarUploader({
  avatarUrl,
  fullName,
  size = 'lg',
  editable = true,
  accentColor = '#49BBBD',
  onUploaded,
  onDeleted,
}: AvatarUploaderProps) {
  const fileInputId = useId()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const { updateAuthenticatedUser } = useAuth()

  // Track local override to react instantly to local upload/delete operations
  const [prevAvatarUrl, setPrevAvatarUrl] = useState(avatarUrl)
  const [overrideUrl, setOverrideUrl] = useState<string | null | undefined>(undefined)

  if (avatarUrl !== prevAvatarUrl) {
    setPrevAvatarUrl(avatarUrl)
    setOverrideUrl(undefined)
  }

  const effectiveAvatarUrl = overrideUrl !== undefined ? overrideUrl : avatarUrl

  // Use hook to fetch authenticated avatar blob
  const currentBlobUrl = useUserAvatar(effectiveAvatarUrl)

  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [isUploading, setIsUploading] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  // Compute initials fallback
  const parts = fullName.trim().split(/\s+/)
  const initials = parts.length >= 2
    ? (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
    : fullName.charAt(0).toUpperCase() || '?'

  const sizeClasses = {
    md: 'w-16 h-16 text-xl',
    lg: 'w-24 h-24 text-3xl',
    xl: 'w-32 h-32 text-4xl',
  }[size]

  const buttonSizeClasses = {
    md: 'w-7 h-7 p-1.5',
    lg: 'w-9 h-9 p-2',
    xl: 'w-10 h-10 p-2.5',
  }[size]

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setError(null)
    const file = e.target.files?.[0]
    if (!file) return

    if (!ACCEPTED_TYPES.includes(file.type)) {
      setError('Chỉ chấp nhận tệp ảnh định dạng JPG, PNG hoặc WEBP.')
      if (fileInputRef.current) fileInputRef.current.value = ''
      return
    }

    if (file.size > MAX_FILE_SIZE) {
      setError('Dung lượng tệp ảnh không được vượt quá 5MB.')
      if (fileInputRef.current) fileInputRef.current.value = ''
      return
    }

    setSelectedFile(file)
    const objectUrl = URL.createObjectURL(file)
    setPreviewUrl(objectUrl)
  }

  const handleCancelPreview = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl)
    setPreviewUrl(null)
    setSelectedFile(null)
    setError(null)
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  const handleSaveAvatar = async () => {
    if (!selectedFile) return
    setIsUploading(true)
    setError(null)

    try {
      const updatedUser = await userService.uploadAvatar(selectedFile)
      setOverrideUrl(updatedUser.avatar_url)
      updateAuthenticatedUser({ avatar_url: updatedUser.avatar_url })
      onUploaded?.(updatedUser.avatar_url ?? null)
      setSuccess('Cập nhật ảnh đại diện thành công!')
      setTimeout(() => setSuccess(null), 3500)
      handleCancelPreview()
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Không thể tải lên ảnh đại diện. Vui lòng thử lại.'
      setError(message)
    } finally {
      setIsUploading(false)
    }
  }

  const handleDeleteAvatar = async () => {
    if (!window.confirm('Bạn có chắc chắn muốn gỡ ảnh đại diện này không?')) return
    setIsDeleting(true)
    setError(null)

    try {
      await userService.deleteAvatar()
      setOverrideUrl(null)
      updateAuthenticatedUser({ avatar_url: null })
      onDeleted?.()
      setSuccess('Đã gỡ ảnh đại diện.')
      setTimeout(() => setSuccess(null), 3500)
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Không thể gỡ ảnh đại diện. Vui lòng thử lại.'
      setError(message)
    } finally {
      setIsDeleting(false)
    }
  }

  const displayImage = currentBlobUrl

  return (
    <div className="flex flex-col items-center sm:items-start gap-3">
      <div className="relative group">
        {/* Avatar Display Container */}
        <div
          className={`${sizeClasses} rounded-full overflow-hidden shrink-0 flex items-center justify-center font-bold text-white shadow-md ring-4 ring-white border border-slate-200 transition-all select-none`}
          style={{ backgroundColor: displayImage ? 'transparent' : accentColor }}
        >
          {displayImage ? (
            <img
              src={displayImage}
              alt={`Ảnh đại diện của ${fullName}`}
              className="w-full h-full object-cover object-center"
            />
          ) : (
            <span>{initials}</span>
          )}
        </div>

        {/* Action Buttons overlay for editable mode */}
        {editable && (
          <div className="absolute -bottom-1 -right-1 flex items-center gap-1.5">
            <label
              htmlFor={fileInputId}
              className={`${buttonSizeClasses} rounded-full text-white hover:opacity-90 shadow-md cursor-pointer flex items-center justify-center transition-transform hover:scale-105 active:scale-95`}
              style={{ backgroundColor: accentColor }}
              title="Tải ảnh mới từ máy tính"
            >
              <Camera className="w-full h-full" />
              <input
                id={fileInputId}
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={handleFileChange}
              />
            </label>

            {effectiveAvatarUrl && (
              <button
                type="button"
                onClick={handleDeleteAvatar}
                disabled={isDeleting}
                className={`${buttonSizeClasses} rounded-full bg-red-600 text-white hover:bg-red-700 shadow-md flex items-center justify-center transition-transform hover:scale-105 active:scale-95 disabled:opacity-50`}
                title="Gỡ ảnh đại diện"
              >
                {isDeleting ? <Loader2 className="w-full h-full animate-spin" /> : <Trash2 className="w-full h-full" />}
              </button>
            )}
          </div>
        )}
      </div>

      {/* Alerts */}
      {error && (
        <div className="flex items-center gap-1.5 text-xs text-red-600 bg-red-50 border border-red-200 px-3 py-1.5 rounded-lg">
          <AlertCircle size={14} className="shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="flex items-center gap-1.5 text-xs text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-lg">
          <CheckCircle2 size={14} className="shrink-0 text-emerald-600" />
          <span>{success}</span>
        </div>
      )}

      {/* Preview Confirmation Modal */}
      {previewUrl && (
        <div className="motion-backdrop fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="motion-dialog w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl border border-slate-100 flex flex-col items-center">
            <div className="w-full flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-bold text-slate-900 text-base">Xem trước ảnh đại diện</h3>
              <button
                type="button"
                onClick={handleCancelPreview}
                disabled={isUploading}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100"
              >
                <X size={18} />
              </button>
            </div>

            {/* Circular Preview */}
            <div className="my-6">
              <div className="w-36 h-36 rounded-full overflow-hidden ring-4 ring-teal-500/20 shadow-inner border-2 border-slate-200">
                <img
                  src={previewUrl}
                  alt="Ảnh xem trước"
                  className="w-full h-full object-cover object-center"
                />
              </div>
            </div>

            <p className="text-xs text-slate-500 text-center mb-6">
              Ảnh sẽ tự động được căn giữa, nén nhẹ và hiển thị dưới dạng hình tròn trên hồ sơ của bạn.
            </p>

            {/* Action buttons */}
            <div className="flex w-full items-center gap-3">
              <button
                type="button"
                onClick={handleCancelPreview}
                disabled={isUploading}
                className="flex-1 py-2.5 px-4 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors"
              >
                Hủy bỏ
              </button>
              <button
                type="button"
                onClick={handleSaveAvatar}
                disabled={isUploading}
                className="flex-1 py-2.5 px-4 text-xs font-semibold text-white hover:opacity-90 rounded-xl shadow-xs transition-opacity flex items-center justify-center gap-1.5 disabled:opacity-50"
                style={{ backgroundColor: accentColor }}
              >
                {isUploading ? (
                  <>
                    <Loader2 size={14} className="animate-spin" />
                    <span>Đang lưu...</span>
                  </>
                ) : (
                  <span>Lưu ảnh đại diện</span>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
