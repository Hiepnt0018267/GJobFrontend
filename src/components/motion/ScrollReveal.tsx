import { useEffect, useRef, useState, type ReactNode } from 'react'

type Props = {
  children: ReactNode
  className?: string
  delayMs?: number
  direction?: 'up' | 'down' | 'left' | 'right' | 'none'
}

export default function ScrollReveal({
  children,
  className = '',
  delayMs = 0,
  direction = 'up',
}: Props) {
  const [isVisible, setIsVisible] = useState(() => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [settled, setSettled] = useState(isVisible)
  const domRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = domRef.current
    if (!el) return

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setIsVisible(true)
            observer.unobserve(entry.target)
          }
        })
      },
      {
        threshold: 0.1,
        rootMargin: '0px 0px -32px 0px',
      }
    )

    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    if (!isVisible || settled) return
    const timer = window.setTimeout(() => setSettled(true), 460 + delayMs)
    return () => window.clearTimeout(timer)
  }, [delayMs, isVisible, settled])

  const getTransform = () => {
    if (settled) return undefined
    if (isVisible) return 'translate3d(0, 0, 0)'
    switch (direction) {
      case 'up':
        return 'translate3d(0, 14px, 0)'
      case 'down':
        return 'translate3d(0, -14px, 0)'
      case 'left':
        return 'translate3d(14px, 0, 0)'
      case 'right':
        return 'translate3d(-14px, 0, 0)'
      default:
        return 'none'
    }
  }

  return (
    <div
      ref={domRef}
      className={settled ? className : `transition-[opacity,transform] duration-[420ms] ease-[cubic-bezier(0.16,1,0.3,1)] ${className}`}
      style={
        settled
          ? undefined
          : {
              opacity: isVisible ? 1 : 0,
              transform: getTransform(),
              transitionDelay: `${Math.min(delayMs, 240)}ms`,
            }
      }
    >
      {children}
    </div>
  )
}
