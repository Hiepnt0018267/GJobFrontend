import { FileText, RefreshCw } from 'lucide-react'
import { LucyBrandBadge, LucyMascot } from './LucyMascot'

type Props = {
  title?: string
  description?: string
  ariaLabel?: string
  cvTitle?: string
  onCancel?: () => void
  cancelLabel?: string
}

export default function LucyAnalyzingCard({
  title = 'Đang đối chiếu hồ sơ với việc làm đang tuyển',
  description = 'Hệ thống đang tổng hợp thứ hạng và lý do liên quan cho CV bạn đã chọn.',
  ariaLabel = 'Đang tải gợi ý việc làm',
  cvTitle,
  onCancel,
  cancelLabel = 'Chọn CV khác',
}: Props) {
  return (
    <section
      className="motion-page-candidate mx-auto flex w-full max-w-xl flex-col items-center justify-center px-4 py-8 text-center"
      aria-busy="true"
      aria-label={ariaLabel}
    >
      <div role="status" aria-live="polite" className="flex w-full flex-col items-center">
        <div className="relative flex flex-col items-center">
          <div
            className="pointer-events-none absolute -inset-6 rounded-full bg-[#49BBBD]/12 blur-2xl"
            aria-hidden="true"
          />
          <div className="relative flex h-32 w-32 items-end justify-center rounded-full bg-gradient-to-b from-white via-teal-50/90 to-teal-100/75 shadow-sm ring-1 ring-[#49BBBD]/25">
            <LucyMascot variant="sparkle" size="xl" className="-mb-1" />
            <span className="absolute -bottom-1 -right-1 flex h-8 w-8 items-center justify-center rounded-full bg-white shadow-sm ring-1 ring-teal-200">
              <RefreshCw
                size={15}
                className="animate-spin text-[#49BBBD] motion-reduce:animate-none"
                aria-hidden="true"
              />
            </span>
          </div>
          <LucyBrandBadge size="sm" tone="solid" className="relative z-10 -mt-3 ring-2 ring-slate-50" />
        </div>

        {cvTitle && (
          <div className="mt-5 inline-flex max-w-full items-center gap-1.5 rounded-full bg-white px-3.5 py-1.5 text-xs font-semibold text-[#117D7F] shadow-2xs ring-1 ring-teal-200/80">
            <FileText size={13} className="shrink-0 text-[#15999B]" aria-hidden="true" />
            <span className="truncate">{cvTitle}</span>
          </div>
        )}

        <h2 className="mt-4 text-xl font-extrabold tracking-tight text-slate-950 sm:text-2xl">{title}</h2>
        <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-600">{description}</p>

        <div className="mx-auto mt-6 h-1.5 w-60 overflow-hidden rounded-full bg-teal-100/80">
          <div className="skeleton-shimmer h-full w-full rounded-full bg-gradient-to-r from-[#49BBBD]/35 via-[#49BBBD] to-[#49BBBD]/35" />
        </div>

        {onCancel && (
          <div className="mt-6">
            <button
              type="button"
              onClick={onCancel}
              className="text-xs font-semibold text-slate-500 transition-colors hover:text-slate-800 hover:underline cursor-pointer"
            >
              {cancelLabel}
            </button>
          </div>
        )}
      </div>
    </section>
  )
}
