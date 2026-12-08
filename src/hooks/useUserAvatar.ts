import { useEffect, useState } from 'react'
import { userService } from '../services/userService'

/**
 * useUserAvatar — safely loads the authenticated user's avatar image via Bearer token
 * and converts it into a local Object URL (blob:...).
 * Automatically revokes the Object URL when the component unmounts or when avatarUrl changes,
 * preventing memory leaks.
 */
export function useUserAvatar(avatarUrl: string | null | undefined): string | null {
  const [blobUrl, setBlobUrl] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    let createdUrl: string | null = null

    const trimmed = avatarUrl?.trim()
    if (!trimmed) {
      Promise.resolve().then(() => {
        if (active) setBlobUrl(null)
      })
      return
    }

    // If it's already an object URL or an external full URL, use it directly
    if (trimmed.startsWith('blob:') || trimmed.startsWith('data:')) {
      Promise.resolve().then(() => {
        if (active) setBlobUrl(trimmed)
      })
      return
    }

    userService
      .fetchAvatarBlobUrl(trimmed)
      .then((url) => {
        if (!active) {
          URL.revokeObjectURL(url)
          return
        }
        createdUrl = url
        setBlobUrl(url)
      })
      .catch(() => {
        if (active) {
          setBlobUrl(null)
        }
      })

    return () => {
      active = false
      if (createdUrl) {
        URL.revokeObjectURL(createdUrl)
      }
    }
  }, [avatarUrl])

  return blobUrl
}
