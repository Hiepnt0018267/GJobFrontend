import { useEffect, useState } from 'react'
import { Download, ExternalLink, FileArchive, FileSpreadsheet, FileText, LoaderCircle } from 'lucide-react'
import { connectService } from '../../services/connectService'
import type { ConnectMessageAttachment } from '../../types/connect'
import { formatFileSize } from '../../types/cv'

type Props = {
  conversationId: string
  messageId: string
  attachment: ConnectMessageAttachment
  own: boolean
  onPreviewImage?: (src: string, filename: string) => void
}

function DocumentIcon({ mimeType }: { mimeType: string }) {
  if (mimeType.includes('sheet') || mimeType.includes('excel') || mimeType === 'text/csv') {
    return <FileSpreadsheet size={18} aria-hidden="true" />
  }
  if (mimeType.includes('zip')) {
    return <FileArchive size={18} aria-hidden="true" />
  }
  return <FileText size={18} aria-hidden="true" />
}

export default function ConnectMessageAttachmentView({
  conversationId,
  messageId,
  attachment,
  own,
  onPreviewImage,
}: Props) {
  const [imageUrl, setImageUrl] = useState<string | null>(null)
  const [imageFailed, setImageFailed] = useState(false)
  const [busyAction, setBusyAction] = useState<'view' | 'download' | null>(null)

  useEffect(() => {
    if (!attachment.is_image) return
    const controller = new AbortController()
    let objectUrl: string | null = null

    const timer = window.setTimeout(async () => {
      try {
        const blob = await connectService.fetchAttachmentBlob(
          conversationId,
          messageId,
          false,
          controller.signal,
        )
        if (controller.signal.aborted) return
        objectUrl = URL.createObjectURL(blob)
        setImageUrl(objectUrl)
      } catch {
        if (!controller.signal.aborted) setImageFailed(true)
      }
    }, 0)

    return () => {
      window.clearTimeout(timer)
      controller.abort()
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [attachment.is_image, conversationId, messageId])

  const openOrDownload = async (download: boolean) => {
    if (busyAction) return
    setBusyAction(download ? 'download' : 'view')
    try {
      const blob = await connectService.fetchAttachmentBlob(conversationId, messageId, download)
      const url = URL.createObjectURL(blob)
      if (download) {
        const a = document.createElement('a')
        a.href = url
        a.download = attachment.filename
        document.body.appendChild(a)
        a.click()
        a.remove()
      } else {
        window.open(url, '_blank', 'noopener,noreferrer')
      }
      window.setTimeout(() => URL.revokeObjectURL(url), 60_000)
    } catch {
      // Ignore transient download failure
    } finally {
      setBusyAction(null)
    }
  }

  if (attachment.is_image) {
    return (
      <div className="group relative overflow-hidden rounded-xl">
        {imageUrl ? (
          <>
            <button
              type="button"
              onClick={() => onPreviewImage?.(imageUrl, attachment.filename)}
              className="block cursor-zoom-in overflow-hidden rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80"
              aria-label={`Xem ảnh ${attachment.filename}`}
            >
              <img
                src={imageUrl}
                alt={attachment.filename}
                className="max-h-64 max-w-[240px] rounded-xl object-cover sm:max-w-[300px]"
              />
            </button>
            <button
              type="button"
              onClick={() => void openOrDownload(true)}
              disabled={busyAction !== null}
              title="Tải ảnh xuống"
              aria-label={`Tải ảnh ${attachment.filename}`}
              className="absolute right-2 top-2 inline-flex h-8 w-8 items-center justify-center rounded-full bg-slate-950/65 text-white opacity-0 backdrop-blur-xs transition-opacity hover:bg-slate-950/85 group-hover:opacity-100 focus-visible:opacity-100"
            >
              {busyAction === 'download' ? (
                <LoaderCircle size={14} className="animate-spin" />
              ) : (
                <Download size={14} aria-hidden="true" />
              )}
            </button>
          </>
        ) : imageFailed ? (
          <button
            type="button"
            onClick={() => void openOrDownload(true)}
            className={`inline-flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium ${
              own ? 'bg-white/15 text-white' : 'bg-slate-100 text-slate-700'
            }`}
          >
            <Download size={14} />
            {attachment.filename}
          </button>
        ) : (
          <div
            className={`flex h-36 w-52 items-center justify-center rounded-xl ${
              own ? 'bg-white/15 text-white/80' : 'bg-slate-100 text-slate-400'
            }`}
          >
            <LoaderCircle size={20} className="animate-spin" />
          </div>
        )}
      </div>
    )
  }

  const isPdf = attachment.mime_type === 'application/pdf'
  return (
    <div
      className={`flex items-center gap-3 rounded-xl border px-3 py-2.5 ${
        own
          ? 'border-white/20 bg-white/12 text-white'
          : 'border-slate-200 bg-slate-50 text-slate-800'
      }`}
    >
      <span
        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
          own ? 'bg-white/20 text-white' : 'bg-white text-slate-600 ring-1 ring-slate-200'
        }`}
      >
        <DocumentIcon mimeType={attachment.mime_type} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-xs font-semibold">{attachment.filename}</p>
        <p className={`mt-0.5 text-[10px] ${own ? 'text-white/75' : 'text-slate-500'}`}>
          {formatFileSize(attachment.size)}
        </p>
      </div>
      <div className="flex shrink-0 items-center gap-1">
        {isPdf && (
          <button
            type="button"
            disabled={busyAction !== null}
            onClick={() => void openOrDownload(false)}
            title="Xem tệp PDF"
            aria-label={`Xem tệp ${attachment.filename}`}
            className={`inline-flex h-8 w-8 items-center justify-center rounded-lg transition-colors ${
              own ? 'hover:bg-white/20 text-white' : 'hover:bg-slate-200/70 text-slate-600'
            }`}
          >
            {busyAction === 'view' ? (
              <LoaderCircle size={14} className="animate-spin" />
            ) : (
              <ExternalLink size={14} aria-hidden="true" />
            )}
          </button>
        )}
        <button
          type="button"
          disabled={busyAction !== null}
          onClick={() => void openOrDownload(true)}
          title="Tải xuống"
          aria-label={`Tải xuống ${attachment.filename}`}
          className={`inline-flex h-8 w-8 items-center justify-center rounded-lg transition-colors ${
            own ? 'hover:bg-white/20 text-white' : 'hover:bg-slate-200/70 text-slate-600'
          }`}
        >
          {busyAction === 'download' ? (
            <LoaderCircle size={14} className="animate-spin" />
          ) : (
            <Download size={14} aria-hidden="true" />
          )}
        </button>
      </div>
    </div>
  )
}
