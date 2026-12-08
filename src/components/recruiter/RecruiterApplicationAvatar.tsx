type Props = {
  name: string
  url?: string | null
  size?: 'sm' | 'lg'
}

/**
 * RecruiterApplicationAvatar — Luôn hiển thị chữ cái đầu cho ứng viên trong danh sách của NTD
 * nhằm bảo vệ nguyên tắc Blind Recruitment (Tuyển dụng ẩn danh / Chống thiên vị vô thức) cho Đồ án Tốt nghiệp.
 */
export default function RecruiterApplicationAvatar({ name, size = 'sm' }: Props) {
  const initial = name.trim().charAt(0).toUpperCase() || '?'
  const sizeClass = size === 'lg' ? 'h-11 w-11 text-base' : 'h-9 w-9 text-sm'
  return (
    <span
      aria-hidden="true"
      className={`flex ${sizeClass} shrink-0 items-center justify-center rounded-full bg-slate-100 font-semibold text-[#1C1C1C] ring-1 ring-black/[0.08] select-none`}
    >
      {initial}
    </span>
  )
}
