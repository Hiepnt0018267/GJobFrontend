import { Check, ChevronDown, MapPin, Search, X } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { VIETNAM_PROVINCES, foldVietnamese } from '../../constants/vietnamProvinces'

type PopoverRect = {
  top: number
  left: number
  width: number
}

export type VietnamLocationInputProps = {
  value: string
  onChange: (value: string) => void
  onSelectProvince?: (province: string) => void
  placeholder?: string
  variant?: 'bar' | 'hero'
}

export default function VietnamLocationInput({
  value,
  onChange,
  onSelectProvince,
  placeholder = 'Hà Nội, TP.HCM, Toàn quốc...',
  variant = 'bar',
}: VietnamLocationInputProps) {
  const [open, setOpen] = useState(false)
  const [filterText, setFilterText] = useState('')
  const [rect, setRect] = useState<PopoverRect | null>(null)
  const anchorRef = useRef<HTMLDivElement>(null)
  const popoverRef = useRef<HTMLDivElement>(null)

  const filteredProvinces = useMemo(() => {
    const query = foldVietnamese(filterText)
    if (!query) return VIETNAM_PROVINCES
    return VIETNAM_PROVINCES.filter((province) => foldVietnamese(province).includes(query))
  }, [filterText])

  const measureAnchor = (): PopoverRect | null => {
    const el = anchorRef.current
    if (!el) return null
    const box = el.getBoundingClientRect()
    const viewportWidth = window.innerWidth
    const width = Math.min(Math.max(box.width, 260), viewportWidth - 24)
    const left = Math.min(Math.max(12, box.left), Math.max(12, viewportWidth - width - 12))
    return {
      top: box.bottom + 8,
      left,
      width,
    }
  }

  useEffect(() => {
    if (!open) return

    const syncPosition = () => {
      const next = measureAnchor()
      if (next) setRect(next)
    }

    const handlePointerDown = (event: MouseEvent) => {
      const target = event.target as Node
      if (anchorRef.current?.contains(target) || popoverRef.current?.contains(target)) {
        return
      }
      setOpen(false)
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false)
      }
    }

    window.addEventListener('scroll', syncPosition, true)
    window.addEventListener('resize', syncPosition)
    document.addEventListener('mousedown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)

    return () => {
      window.removeEventListener('scroll', syncPosition, true)
      window.removeEventListener('resize', syncPosition)
      document.removeEventListener('mousedown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [open])

  const handleToggle = () => {
    if (open) {
      setOpen(false)
      return
    }
    setFilterText('')
    setRect(measureAnchor())
    setOpen(true)
  }

  const handleSelect = (province: string) => {
    onChange(province)
    setOpen(false)
    onSelectProvince?.(province)
  }

  const isHero = variant === 'hero'

  const popover =
    open && rect && typeof document !== 'undefined'
      ? createPortal(
          <div
            ref={popoverRef}
            role="listbox"
            aria-label="Danh sách tỉnh thành phố Việt Nam"
            style={{
              position: 'fixed',
              top: `${rect.top}px`,
              left: `${rect.left}px`,
              width: `${rect.width}px`,
            }}
            className="motion-dropdown-left z-50 overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xl shadow-slate-900/12 ring-1 ring-slate-900/5"
          >
            <div className="border-b border-slate-100 p-2.5">
              <div className="relative">
                <Search
                  size={14}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={filterText}
                  onChange={(event) => setFilterText(event.target.value)}
                  placeholder="Tìm tỉnh / thành phố..."
                  autoFocus
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-8.5 pr-3 text-xs font-medium text-slate-900 outline-none transition-colors focus:border-[#49BBBD] focus:bg-white focus:ring-2 focus:ring-[#49BBBD]/15"
                />
              </div>
            </div>
            <div className="max-h-60 overflow-y-auto p-1.5">
              {filteredProvinces.length === 0 ? (
                <p className="px-3 py-4 text-center text-xs text-slate-400">
                  Không tìm thấy tỉnh/thành phù hợp
                </p>
              ) : (
                filteredProvinces.map((province) => {
                  const selected =
                    value.trim() !== '' && foldVietnamese(value) === foldVietnamese(province)
                  return (
                    <button
                      key={province}
                      type="button"
                      role="option"
                      aria-selected={selected}
                      onClick={() => handleSelect(province)}
                      className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs transition-colors ${
                        selected
                          ? 'bg-[#49BBBD] font-bold text-white shadow-2xs'
                          : 'font-medium text-slate-700 hover:bg-teal-50 hover:text-[#15999B]'
                      }`}
                    >
                      <span>{province}</span>
                      {selected && <Check size={14} aria-hidden="true" />}
                    </button>
                  )
                })
              )}
            </div>
          </div>,
          document.body,
        )
      : null

  if (isHero) {
    return (
      <div ref={anchorRef} className="flex flex-1 w-full items-center gap-2 px-4 py-2 sm:py-0">
        <MapPin size={20} className="shrink-0 text-[#49BBBD]" aria-hidden="true" />
        <span className="sr-only">Địa điểm làm việc</span>
        <input
          type="text"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          className="min-w-0 flex-1 bg-transparent text-sm font-medium text-slate-900 outline-none placeholder:text-slate-400 sm:text-base"
        />
        {value && (
          <button
            type="button"
            onClick={() => onChange('')}
            aria-label="Xóa địa điểm"
            className="shrink-0 rounded-full p-1 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600"
          >
            <X size={16} aria-hidden="true" />
          </button>
        )}
        <button
          type="button"
          onClick={handleToggle}
          aria-label="Chọn tỉnh/thành phố Việt Nam"
          aria-expanded={open}
          aria-haspopup="listbox"
          title="Chọn từ danh sách tỉnh/thành phố"
          className={`btn-press inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#49BBBD] ${
            open
              ? 'border-[#49BBBD] bg-[#49BBBD] text-white'
              : 'border-slate-200/90 bg-slate-50 text-slate-600 hover:border-teal-300 hover:bg-teal-50 hover:text-[#15999B]'
          }`}
        >
          <ChevronDown
            size={15}
            aria-hidden="true"
            className={`transition-transform duration-150 ${open ? 'rotate-180' : ''}`}
          />
        </button>
        {popover}
      </div>
    )
  }

  return (
    <div ref={anchorRef} className="flex min-w-0 items-stretch gap-1.5">
      <div className="flex min-w-0 flex-1 items-center gap-2.5 rounded-xl border border-slate-200/80 bg-slate-50/80 px-3.5 py-2.5 transition-all duration-150 focus-within:border-teal-500 focus-within:bg-white focus-within:ring-4 focus-within:ring-teal-500/10">
        <MapPin size={17} className="shrink-0 text-slate-400" aria-hidden="true" />
        <span className="sr-only">Địa điểm làm việc</span>
        <input
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className="min-w-0 flex-1 bg-transparent text-sm font-medium text-slate-900 outline-none placeholder:text-slate-400"
          placeholder={placeholder}
        />
        {value && (
          <button
            type="button"
            onClick={() => onChange('')}
            className="btn-press flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-slate-200 text-slate-500 hover:bg-slate-300 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500"
            aria-label="Xóa địa điểm"
          >
            <X size={12} aria-hidden="true" />
          </button>
        )}
      </div>

      <button
        type="button"
        onClick={handleToggle}
        aria-label="Chọn tỉnh/thành phố Việt Nam"
        aria-expanded={open}
        aria-haspopup="listbox"
        title="Chọn từ danh sách tỉnh/thành phố"
        className={`btn-press inline-flex shrink-0 items-center justify-center rounded-xl border px-3 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#49BBBD] ${
          open
            ? 'border-[#49BBBD] bg-[#49BBBD] text-white shadow-xs'
            : 'border-slate-200/80 bg-slate-50/80 text-slate-600 hover:border-teal-300 hover:bg-teal-50 hover:text-[#15999B]'
        }`}
      >
        <ChevronDown
          size={16}
          aria-hidden="true"
          className={`transition-transform duration-150 ${open ? 'rotate-180' : ''}`}
        />
      </button>
      {popover}
    </div>
  )
}
