import { Calendar, ChevronDown, X } from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'
import {
  formatNotificationTimeFilterLabel,
  type NotificationTimePreset,
} from '../../utils/notification'

type Props = {
  timePreset: NotificationTimePreset | null
  dateFrom: string
  dateTo: string
  tone?: 'teal' | 'neutral'
  onApply: (next: { timePreset: NotificationTimePreset | null; dateFrom: string; dateTo: string }) => void
}

const PRESET_OPTIONS: Array<{ value: Exclude<NotificationTimePreset, 'custom'>; label: string }> = [
  { value: '7d', label: '7 ngày trước' },
  { value: '30d', label: '30 ngày trước' },
  { value: '60d', label: '60 ngày trước' },
]

export default function NotificationTimeFilterPopover({
  timePreset,
  dateFrom,
  dateTo,
  tone = 'teal',
  onApply,
}: Props) {
  const [open, setOpen] = useState(false)
  const [draftPreset, setDraftPreset] = useState<NotificationTimePreset | null>(timePreset)
  const [draftFrom, setDraftFrom] = useState(dateFrom)
  const [draftTo, setDraftTo] = useState(dateTo)
  const rootRef = useRef<HTMLDivElement>(null)
  const popoverId = useId()
  const fromInputId = useId()
  const toInputId = useId()

  const isActive = Boolean(timePreset)
  const isNeutral = tone === 'neutral'
  const invalidCustomRange = draftPreset === 'custom' && Boolean(draftFrom && draftTo && draftFrom > draftTo)
  const canApply =
    draftPreset !== null
    && !invalidCustomRange
    && (draftPreset !== 'custom' || Boolean(draftFrom || draftTo))

  useEffect(() => {
    if (!open) return
    const onPointerDown = (event: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        setOpen(false)
      }
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('mousedown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  const toggleOpen = () => {
    if (!open) {
      setDraftPreset(timePreset)
      setDraftFrom(dateFrom)
      setDraftTo(dateTo)
    }
    setOpen((prev) => !prev)
  }

  const handleClear = () => {
    setDraftPreset(null)
    setDraftFrom('')
    setDraftTo('')
    onApply({ timePreset: null, dateFrom: '', dateTo: '' })
    setOpen(false)
  }

  const handleApply = () => {
    if (!canApply) return
    if (draftPreset === 'custom') {
      onApply({ timePreset: 'custom', dateFrom: draftFrom, dateTo: draftTo })
    } else {
      onApply({ timePreset: draftPreset, dateFrom: '', dateTo: '' })
    }
    setOpen(false)
  }

  const focusRing = isNeutral ? 'focus-visible:ring-slate-950' : 'focus-visible:ring-[#49BBBD]'
  const activeTriggerClass = isNeutral
    ? 'border-slate-900 bg-slate-900/5 text-slate-950'
    : 'border-[#49BBBD] bg-teal-50/80 text-[#117D7F]'
  const activePillClass = isNeutral
    ? 'border-slate-900 bg-slate-900/6 text-slate-950 font-semibold'
    : 'border-[#49BBBD] bg-teal-50/70 text-[#15999B] font-semibold'
  const primaryButtonClass = isNeutral
    ? 'bg-slate-950 text-white hover:bg-black'
    : 'bg-[#49BBBD] text-white hover:bg-[#35A7A9]'
  const inputFocusClass = isNeutral
    ? 'focus:border-slate-900 focus:ring-slate-900/15'
    : 'focus:border-[#49BBBD] focus:ring-[#49BBBD]/15'

  const label = formatNotificationTimeFilterLabel({ timePreset, dateFrom, dateTo })

  return (
    <div ref={rootRef} className="relative inline-flex items-center">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={popoverId}
        onClick={toggleOpen}
        className={`inline-flex min-h-10 items-center gap-2 rounded-xl border px-3.5 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 cursor-pointer ${focusRing} ${
          isActive
            ? activeTriggerClass
            : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:text-slate-950'
        }`}
      >
        <Calendar size={15} aria-hidden="true" />
        <span>{label}</span>
        <ChevronDown
          size={15}
          className={`transition-transform duration-150 ${open ? 'rotate-180' : ''}`}
          aria-hidden="true"
        />
      </button>

      {isActive && (
        <button
          type="button"
          onClick={handleClear}
          aria-label="Xóa lọc thời gian"
          className={`ml-1.5 inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 cursor-pointer ${focusRing}`}
        >
          <X size={15} aria-hidden="true" />
        </button>
      )}

      {open && (
        <div
          id={popoverId}
          role="dialog"
          aria-label="Lọc thời gian thông báo"
          className="motion-dropdown absolute left-0 top-full z-30 mt-2 w-[min(24rem,calc(100vw-2rem))] rounded-2xl border border-slate-200/90 bg-white p-5 shadow-premium ring-1 ring-slate-900/5 sm:left-auto sm:right-0"
        >
          <h3 className="text-sm font-bold text-slate-950">Lọc thời gian</h3>

          <div className="mt-3 flex flex-wrap gap-2">
            {PRESET_OPTIONS.map((option) => {
              const selected = draftPreset === option.value
              return (
                <button
                  key={option.value}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setDraftPreset(option.value)}
                  className={`rounded-full border px-3.5 py-1.5 text-xs transition-colors cursor-pointer ${
                    selected
                      ? activePillClass
                      : 'border-slate-200 bg-white font-medium text-slate-600 hover:border-slate-300 hover:text-slate-900'
                  }`}
                >
                  {option.label}
                </button>
              )
            })}
            <button
              type="button"
              aria-pressed={draftPreset === 'custom'}
              onClick={() => setDraftPreset('custom')}
              className={`rounded-full border px-3.5 py-1.5 text-xs transition-colors cursor-pointer ${
                draftPreset === 'custom'
                  ? activePillClass
                  : 'border-slate-200 bg-white font-medium text-slate-600 hover:border-slate-300 hover:text-slate-900'
              }`}
            >
              Thời gian tùy chỉnh
            </button>
          </div>

          {draftPreset === 'custom' && (
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor={fromInputId} className="block text-xs font-semibold text-slate-700">
                  Từ ngày
                </label>
                <input
                  id={fromInputId}
                  type="date"
                  value={draftFrom}
                  max={draftTo || undefined}
                  onChange={(event) => setDraftFrom(event.target.value)}
                  className={`mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-800 outline-none focus:ring-2 ${inputFocusClass}`}
                />
              </div>
              <div>
                <label htmlFor={toInputId} className="block text-xs font-semibold text-slate-700">
                  Đến ngày
                </label>
                <input
                  id={toInputId}
                  type="date"
                  value={draftTo}
                  min={draftFrom || undefined}
                  onChange={(event) => setDraftTo(event.target.value)}
                  className={`mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-800 outline-none focus:ring-2 ${inputFocusClass}`}
                />
              </div>
            </div>
          )}

          {invalidCustomRange && (
            <p role="alert" className="mt-2.5 text-xs font-medium text-rose-600">
              Từ ngày không được lớn hơn Đến ngày.
            </p>
          )}

          <div className="mt-5 flex items-center justify-end gap-2 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={handleClear}
              className="rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 transition-colors hover:bg-slate-50 cursor-pointer"
            >
              Xóa lọc
            </button>
            <button
              type="button"
              disabled={!canApply}
              onClick={handleApply}
              className={`btn-press rounded-full px-5 py-2 text-xs font-bold transition-colors disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400 cursor-pointer ${primaryButtonClass}`}
            >
              Lọc
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
