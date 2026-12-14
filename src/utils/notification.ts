import type { UserRole } from '../types/auth'
import type { KnownNotificationType, NotificationItem } from '../types/notification'

export type NotificationVisualCategory = 'neutral' | 'application' | 'status' | 'withdrawn' | 'approved' | 'rejected' | 'feedback' | 'connect'

const TYPE_CATEGORY: Record<KnownNotificationType, NotificationVisualCategory> = {
  SYSTEM: 'neutral',
  APPLICATION_SUBMITTED: 'application',
  APPLICATION_STATUS_CHANGED: 'status',
  APPLICATION_WITHDRAWN: 'withdrawn',
  JOB_APPROVED: 'approved',
  JOB_REJECTED: 'rejected',
  COMPANY_NEW_JOB: 'approved',
  FEEDBACK_RECEIVED: 'feedback',
  CONNECT_INVITE_RECEIVED: 'connect',
  CONNECT_INVITE_ACCEPTED: 'connect',
  CONNECT_MESSAGE_RECEIVED: 'connect',
}

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

export function notificationVisualCategory(type: string): NotificationVisualCategory {
  return Object.prototype.hasOwnProperty.call(TYPE_CATEGORY, type)
    ? TYPE_CATEGORY[type as KnownNotificationType]
    : 'neutral'
}

export function notificationBadgeText(unreadCount: number | null): string | null {
  if (unreadCount === null || unreadCount <= 0) return null
  return unreadCount >= 100 ? '99+' : String(unreadCount)
}

export function notificationBellLabel(unreadCount: number | null): string {
  if (unreadCount === null || unreadCount <= 0) return 'Mở thông báo'
  return `Mở thông báo, ${unreadCount.toLocaleString('vi-VN')} thông báo chưa đọc`
}

export function notificationCenterPath(role: UserRole): string {
  if (role === 'CANDIDATE') return '/candidate/notifications'
  if (role === 'RECRUITER') return '/recruiter/notifications'
  return '/admin/notifications'
}

export function getNotificationTargetPath({
  role,
  notificationType,
  targetType,
  targetId,
}: {
  role: UserRole
  notificationType?: string
  targetType: string | null
  targetId: string | null
}): string | null {
  const registrationFallback = role === 'ADMIN' && (
    notificationType === 'CANDIDATE_REGISTERED'
    || notificationType === 'RECRUITER_REGISTERED'
  ) ? '/admin/users' : null

  const feedbackFallback = role === 'ADMIN' && (
    notificationType === 'FEEDBACK_RECEIVED'
    || notificationType === 'FEEDBACK_SUBMITTED'
  ) ? '/admin/feedbacks' : null

  if (targetType === 'FEEDBACK') {
    if (role === 'ADMIN') {
      return targetId && UUID_PATTERN.test(targetId)
        ? `/admin/feedbacks?id=${encodeURIComponent(targetId)}`
        : '/admin/feedbacks'
    }
    return null
  }

  if (!targetType || !targetId || !UUID_PATTERN.test(targetId)) return registrationFallback ?? feedbackFallback
  const id = encodeURIComponent(targetId)

  if (targetType === 'USER') {
    return role === 'ADMIN' ? `/admin/users/${id}` : null
  }

  if (targetType === 'APPLICATION') {
    if (role === 'CANDIDATE') return `/candidate/applications/${id}`
    if (role === 'RECRUITER') return `/recruiter/applications/${id}`
    return `/admin/applications/${id}`
  }

  if (targetType === 'JOB') {
    if (role === 'CANDIDATE') return `/jobs/${id}`
    if (role === 'RECRUITER') return `/recruiter/jobs/${id}`
    return `/admin/jobs/${id}`
  }

  if (targetType === 'CV') {
    if (role === 'CANDIDATE') return `/candidate/cvs/${id}`
    if (role === 'ADMIN') return `/admin/cvs/${id}`
  }

  if (targetType === 'CONVERSATION') {
    if (role === 'CANDIDATE') return `/candidate/connect?conversation=${id}`
    if (role === 'RECRUITER') return `/recruiter/connect?conversation=${id}`
    return null
  }

  return registrationFallback ?? feedbackFallback
}

export function formatNotificationTimestamp(value: string): string {
  const timestamp = new Date(value)
  if (Number.isNaN(timestamp.getTime())) return 'Thời gian không xác định'

  const deltaSeconds = Math.round((timestamp.getTime() - Date.now()) / 1000)
  const absoluteSeconds = Math.abs(deltaSeconds)
  const relative = new Intl.RelativeTimeFormat('vi-VN', { numeric: 'auto' })
  if (absoluteSeconds < 60) return 'Vừa xong'
  if (absoluteSeconds < 3_600) return relative.format(Math.round(deltaSeconds / 60), 'minute')
  if (absoluteSeconds < 86_400) return relative.format(Math.round(deltaSeconds / 3_600), 'hour')
  if (absoluteSeconds < 604_800) return relative.format(Math.round(deltaSeconds / 86_400), 'day')
  return new Intl.DateTimeFormat('vi-VN', { dateStyle: 'medium', timeStyle: 'short' }).format(timestamp)
}

export type NotificationClientState = {
  identityId: string | null
  generation: number
  unreadCount: number | null
  previewItems: NotificationItem[]
  countLoading: boolean
  previewLoading: boolean
  countError: boolean
  previewError: boolean
  pendingIds: string[]
  markAllPending: boolean
}

export type NotificationStateAction =
  | { type: 'identity/reset'; identityId: string | null; generation: number }
  | { type: 'count/start'; identityId: string; generation: number }
  | { type: 'count/success'; identityId: string; generation: number; unreadCount: number }
  | { type: 'count/failure'; identityId: string; generation: number }
  | { type: 'preview/start'; identityId: string; generation: number }
  | { type: 'preview/success'; identityId: string; generation: number; items: NotificationItem[] }
  | { type: 'preview/failure'; identityId: string; generation: number }
  | { type: 'mark-one/start'; identityId: string; generation: number; id: string }
  | { type: 'mark-one/success'; identityId: string; generation: number; item: NotificationItem; wasUnread: boolean }
  | { type: 'mark-one/finish'; identityId: string; generation: number; id: string }
  | { type: 'mark-all/start'; identityId: string; generation: number }
  | { type: 'mark-all/success'; identityId: string; generation: number }
  | { type: 'mark-all/finish'; identityId: string; generation: number }

export function createNotificationClientState(identityId: string | null, generation = 0): NotificationClientState {
  return {
    identityId,
    generation,
    unreadCount: null,
    previewItems: [],
    countLoading: false,
    previewLoading: false,
    countError: false,
    previewError: false,
    pendingIds: [],
    markAllPending: false,
  }
}

function appliesToState(state: NotificationClientState, action: { identityId: string; generation: number }): boolean {
  return state.identityId === action.identityId && state.generation === action.generation
}

export function notificationStateReducer(
  state: NotificationClientState,
  action: NotificationStateAction,
): NotificationClientState {
  if (action.type === 'identity/reset') return createNotificationClientState(action.identityId, action.generation)
  if (!appliesToState(state, action)) return state

  switch (action.type) {
    case 'count/start':
      return { ...state, countLoading: true, countError: false }
    case 'count/success':
      return { ...state, unreadCount: Math.max(0, action.unreadCount), countLoading: false, countError: false }
    case 'count/failure':
      return { ...state, countLoading: false, countError: true }
    case 'preview/start':
      return { ...state, previewLoading: true, previewError: false }
    case 'preview/success':
      return { ...state, previewItems: action.items, previewLoading: false, previewError: false }
    case 'preview/failure':
      return { ...state, previewLoading: false, previewError: true }
    case 'mark-one/start':
      return state.pendingIds.includes(action.id)
        ? state
        : { ...state, pendingIds: [...state.pendingIds, action.id] }
    case 'mark-one/success':
      return {
        ...state,
        previewItems: action.wasUnread
          ? state.previewItems.filter((item) => item.id !== action.item.id)
          : state.previewItems,
        unreadCount: action.wasUnread && state.unreadCount !== null ? Math.max(0, state.unreadCount - 1) : state.unreadCount,
      }
    case 'mark-one/finish':
      return { ...state, pendingIds: state.pendingIds.filter((id) => id !== action.id) }
    case 'mark-all/start':
      return { ...state, markAllPending: true }
    case 'mark-all/success':
      return {
        ...state,
        unreadCount: 0,
        previewItems: [],
      }
    case 'mark-all/finish':
      return { ...state, markAllPending: false }
  }
}

export type NotificationCenterFilter = 'unread' | 'read'

export type NotificationCategoryFilterKey =
  | 'all'
  | 'connect'
  | 'application'
  | 'company_job'
  | 'job_review'
  | 'registration'
  | 'feedback'
  | 'system'

export type NotificationCategoryOption = {
  key: NotificationCategoryFilterKey
  label: string
  types?: string[]
}

export type NotificationTimePreset = '7d' | '30d' | '60d' | 'custom'

export type NotificationExtraFilters = {
  category: NotificationCategoryFilterKey
  timePreset: NotificationTimePreset | null
  dateFrom: string
  dateTo: string
}

const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/

const ROLE_CATEGORIES: Record<UserRole, NotificationCategoryOption[]> = {
  CANDIDATE: [
    { key: 'all', label: 'Tất cả' },
    { key: 'application', label: 'Ứng tuyển', types: ['APPLICATION_STATUS_CHANGED'] },
    { key: 'company_job', label: 'Công ty theo dõi', types: ['COMPANY_NEW_JOB'] },
    { key: 'system', label: 'Hệ thống', types: ['SYSTEM'] },
  ],
  RECRUITER: [
    { key: 'all', label: 'Tất cả' },
    { key: 'application', label: 'Ứng viên', types: ['APPLICATION_SUBMITTED', 'APPLICATION_WITHDRAWN'] },
    { key: 'job_review', label: 'Tin tuyển dụng', types: ['JOB_APPROVED', 'JOB_REJECTED'] },
    { key: 'system', label: 'Hệ thống', types: ['SYSTEM'] },
  ],
  ADMIN: [
    { key: 'all', label: 'Tất cả' },
    { key: 'job_review', label: 'Duyệt tin', types: ['JOB_PENDING_REVIEW'] },
    { key: 'registration', label: 'Tài khoản mới', types: ['CANDIDATE_REGISTERED', 'RECRUITER_REGISTERED'] },
    { key: 'feedback', label: 'Phản hồi', types: ['FEEDBACK_RECEIVED'] },
    { key: 'system', label: 'Hệ thống', types: ['SYSTEM'] },
  ],
}

export function getNotificationCategoriesForRole(role: UserRole | undefined): NotificationCategoryOption[] {
  return ROLE_CATEGORIES[role ?? 'CANDIDATE']
}

function isValidIsoDate(value: string | null): value is string {
  if (!value || !ISO_DATE_PATTERN.test(value)) return false
  const [y, m, d] = value.split('-').map(Number)
  const parsed = new Date(y, m - 1, d)
  return parsed.getFullYear() === y && parsed.getMonth() === m - 1 && parsed.getDate() === d
}

export function notificationFiltersFromSearch(
  params: URLSearchParams,
  role?: UserRole,
): NotificationExtraFilters {
  const allowedCategories = new Set(getNotificationCategoriesForRole(role).map((item) => item.key))
  const rawCategory = params.get('category') as NotificationCategoryFilterKey | null
  const category: NotificationCategoryFilterKey =
    rawCategory && allowedCategories.has(rawCategory) ? rawCategory : 'all'

  const rawTime = params.get('time')
  const rawFrom = params.get('from')
  const rawTo = params.get('to')
  const dateFrom = isValidIsoDate(rawFrom) ? rawFrom : ''
  const dateTo = isValidIsoDate(rawTo) ? rawTo : ''

  let timePreset: NotificationTimePreset | null = null
  if (rawTime === '7d' || rawTime === '30d' || rawTime === '60d') {
    timePreset = rawTime
  } else if (rawTime === 'custom' && (dateFrom || dateTo)) {
    timePreset = 'custom'
  }

  return {
    category,
    timePreset,
    dateFrom: timePreset === 'custom' ? dateFrom : '',
    dateTo: timePreset === 'custom' ? dateTo : '',
  }
}

export function updateNotificationFilterSearch(
  current: URLSearchParams,
  update: Partial<NotificationExtraFilters>,
): URLSearchParams {
  const next = new URLSearchParams(current)
  if (update.category !== undefined) {
    if (update.category === 'all') next.delete('category')
    else next.set('category', update.category)
  }
  if (update.timePreset !== undefined || update.dateFrom !== undefined || update.dateTo !== undefined) {
    const preset = update.timePreset
    if (preset === null) {
      next.delete('time')
      next.delete('from')
      next.delete('to')
    } else if (preset === '7d' || preset === '30d' || preset === '60d') {
      next.set('time', preset)
      next.delete('from')
      next.delete('to')
    } else if (preset === 'custom') {
      const from = update.dateFrom ?? ''
      const to = update.dateTo ?? ''
      if (!from && !to) {
        next.delete('time')
        next.delete('from')
        next.delete('to')
      } else {
        next.set('time', 'custom')
        if (from) next.set('from', from)
        else next.delete('from')
        if (to) next.set('to', to)
        else next.delete('to')
      }
    }
  }
  next.delete('page')
  return next
}

export function resolveNotificationTimeRange(
  filters: Pick<NotificationExtraFilters, 'timePreset' | 'dateFrom' | 'dateTo'>,
  now: Date = new Date(),
): { createdFrom?: string; createdTo?: string } {
  if (!filters.timePreset) return {}

  if (filters.timePreset === '7d' || filters.timePreset === '30d' || filters.timePreset === '60d') {
    const days = filters.timePreset === '7d' ? 7 : filters.timePreset === '30d' ? 30 : 60
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - days, 0, 0, 0, 0)
    const end = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999)
    return { createdFrom: start.toISOString(), createdTo: end.toISOString() }
  }

  const result: { createdFrom?: string; createdTo?: string } = {}
  if (isValidIsoDate(filters.dateFrom)) {
    const [y, m, d] = filters.dateFrom.split('-').map(Number)
    result.createdFrom = new Date(y, m - 1, d, 0, 0, 0, 0).toISOString()
  }
  if (isValidIsoDate(filters.dateTo)) {
    const [y, m, d] = filters.dateTo.split('-').map(Number)
    result.createdTo = new Date(y, m - 1, d, 23, 59, 59, 999).toISOString()
  }
  return result
}

function formatShortViDate(isoDate: string): string {
  const [y, m, d] = isoDate.split('-')
  return `${d}/${m}/${y}`
}

export function formatNotificationTimeFilterLabel(
  filters: Pick<NotificationExtraFilters, 'timePreset' | 'dateFrom' | 'dateTo'>,
): string {
  if (filters.timePreset === '7d') return '7 ngày trước'
  if (filters.timePreset === '30d') return '30 ngày trước'
  if (filters.timePreset === '60d') return '60 ngày trước'
  if (filters.timePreset === 'custom') {
    if (filters.dateFrom && filters.dateTo) {
      return `${formatShortViDate(filters.dateFrom)} – ${formatShortViDate(filters.dateTo)}`
    }
    if (filters.dateFrom) return `Từ ${formatShortViDate(filters.dateFrom)}`
    if (filters.dateTo) return `Đến ${formatShortViDate(filters.dateTo)}`
  }
  return 'Lọc thời gian'
}

export function notificationPageFromSearch(params: URLSearchParams): { page: number; filter: NotificationCenterFilter } {
  const pageValue = Number(params.get('page'))
  return {
    page: Number.isInteger(pageValue) && pageValue > 0 ? pageValue : 1,
    filter: params.get('filter') === 'read' ? 'read' : 'unread',
  }
}

export function createNotificationListParams({
  page,
  pageSize,
  unreadOnly,
  readStatus,
  types,
  createdFrom,
  createdTo,
}: {
  page: number
  pageSize: number
  unreadOnly: boolean
  readStatus?: 'all' | 'unread' | 'read'
  types?: string[]
  createdFrom?: string
  createdTo?: string
}) {
  const params: {
    page: number
    page_size: number
    unread_only: boolean
    read_status?: 'all' | 'unread' | 'read'
    types?: string[]
    created_from?: string
    created_to?: string
  } = { page, page_size: pageSize, unread_only: unreadOnly }
  if (readStatus) params.read_status = readStatus
  if (types && types.length > 0) params.types = types
  if (createdFrom) params.created_from = createdFrom
  if (createdTo) params.created_to = createdTo
  return params
}

export function notificationRequestKey({
  userId,
  generation,
  page,
  pageSize,
  filter,
  category,
  timePreset,
  dateFrom,
  dateTo,
}: {
  userId: string
  generation: number
  page: number
  pageSize: number
  filter: NotificationCenterFilter
  category?: NotificationCategoryFilterKey
  timePreset?: NotificationTimePreset | null
  dateFrom?: string
  dateTo?: string
}): string {
  const base = `${userId}:${generation}:${filter}:${page}:${pageSize}`
  const hasExtra = (category && category !== 'all') || Boolean(timePreset) || Boolean(dateFrom) || Boolean(dateTo)
  if (!hasExtra) return base
  return `${base}:${category ?? 'all'}:${timePreset ?? ''}:${dateFrom ?? ''}:${dateTo ?? ''}`
}

export function updateNotificationSearch(
  current: URLSearchParams,
  update: { page?: number; filter?: NotificationCenterFilter },
): URLSearchParams {
  const next = new URLSearchParams(current)
  if (update.filter !== undefined) {
    if (update.filter === 'read') next.set('filter', 'read')
    else next.delete('filter')
    next.delete('page')
  }
  if (update.page !== undefined) {
    if (update.page <= 1) next.delete('page')
    else next.set('page', String(update.page))
  }
  return next
}

export function createReadNotificationPage(
  items: NotificationItem[],
  page: number,
  pageSize: number,
): { items: NotificationItem[]; total: number; page: number; page_size: number; total_pages: number } {
  const uniqueReadItems = Array.from(
    new Map(
      items
        .filter((item) => item.is_read)
        .map((item) => [item.id, item]),
    ).values(),
  )
  const total = uniqueReadItems.length
  const start = (page - 1) * pageSize
  return {
    items: uniqueReadItems.slice(start, start + pageSize),
    total,
    page,
    page_size: pageSize,
    total_pages: total === 0 ? 0 : Math.ceil(total / pageSize),
  }
}
