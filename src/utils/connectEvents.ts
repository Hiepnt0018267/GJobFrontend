import type { ConnectConversationItem, ConnectJobContext } from '../types/connect'

export const CONNECT_UPDATED_EVENT = 'gjob:connect-updated'
export const CONNECT_NOTIFY_STORAGE_KEY = 'gjob.connect.notify-enabled'
export const CONNECT_SOUND_STORAGE_KEY = 'gjob.connect.sound-enabled'

export function isConnectNotifyEnabled(): boolean {
  if (typeof window === 'undefined') return true
  try {
    const raw = window.localStorage.getItem(CONNECT_NOTIFY_STORAGE_KEY)
    return raw === null ? true : raw === '1'
  } catch {
    return true
  }
}

export function isConnectSoundEnabled(): boolean {
  if (typeof window === 'undefined') return true
  try {
    const raw = window.localStorage.getItem(CONNECT_SOUND_STORAGE_KEY)
    return raw === null ? true : raw === '1'
  } catch {
    return true
  }
}

export function isConnectPath(path: string | null | undefined): boolean {
  if (!path) return false
  return path.startsWith('/candidate/connect') || path.startsWith('/recruiter/connect')
}

export function openConnectInNewTab(
  path: string,
  fallbackNavigate?: (to: string) => void,
): void {
  if (typeof window === 'undefined') {
    fallbackNavigate?.(path)
    return
  }
  const opened = window.open(path, '_blank', 'noopener,noreferrer')
  if (!opened && fallbackNavigate) {
    fallbackNavigate(path)
  }
}

export async function openConnectTabAsync<T>(
  action: () => Promise<{ path: string; result: T }>,
): Promise<T> {
  const pendingTab = typeof window !== 'undefined' ? window.open('about:blank', '_blank') : null
  if (pendingTab) {
    try {
      pendingTab.opener = null
    } catch {
      // Ignore cross-origin opener restrictions
    }
  }

  try {
    const { path, result } = await action()
    if (pendingTab && !pendingTab.closed) {
      pendingTab.location.replace(path)
    } else if (typeof window !== 'undefined') {
      window.open(path, '_blank', 'noopener,noreferrer')
    }
    return result
  } catch (err) {
    if (pendingTab && !pendingTab.closed) {
      pendingTab.close()
    }
    throw err
  }
}

export function notifyConnectUpdated(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(CONNECT_UPDATED_EVENT))
  }
}

export function getConnectActionableCount(
  unreadCount: number,
  pendingCount: number,
  role?: 'CANDIDATE' | 'RECRUITER' | 'ADMIN',
): number {
  const safeUnread = Math.max(0, unreadCount)
  if (role === 'RECRUITER') return safeUnread
  return safeUnread > 0 ? safeUnread : Math.max(0, pendingCount)
}

export function formatConnectBadgeCount(
  unreadCount: number,
  pendingCount: number,
  role?: 'CANDIDATE' | 'RECRUITER' | 'ADMIN',
): string | null {
  const total = getConnectActionableCount(unreadCount, pendingCount, role)
  if (total <= 0) return null
  return total >= 100 ? '99+' : String(total)
}

export function formatConnectRelativeTime(value: string | null | undefined): string {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  const diffSec = Math.floor((Date.now() - date.getTime()) / 1000)
  if (diffSec < 60) return 'Vừa xong'
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)} phút`
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)} giờ`
  if (diffSec < 604800) return `${Math.floor(diffSec / 86400)} ngày`
  return new Intl.DateTimeFormat('vi-VN', { day: '2-digit', month: '2-digit' }).format(date)
}

export function formatConnectMessageTime(value: string): string {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return new Intl.DateTimeFormat('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    day: '2-digit',
    month: '2-digit',
  }).format(date)
}

export function formatConnectJobSalary(job: ConnectJobContext): string {
  const formatter = new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: job.salary_currency || 'VND',
    maximumFractionDigits: 0,
  })
  if (job.salary_type === 'FIXED' && job.salary_fixed !== null) {
    return formatter.format(job.salary_fixed)
  }
  if (job.salary_type === 'NEGOTIABLE' || (job.salary_min === null && job.salary_max === null)) {
    return 'Thỏa thuận'
  }
  if (job.salary_min === null) return `Tối đa ${formatter.format(job.salary_max ?? 0)}`
  if (job.salary_max === null) return `Từ ${formatter.format(job.salary_min)}`
  return `${formatter.format(job.salary_min)} – ${formatter.format(job.salary_max)}`
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return 'GJ'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
}

export function conversationStatusLabel(
  conv: Pick<ConnectConversationItem, 'status'>,
  role: 'CANDIDATE' | 'RECRUITER',
): { label: string; tone: 'pending' | 'accepted' | 'declined' } {
  if (conv.status === 'PENDING') {
    return {
      label: role === 'CANDIDATE' ? 'Lời mời mới' : 'Chờ phản hồi',
      tone: 'pending',
    }
  }
  if (conv.status === 'DECLINED') {
    return { label: 'Đã từ chối', tone: 'declined' }
  }
  return { label: 'Đã kết nối', tone: 'accepted' }
}

export const RECRUITER_OUTREACH_TEMPLATES = [
  {
    label: 'Mời trao đổi cơ hội',
    content:
      'Chào bạn, mình đã xem qua CV công khai của bạn trên GJob và thấy kinh nghiệm của bạn rất phù hợp với vị trí bên mình đang tuyển. Nếu bạn quan tâm, hãy đồng ý kết nối để mình gửi thêm thông tin chi tiết nhé!',
  },
  {
    label: 'Mời phỏng vấn nhanh',
    content:
      'Chào bạn, đội ngũ tuyển dụng bên mình rất ấn tượng với kỹ năng và dự án trong CV của bạn. Bên mình mong muốn mời bạn trao đổi nhanh 15 phút về cơ hội hợp tác sắp tới.',
  },
] as const

export const RECRUITER_CHAT_QUICK_REPLIES = [
  {
    label: 'Mời trao đổi 15 phút',
    text: 'Cảm ơn bạn đã kết nối! Bạn có thuận tiện trao đổi nhanh khoảng 15 phút trong tuần này không? Mình có thể gửi lịch họp linh hoạt theo khung giờ bạn rảnh.',
  },
  {
    label: 'Đề xuất lịch phỏng vấn',
    text: 'Bên mình muốn mời bạn tham gia buổi phỏng vấn chuyên môn (online/onsite). Bạn vui lòng chia sẻ 2–3 khung giờ phù hợp nhất trong 3 ngày tới nhé.',
  },
  {
    label: 'Gửi mô tả & phúc lợi',
    text: 'Mình gửi thêm một số điểm nổi bật của vị trí: môi trường kỹ thuật rõ ràng, lộ trình phát triển cụ thể và mức thu nhập cạnh tranh theo năng lực. Bạn có câu hỏi nào muốn trao đổi trước không?',
  },
] as const
