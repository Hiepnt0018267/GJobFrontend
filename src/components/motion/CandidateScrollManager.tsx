import { useEffect } from 'react'
import { useLocation, useNavigationType } from 'react-router-dom'

const scrollPositions = new Map<string, number>()

export default function CandidateScrollManager() {
  const location = useLocation()
  const navigationType = useNavigationType()

  useEffect(() => {
    const currentLocationKey = location.key
    const preserveScroll = Boolean((location.state as { preserveScroll?: boolean } | null)?.preserveScroll)

    const frame = window.requestAnimationFrame(() => {
      if (preserveScroll) return
      if (location.hash) {
        document.getElementById(decodeURIComponent(location.hash.slice(1)))?.scrollIntoView({ block: 'start' })
        return
      }
      const top = navigationType === 'POP' ? (scrollPositions.get(location.key) ?? 0) : 0
      window.scrollTo({ top, left: 0, behavior: 'auto' })
    })

    return () => {
      window.cancelAnimationFrame(frame)
      scrollPositions.set(currentLocationKey, window.scrollY)
    }
  }, [location.hash, location.key, location.state, navigationType])

  return null
}
