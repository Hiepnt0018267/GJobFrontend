import { useEffect } from 'react'
import { Sparkles } from 'lucide-react'
import lucyConfidentUrl from '../../assets/brand/lucy-confident.webp'
import lucySparkleUrl from '../../assets/brand/lucy-sparkle.webp'

export type LucyMascotVariant = 'confident' | 'sparkle'
export type LucyMascotSize = 'xxs' | 'xs' | 'sm' | 'md' | 'lg' | 'xl'

const VARIANT_SRC: Record<LucyMascotVariant, string> = {
  confident: lucyConfidentUrl,
  sparkle: lucySparkleUrl,
}

const preloadedUrls = new Set<string>()

const SIZE_CLASSES: Record<LucyMascotSize, string> = {
  xxs: 'h-5 w-5',
  xs: 'h-7 w-7',
  sm: 'h-10 w-10',
  md: 'h-14 w-14',
  lg: 'h-20 w-20 sm:h-24 sm:w-24',
  xl: 'h-28 w-28 sm:h-32 sm:w-32',
}

export type LucyMascotProps = {
  variant?: LucyMascotVariant
  size?: LucyMascotSize
  decorative?: boolean
  alt?: string
  className?: string
}

export function LucyMascot({
  variant = 'confident',
  size = 'md',
  decorative = true,
  alt,
  className = '',
}: LucyMascotProps) {
  const resolvedAlt = decorative ? '' : (alt ?? 'Linh vật Lucy AI của GJob')

  useEffect(() => {
    if (typeof window === 'undefined') return
    const siblingUrl = VARIANT_SRC[variant === 'confident' ? 'sparkle' : 'confident']
    if (preloadedUrls.has(siblingUrl)) return
    preloadedUrls.add(siblingUrl)
    const img = new window.Image()
    img.src = siblingUrl
  }, [variant])

  return (
    <img
      src={VARIANT_SRC[variant]}
      alt={resolvedAlt}
      aria-hidden={decorative ? true : undefined}
      draggable={false}
      loading="eager"
      decoding="sync"
      className={`pointer-events-none shrink-0 select-none object-contain drop-shadow-[0_6px_14px_rgba(21,153,155,0.16)] ${SIZE_CLASSES[size]} ${className}`.trim()}
    />
  )
}

export type LucyBrandBadgeProps = {
  size?: 'xs' | 'sm' | 'md'
  tone?: 'soft' | 'solid'
  className?: string
}

const BADGE_SIZE_CLASSES: Record<NonNullable<LucyBrandBadgeProps['size']>, string> = {
  xs: 'gap-1 px-2 py-0.5 text-[10px] leading-none',
  sm: 'gap-1 px-2.5 py-0.5 text-[11px]',
  md: 'gap-1.5 px-3 py-1 text-xs',
}

const BADGE_ICON_SIZE: Record<NonNullable<LucyBrandBadgeProps['size']>, number> = {
  xs: 10,
  sm: 11,
  md: 12,
}

export function LucyBrandBadge({
  size = 'sm',
  tone = 'soft',
  className = '',
}: LucyBrandBadgeProps) {
  const toneClasses =
    tone === 'solid'
      ? 'bg-[#15999B] text-white shadow-xs'
      : 'bg-teal-50 text-[#15999B] ring-1 ring-teal-200/80'

  return (
    <span
      className={`inline-flex shrink-0 items-center rounded-full font-bold tracking-tight ${BADGE_SIZE_CLASSES[size]} ${toneClasses} ${className}`.trim()}
    >
      <Sparkles size={BADGE_ICON_SIZE[size]} aria-hidden="true" />
      <span>Lucy AI</span>
    </span>
  )
}

export default LucyMascot
