import { useId } from 'react'

const BRIGHT_LAYERED_TEAL_STYLE = {
  background: [
    'radial-gradient(ellipse 68% 82% at 82% 16%, rgba(167, 243, 208, 0.24) 0%, rgba(103, 232, 249, 0.12) 38%, transparent 68%)',
    'radial-gradient(ellipse 62% 78% at 14% 92%, rgba(13, 94, 99, 0.36) 0%, transparent 65%)',
    'linear-gradient(128deg, #117176 0%, #1F9195 36%, #36AEB1 72%, #49BBBD 100%)',
  ].join(', '),
} as const

type Props = {
  variant?: 'jobs' | 'home' | 'wizard'
}

export default function DeepTealHeroBackdrop({ variant = 'jobs' }: Props) {
  const uid = useId().replace(/:/g, '')
  const arcFill = `gjob-bright-arc-fill-${uid}`
  const ribbonFill = `gjob-bright-ribbon-${uid}`
  const strokeSoft = `gjob-bright-stroke-${uid}`
  const leftWave = `gjob-bright-left-${uid}`

  return (
    <div
      className="pointer-events-none absolute inset-0 overflow-hidden select-none"
      style={BRIGHT_LAYERED_TEAL_STYLE}
      aria-hidden="true"
    >
      {/* Fine tech dot-matrix texture faded smoothly toward bottom-left */}
      <div
        className="absolute inset-0 opacity-45"
        style={{
          backgroundImage: 'radial-gradient(rgba(255, 255, 255, 0.34) 1px, transparent 1px)',
          backgroundSize: '22px 22px',
          maskImage: 'radial-gradient(ellipse 75% 85% at 86% 24%, rgba(0,0,0,0.85) 0%, rgba(0,0,0,0.22) 52%, transparent 80%)',
          WebkitMaskImage: 'radial-gradient(ellipse 75% 85% at 86% 24%, rgba(0,0,0,0.85) 0%, rgba(0,0,0,0.22) 52%, transparent 80%)',
        }}
      />

      {/* Soft luminous ambient blooms */}
      <div className="absolute -left-24 -top-24 h-72 w-72 rounded-full bg-teal-950/20 blur-3xl" />
      <div className="absolute -right-16 -top-20 h-80 w-80 rounded-full bg-white/18 blur-3xl" />
      {variant === 'home' && (
        <div className="absolute -bottom-16 left-1/3 h-64 w-96 rounded-full bg-cyan-200/20 blur-3xl" />
      )}
      {variant === 'wizard' && (
        <>
          <div className="absolute left-1/2 top-1/2 h-[34rem] w-[34rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/15 blur-3xl" />
          <div className="absolute -bottom-24 -left-16 h-80 w-80 rounded-full bg-teal-950/20 blur-3xl" />
        </>
      )}

      {/* Left delicate layered curves & gentle chevron accent */}
      <svg
        viewBox="0 0 340 360"
        fill="none"
        preserveAspectRatio="xMinYMid slice"
        className="absolute inset-y-0 left-0 h-full w-40 sm:w-60 lg:w-72"
      >
        <defs>
          <linearGradient id={leftWave} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.18" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
          </linearGradient>
        </defs>

        <path
          d="M-30 -20 C95 45, 130 140, 62 245 C22 308, -10 345, -45 385 L-90 385 L-90 -20 Z"
          fill={`url(#${leftWave})`}
        />
        <path
          d="M-18 15 C84 78, 108 166, 48 258 C18 304, -8 338, -32 372"
          stroke="#FFFFFF"
          strokeOpacity="0.2"
          strokeWidth="1.25"
        />
        <path
          d="M-40 65 C46 116, 62 184, 16 254"
          stroke="#FFFFFF"
          strokeOpacity="0.14"
          strokeWidth="1"
        />
      </svg>

      {/* Right sweeping luminous arcs & diagonal glass light ribbons */}
      <svg
        viewBox="0 0 520 360"
        fill="none"
        preserveAspectRatio="xMaxYMid slice"
        className="absolute inset-y-0 right-0 h-full w-64 sm:w-96 lg:w-[500px]"
      >
        <defs>
          <linearGradient id={arcFill} x1="100%" y1="0%" x2="10%" y2="100%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.22" />
            <stop offset="55%" stopColor="#CCFBF1" stopOpacity="0.09" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
          </linearGradient>
          <linearGradient id={ribbonFill} x1="100%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.18" />
            <stop offset="60%" stopColor="#FFFFFF" stopOpacity="0.06" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
          </linearGradient>
          <linearGradient id={strokeSoft} x1="100%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.34" />
            <stop offset="65%" stopColor="#FFFFFF" stopOpacity="0.12" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* Soft translucent orbital waves */}
        <circle cx="470" cy="40" r="240" fill={`url(#${arcFill})`} />
        <circle cx="470" cy="40" r="240" stroke={`url(#${strokeSoft})`} strokeWidth="1.25" />
        <circle cx="470" cy="40" r="172" stroke={`url(#${strokeSoft})`} strokeWidth="1.25" opacity="0.85" />
        <circle cx="470" cy="40" r="108" stroke="#FFFFFF" strokeOpacity="0.18" strokeWidth="1" />

        {/* Subtle diagonal glass light sweeps */}
        <path
          d="M365 -30 L445 -30 L268 390 L188 390 Z"
          fill={`url(#${ribbonFill})`}
        />
        <path
          d="M308 -20 L330 -20 L166 385 L144 385 Z"
          fill={`url(#${ribbonFill})`}
          opacity="0.75"
        />
        <line
          x1="366"
          y1="-20"
          x2="190"
          y2="385"
          stroke={`url(#${strokeSoft})`}
          strokeWidth="1.25"
        />

        {/* Delicate floating geometric highlight nodes */}
        <circle cx="310" cy="94" r="3" fill="#FFFFFF" fillOpacity="0.45" />
        <circle cx="394" cy="186" r="2.5" fill="#FFFFFF" fillOpacity="0.38" />
        <circle cx="258" cy="242" r="2" fill="#FFFFFF" fillOpacity="0.3" />
      </svg>

      {/* Subtle bright bottom glass rim */}
      <div className="absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-white/40 to-transparent" />
    </div>
  )
}
