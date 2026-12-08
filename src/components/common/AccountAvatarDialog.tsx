import { useContext, useEffect, useId, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import axios from 'axios'
import { AlertCircle, Camera, ImageUp, Loader2, Trash2, X } from 'lucide-react'
import { AuthContext } from '../../contexts/AuthContext'
import { ToastContext } from '../../contexts/toastContextValue'
import { useUserAvatar } from '../../hooks/useUserAvatar'
import { userService } from '../../services/userService'
import { notifyDataRefresh } from '../../utils/dataRefresh'

export type AccountAvatarDialogProps = {
  open: boolean
  onClose: () => void
  fullName: string
  avatarUrl?: string | null
  variant?: 'candidate' | 'recruiter'
}

const MAX_FILE_SIZE = 5 * 1024 * 1024 // 5MB
const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp']

function extractUploadErrorMessage(err: unknown, fallback: string): string {
  if (axios.isAxiosError(err)) {
    const status = err.response?.status
    if (status === 401) return 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.'
    if (status === 413) return 'Dung lượng tệp ảnh quá lớn (tối đa 5MB).'
    const detail = (err.response?.data as { detail?: unknown } | undefined)?.detail
    if (typeof detail === 'string' && detail.trim()) return detail
    if (!err.response) return 'Không thể kết nối tới máy chủ. Vui lòng kiểm tra mạng.'
  }
  return err instanceof Error && err.message ? err.message : fallback
}

export default function AccountAvatarDialog({
  open,
  onClose,
  fullName,
  avatarUrl,
  variant = 'candidate',
}: AccountAvatarDialogProps) {
  const fileInputId = useId()
  const titleId = useId()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const dialogRef = useRef<HTMLDivElement>(null)

  const auth = useContext(AuthContext)
  const toast = useContext(ToastContext)

  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [confirmRemove, setConfirmRemove] = useState(false)
  const [isUploading, setIsUploading] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const currentBlobUrl = useUserAvatar(avatarUrl)
  const isBusy = isUploading || isDeleting
  const isRecruiter = variant === 'recruiter'

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl)
    }
  }, [previewUrl])

  const resetLocalState = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl)
    setPreviewUrl(null)
    setSelectedFile(null)
    setConfirmRemove(false)
    setError(null)
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  const handleClose = () => {
    if (isBusy) return
    resetLocalState()
    onClose()
  }

  useEffect(() => {
    if (!open) return
    dialogRef.current?.focus()
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isBusy) {
        if (previewUrl) URL.revokeObjectURL(previewUrl)
        setPreviewUrl(null)
        setSelectedFile(null)
        setConfirmRemove(false)
        setError(null)
        onClose()
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [open, isBusy, onClose, previewUrl])

  if (!open) return null

  const parts = fullName.trim().split(/\s+/)
  const initials =
    parts.length >= 2
      ? (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
      : fullName.charAt(0).toUpperCase() || '?'

  const openFilePicker = () => {
    if (isBusy) return
    fileInputRef.current?.click()
  }

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setError(null)
    setConfirmRemove(false)
    const file = event.target.files?.[0]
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

    if (previewUrl) URL.revokeObjectURL(previewUrl)
    setSelectedFile(file)
    setPreviewUrl(URL.createObjectURL(file))
  }

  const handleSave = async () => {
    if (!selectedFile || isBusy) return
    setIsUploading(true)
    setError(null)

    try {
      const updatedUser = await userService.uploadAvatar(selectedFile)
      auth?.updateAuthenticatedUser({ avatar_url: updatedUser.avatar_url })
      notifyDataRefresh()
      toast?.success(avatarUrl ? 'Đã đổi ảnh đại diện thành công!' : 'Đã thêm ảnh đại diện thành công!')
      resetLocalState()
      onClose()
    } catch (err: unknown) {
      setError(extractUploadErrorMessage(err, 'Không thể tải lên ảnh đại diện. Vui lòng thử lại.'))
    } finally {
      setIsUploading(false)
    }
  }

  const handleDelete = async () => {
    if (isBusy) return
    setIsDeleting(true)
    setError(null)

    try {
      await userService.deleteAvatar()
      auth?.updateAuthenticatedUser({ avatar_url: null })
      notifyDataRefresh()
      toast?.info('Đã gỡ ảnh đại diện.')
      resetLocalState()
      onClose()
    } catch (err: unknown) {
      setError(extractUploadErrorMessage(err, 'Không thể gỡ ảnh đại diện. Vui lòng thử lại.'))
    } finally {
      setIsDeleting(false)
    }
  }

  const displayedImage = previewUrl ?? currentBlobUrl
  const hasExistingAvatar = Boolean(avatarUrl)
  const primaryBtnClass = isRecruiter
    ? 'bg-[#1C1C1C] hover:bg-black focus-visible:ring-[#1C1C1C]'
    : 'bg-[#49BBBD] hover:bg-[#3CA8AA] focus-visible:ring-[#49BBBD]'

  const dialogNode = (
    <div
      className={`motion-backdrop fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs ${
        isRecruiter ? 'font-[Inter,sans-serif]' : ''
      }`}
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) handleClose()
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className="motion-dialog w-full max-w-sm rounded-2xl border border-slate-200/80 bg-white p-6 shadow-2xl outline-none"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-4">
          <div>
            <h2 id={titleId} className="text-base font-bold text-slate-950">
              {previewUrl ? 'Xem trước ảnh đại diện' : hasExistingAvatar ? 'Đổi ảnh đại diện' : 'Thêm ảnh đại diện'}
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Hỗ trợ JPG, PNG hoặc WEBP (tối đa 5MB)
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            disabled={isBusy}
            aria-label="Đóng hộp thoại ảnh đại diện"
            className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <input
          id={fileInputId}
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="hidden"
          onChange={handleFileChange}
        />

        <div className="my-6 flex flex-col items-center">
          <button
            type="button"
            onClick={openFilePicker}
            disabled={isBusy}
            aria-label="Chọn tệp ảnh đại diện từ máy tính"
            className={`group relative flex h-32 w-32 items-center justify-center overflow-hidden rounded-full border-2 border-slate-200 text-3xl font-bold text-white shadow-md ring-4 transition-transform hover:scale-[1.02] focus-visible:outline-none focus-visible:ring-2 disabled:pointer-events-none ${
              isRecruiter ? 'ring-black/[0.06] focus-visible:ring-[#1C1C1C]' : 'ring-[#49BBBD]/15 focus-visible:ring-[#49BBBD]'
            }`}
            style={{ backgroundColor: displayedImage ? 'transparent' : isRecruiter ? '#1C1C1C' : '#49BBBD' }}
          >
            {displayedImage ? (
              <img
                src={displayedImage}
                alt={`Ảnh đại diện của ${fullName}`}
                className="h-full w-full object-cover object-center"
              />
            ) : (
              <span className="select-none">{initials}</span>
            )}
            <span className="absolute inset-0 flex flex-col items-center justify-center gap-1 bg-slate-950/50 text-white opacity-0 transition-opacity duration-150 group-hover:opacity-100 group-focus-visible:opacity-100">
              <Camera size={22} aria-hidden="true" />
              <span className="text-[11px] font-semibold">Chọn ảnh</span>
            </span>
          </button>

          <p className="mt-3 max-w-full truncate text-sm font-semibold text-slate-900">{fullName}</p>
          {selectedFile ? (
            <span className="mt-1 max-w-[240px] truncate rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-600">
              {selectedFile.name}
            </span>
          ) : (
            <p className="mt-1 text-center text-xs text-slate-500">
              Nhấn vào vòng tròn hoặc nút bên dưới để tải ảnh lên
            </p>
          )}
        </div>

        {error && (
          <div
            role="alert"
            className="motion-error mb-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700"
          >
            <AlertCircle size={15} className="mt-0.5 shrink-0 text-red-500" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        {previewUrl ? (
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={openFilePicker}
              disabled={isBusy}
              className="btn-press flex-1 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-50"
            >
              Chọn ảnh khác
            </button>
            <button
              type="button"
              onClick={() => void handleSave()}
              disabled={isBusy}
              className={`btn-press inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl px-3.5 py-2.5 text-xs font-semibold text-white shadow-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:opacity-60 ${primaryBtnClass}`}
            >
              {isUploading ? (
                <>
                  <Loader2 size={14} className="animate-spin" aria-hidden="true" />
                  <span>Đang lưu...</span>
                </>
              ) : (
                <span>Lưu ảnh đại diện</span>
              )}
            </button>
          </div>
        ) : confirmRemove ? (
          <div className="rounded-xl border border-red-100 bg-red-50/60 p-3">
            <p className="text-center text-xs font-medium text-slate-700">
              Gỡ ảnh đại diện hiện tại và quay về chữ cái viết tắt?
            </p>
            <div className="mt-3 flex items-center gap-2">
              <button
                type="button"
                onClick={() => setConfirmRemove(false)}
                disabled={isBusy}
                className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-50"
              >
                Hủy
              </button>
              <button
                type="button"
                onClick={() => void handleDelete()}
                disabled={isBusy}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-red-600 px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-red-700 disabled:opacity-60"
              >
                {isDeleting ? (
                  <>
                    <Loader2 size={14} className="animate-spin" aria-hidden="true" />
                    <span>Đang gỡ...</span>
                  </>
                ) : (
                  <span>Xác nhận gỡ</span>
                )}
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-2">
            <button
              type="button"
              onClick={openFilePicker}
              disabled={isBusy}
              className={`btn-press inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:opacity-60 ${primaryBtnClass}`}
            >
              <ImageUp size={16} aria-hidden="true" />
              <span>{hasExistingAvatar ? 'Chọn ảnh mới từ máy tính' : 'Tải ảnh từ máy tính'}</span>
            </button>

            {hasExistingAvatar && (
              <button
                type="button"
                onClick={() => setConfirmRemove(true)}
                disabled={isBusy}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-red-600 transition-colors hover:bg-red-50 disabled:opacity-50"
              >
                <Trash2 size={14} aria-hidden="true" />
                <span>Gỡ ảnh hiện tại</span>
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  )

  if (typeof document === 'undefined') return dialogNode
  return createPortal(dialogNode, document.body)
}
