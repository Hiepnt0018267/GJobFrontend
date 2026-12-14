export const KNOWN_NOTIFICATION_TYPES = [
  'SYSTEM',
  'APPLICATION_SUBMITTED',
  'APPLICATION_STATUS_CHANGED',
  'APPLICATION_WITHDRAWN',
  'JOB_APPROVED',
  'JOB_REJECTED',
  'COMPANY_NEW_JOB',
  'FEEDBACK_RECEIVED',
  'CONNECT_INVITE_RECEIVED',
  'CONNECT_INVITE_ACCEPTED',
  'CONNECT_MESSAGE_RECEIVED',
] as const

export type KnownNotificationType = (typeof KNOWN_NOTIFICATION_TYPES)[number]
export type NotificationTargetType = 'USER' | 'APPLICATION' | 'JOB' | 'CV' | 'FEEDBACK' | 'CONVERSATION'

export interface NotificationItem {
  id: string
  type: string
  title: string
  message: string
  read_at: string | null
  is_read: boolean
  target_type: string | null
  target_id: string | null
  created_at: string
}

export interface NotificationListResponse {
  items: NotificationItem[]
  total: number
  page: number
  page_size: number
  total_pages: number
}

export interface NotificationUnreadCountResponse {
  unread_count: number
}

export interface NotificationMarkAllReadResponse {
  updated_count: number
}

export interface NotificationListParams {
  page?: number
  page_size?: number
  unread_only?: boolean
  read_status?: 'all' | 'unread' | 'read'
  types?: string[]
  created_from?: string
  created_to?: string
}
