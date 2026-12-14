import { useCallback, useEffect, useMemo, useRef } from 'react'
import { ArrowLeft, ArrowRight, Bell, CheckCheck, LoaderCircle, RefreshCw } from 'lucide-react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import NotificationItem from '../../components/notification/NotificationItem'
import NotificationTimeFilterPopover from '../../components/notification/NotificationTimeFilterPopover'
import { useAuth } from '../../hooks/useAuth'
import { useDataRefreshVersion } from '../../hooks/useDataRefreshVersion'
import { useNotifications } from '../../hooks/useNotifications'
import { usePaginatedQuery } from '../../hooks/usePaginatedQuery'
import { useToast } from '../../hooks/useToast'
import { notificationService } from '../../services/notificationService'
import type { NotificationItem as NotificationItemType, NotificationListResponse } from '../../types/notification'
import {
  createNotificationListParams,
  getNotificationCategoriesForRole,
  getNotificationTargetPath,
  notificationFiltersFromSearch,
  notificationPageFromSearch,
  notificationRequestKey,
  resolveNotificationTimeRange,
  updateNotificationFilterSearch,
  updateNotificationSearch,
  type NotificationCategoryFilterKey,
  type NotificationTimePreset,
} from '../../utils/notification'
import { isConnectPath, openConnectInNewTab } from '../../utils/connectEvents'

const PAGE_SIZE = 20

type IdentityBoundResponse = {
  identityId: string
  result: NotificationListResponse
}

function isAbortError(error: unknown): boolean {
  return error instanceof DOMException && error.name === 'AbortError'
}

function errorMessage(error: unknown): string {
  if (typeof error === 'object' && error !== null && 'response' in error) {
    const response = (error as { response?: { status?: number } }).response
    if (response?.status === 401 || response?.status === 403) return 'Phiên truy cập không còn hợp lệ. Vui lòng đăng nhập lại.'
  }
  return 'Không thể tải danh sách thông báo. Vui lòng thử lại.'
}

export default function NotificationCenterPage() {
  const { user } = useAuth()
  const notifications = useNotifications()
  const toast = useToast()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const dataRefreshVersion = useDataRefreshVersion()
  const searchQueryString = searchParams.toString()
  const userRole = user?.role
  const { page, filter } = notificationPageFromSearch(searchParams)
  const { category, timePreset, dateFrom, dateTo } = notificationFiltersFromSearch(searchParams, userRole)
  const categories = getNotificationCategoriesForRole(userRole)
  const hasActiveExtraFilters = category !== 'all' || Boolean(timePreset)

  const readOnly = filter === 'read'
  const identityId = user?.id ?? null
  const neutralTone = userRole !== 'CANDIDATE'
  const focusRingClass = neutralTone ? 'focus-visible:ring-slate-950' : 'focus-visible:ring-[#49BBBD]'
  const actionButtonClass = neutralTone
    ? 'border-slate-200 text-slate-700 hover:bg-slate-100'
    : 'border-[#49BBBD]/20 text-[#49BBBD] hover:bg-[#49BBBD]/6'
  const activeChipClass = neutralTone
    ? 'border-slate-950 bg-slate-950 text-white'
    : 'border-[#49BBBD] bg-[#49BBBD] text-white'
  const inactiveChipClass = neutralTone
    ? 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-950'
    : 'border-slate-200 bg-white text-slate-600 hover:border-[#49BBBD]/60 hover:text-[#15999B]'
  const accentTextClass = neutralTone ? 'text-slate-950' : 'text-[#49BBBD]'
  const progressTrackClass = neutralTone ? 'bg-slate-200' : 'bg-[#49BBBD]/15'
  const progressBarClass = neutralTone ? 'bg-slate-950' : 'bg-[#49BBBD]'
  const retryButtonClass = neutralTone ? 'bg-slate-950 hover:bg-black' : 'bg-[#49BBBD] hover:bg-[#49BBBD]/90'
  const emptyIconClass = neutralTone ? 'bg-slate-100 text-slate-700' : 'bg-[#49BBBD]/10 text-[#49BBBD]'
  const activeIdentityRef = useRef(identityId)
  const queryKey = identityId
    ? notificationRequestKey({
      userId: identityId,
      generation: notifications.identityGeneration,
      page,
      pageSize: PAGE_SIZE,
      filter,
      category,
      timePreset,
      dateFrom,
      dateTo,
    })
    : 'anonymous'

  const fetcher = useCallback(async (signal: AbortSignal): Promise<IdentityBoundResponse> => {
    if (!identityId) throw new Error('Notification identity is unavailable')
    const currentParams = new URLSearchParams(searchQueryString)
    const { page: currentPage, filter: currentFilter } = notificationPageFromSearch(currentParams)
    const currentExtra = notificationFiltersFromSearch(currentParams, userRole)
    const currentCategories = getNotificationCategoriesForRole(userRole)
    const activeTypes = currentCategories.find((entry) => entry.key === currentExtra.category)?.types
    const { createdFrom, createdTo } = resolveNotificationTimeRange(currentExtra)
    const isReadView = currentFilter === 'read'

    const result = await notificationService.getNotifications(
      createNotificationListParams({
        page: currentPage,
        pageSize: PAGE_SIZE,
        unreadOnly: !isReadView,
        readStatus: isReadView ? 'read' : 'unread',
        types: activeTypes,
        createdFrom,
        createdTo,
      }),
      signal,
    )

    return { identityId, result }
  }, [identityId, searchQueryString, userRole])

  const { data: boundData, error, isFetching, isInitialLoading, refetch, replaceData } = usePaginatedQuery({
    queryKey,
    refreshKey: dataRefreshVersion,
    fetcher,
  })
  const data = boundData?.identityId === identityId ? boundData.result : null

  useEffect(() => {
    activeIdentityRef.current = identityId
  }, [identityId])

  useEffect(() => {
    if (!data || isFetching || data.total_pages === 0 || page <= data.total_pages) return
    setSearchParams(updateNotificationSearch(searchParams, { page: data.total_pages }), { replace: true })
  }, [data, isFetching, page, searchParams, setSearchParams])

  const setFilter = (value: 'unread' | 'read') => {
    setSearchParams(updateNotificationSearch(searchParams, { filter: value }), {
      replace: true,
      state: { preserveScroll: true },
    })
  }

  const setCategory = (value: NotificationCategoryFilterKey) => {
    setSearchParams(updateNotificationFilterSearch(searchParams, { category: value }), {
      replace: true,
      state: { preserveScroll: true },
    })
  }

  const applyTimeFilter = (next: { timePreset: NotificationTimePreset | null; dateFrom: string; dateTo: string }) => {
    setSearchParams(updateNotificationFilterSearch(searchParams, next), {
      replace: true,
      state: { preserveScroll: true },
    })
  }

  const clearExtraFilters = () => {
    setSearchParams(
      updateNotificationFilterSearch(searchParams, {
        category: 'all',
        timePreset: null,
        dateFrom: '',
        dateTo: '',
      }),
      { replace: true, state: { preserveScroll: true } },
    )
  }

  const setPage = (value: number) => {
    setSearchParams(updateNotificationSearch(searchParams, { page: value }))
  }

  const handleSelect = async (item: NotificationItemType) => {
    if (!user || !identityId) return
    const requestIdentity = identityId
    const targetPath = getNotificationTargetPath({ role: user.role, notificationType: item.type, targetType: item.target_type, targetId: item.target_id })

    if (!item.is_read) {
      try {
        const updated = await notifications.markOne(item)
        if (activeIdentityRef.current !== requestIdentity || !data) return
        if (readOnly) {
          replaceData({ identityId: requestIdentity, result: { ...data, items: data.items.map((entry) => entry.id === updated.id ? updated : entry) } })
        } else {
          const nextTotal = Math.max(0, data.total - 1)
          replaceData({
            identityId: requestIdentity,
            result: {
              ...data,
              items: data.items.filter((entry) => entry.id !== updated.id),
              total: nextTotal,
              total_pages: nextTotal === 0 ? 0 : Math.ceil(nextTotal / data.page_size),
            },
          })
          refetch()
        }
      } catch (requestError) {
        if (!isAbortError(requestError)) toast.error('Chưa thể đánh dấu thông báo đã đọc. Vui lòng thử lại.')
      }
    }
    if (activeIdentityRef.current !== requestIdentity) return
    if (targetPath) {
      if (isConnectPath(targetPath)) openConnectInNewTab(targetPath, navigate)
      else navigate(targetPath)
    }
  }

  const handleMarkAll = async () => {
    if (!identityId) return
    const requestIdentity = identityId
    try {
      await notifications.markAll()
      if (activeIdentityRef.current !== requestIdentity || !data) return
      replaceData({
        identityId: requestIdentity,
        result: readOnly
          ? data
          : { ...data, items: [], total: 0, total_pages: 0, page: 1 },
      })
      if (readOnly) refetch()
      toast.success('Đã đánh dấu tất cả thông báo là đã đọc.')
    } catch (requestError) {
      if (!isAbortError(requestError)) toast.error('Chưa thể cập nhật thông báo. Vui lòng thử lại.')
    }
  }

  const pageTitle = useMemo(() => user?.role === 'ADMIN' ? 'Thông báo quản trị' : 'Thông báo của bạn', [user?.role])

  return (
    <main className="mx-auto min-h-[calc(100vh-4rem)] max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <header className="flex flex-col gap-5 border-b border-slate-200 pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-500 font-[Inter,sans-serif]">Trung tâm cập nhật</p>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-[#1C1C1C] sm:text-3xl font-[Inter,sans-serif]">{pageTitle}</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">Theo dõi những thay đổi liên quan đến hồ sơ, ứng tuyển và hoạt động trên GJob.</p>
        </div>
        <button
          type="button"
          disabled={notifications.markAllPending || notifications.unreadCount === 0}
          onClick={() => void handleMarkAll()}
          className={`btn-press inline-flex min-h-11 items-center justify-center gap-2 self-start rounded-xl border bg-white px-4 text-sm font-semibold shadow-2xs transition-all disabled:cursor-not-allowed disabled:opacity-45 sm:self-auto ${actionButtonClass}`}
        >
          {notifications.markAllPending ? <LoaderCircle size={17} className={`animate-spin ${accentTextClass}`} aria-hidden="true" /> : <CheckCheck size={17} aria-hidden="true" />}
          Đánh dấu tất cả đã đọc
        </button>
      </header>

      <section className="mt-6 space-y-3" aria-label="Bộ lọc thông báo">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex rounded-xl bg-slate-100 p-1" role="group" aria-label="Trạng thái đọc">
            <button type="button" aria-pressed={!readOnly} onClick={() => setFilter('unread')} className={`min-h-10 rounded-lg px-4 text-sm font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 cursor-pointer ${focusRingClass} ${!readOnly ? 'bg-white text-slate-950 shadow-sm' : 'text-slate-600 hover:text-slate-950'}`}>Chưa đọc</button>
            <button type="button" aria-pressed={readOnly} onClick={() => setFilter('read')} className={`min-h-10 rounded-lg px-4 text-sm font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 cursor-pointer ${focusRingClass} ${readOnly ? 'bg-white text-slate-950 shadow-sm' : 'text-slate-600 hover:text-slate-950'}`}>Đã đọc</button>
          </div>

          <NotificationTimeFilterPopover
            timePreset={timePreset}
            dateFrom={dateFrom}
            dateTo={dateTo}
            tone={neutralTone ? 'neutral' : 'teal'}
            onApply={applyTimeFilter}
          />
        </div>

        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Phân loại thông báo">
          {categories.map((entry) => {
            const active = entry.key === category
            return (
              <button
                key={entry.key}
                type="button"
                aria-pressed={active}
                onClick={() => setCategory(entry.key)}
                className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 cursor-pointer ${focusRingClass} ${active ? activeChipClass : inactiveChipClass}`}
              >
                {entry.label}
              </button>
            )
          })}
        </div>
      </section>

      <div
        className={`mt-4 h-0.5 overflow-hidden rounded-full transition-opacity duration-150 ${progressTrackClass} ${isFetching && data ? 'opacity-100' : 'opacity-0'}`}
        role={isFetching && data ? 'status' : undefined}
        aria-label={isFetching && data ? 'Đang cập nhật thông báo' : undefined}
        aria-hidden={!(isFetching && data)}
      >
        <div className={`h-full w-2/5 animate-pulse rounded-full ${progressBarClass}`} />
      </div>

      {isInitialLoading || (!data && !error) ? (
        <section className="mt-3 space-y-3" aria-label="Đang tải danh sách thông báo">
          {[0, 1, 2, 3].map((item) => <div key={item} className="h-28 animate-pulse rounded-2xl bg-white ring-1 ring-slate-200" />)}
        </section>
      ) : !data && error ? (
        <section className="mt-3 rounded-2xl bg-white px-6 py-14 text-center shadow-sm ring-1 ring-slate-200" role="alert">
          <Bell size={30} className="mx-auto text-slate-400" aria-hidden="true" />
          <h2 className="mt-4 text-lg font-bold text-slate-950">Không thể tải thông báo</h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-600">{errorMessage(error)}</p>
          <button type="button" onClick={refetch} className={`mt-5 inline-flex min-h-10 items-center gap-2 rounded-xl px-4 text-sm font-semibold text-white ${retryButtonClass}`}><RefreshCw size={15} aria-hidden="true" /> Thử lại</button>
        </section>
      ) : data?.items.length === 0 ? (
        <section className="mt-3 rounded-2xl bg-white px-6 py-16 text-center shadow-sm ring-1 ring-slate-200">
          <span className={`mx-auto flex h-14 w-14 items-center justify-center rounded-2xl ${emptyIconClass}`}><Bell size={26} aria-hidden="true" /></span>
          <h2 className="mt-5 text-xl font-bold text-slate-950">
            {hasActiveExtraFilters
              ? 'Không có thông báo phù hợp với bộ lọc.'
              : readOnly
                ? 'Chưa có thông báo đã đọc.'
                : 'Không còn thông báo chưa đọc.'}
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
            {hasActiveExtraFilters
              ? 'Hãy thử chọn mốc thời gian rộng hơn hoặc xóa bộ lọc hiện tại.'
              : readOnly
                ? 'Thông báo bạn mở hoặc đánh dấu đã đọc sẽ xuất hiện tại đây.'
                : 'Thông báo mới chưa đọc sẽ xuất hiện tại đây.'}
          </p>
          {hasActiveExtraFilters && (
            <button
              type="button"
              onClick={clearExtraFilters}
              className={`btn-press mt-5 inline-flex min-h-10 items-center rounded-xl px-4 text-sm font-semibold text-white cursor-pointer ${retryButtonClass}`}
            >
              Xóa bộ lọc
            </button>
          )}
        </section>
      ) : data ? (
        <>
          <section className={`mt-3 divide-y divide-slate-100 overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200 transition-opacity duration-150 ${isFetching ? 'opacity-70' : 'opacity-100'}`} aria-label="Danh sách thông báo">
            {data.items.map((item) => (
              <NotificationItem
                key={item.id}
                item={item}
                actionable={Boolean(user && getNotificationTargetPath({ role: user.role, notificationType: item.type, targetType: item.target_type, targetId: item.target_id }))}
                pending={notifications.pendingIds.has(item.id)}
                onSelect={handleSelect}
                tone={neutralTone ? 'neutral' : 'teal'}
              />
            ))}
          </section>
          {data.total_pages > 1 && (
            <nav className="mt-7 flex items-center justify-between gap-4" aria-label="Phân trang thông báo">
              <button type="button" onClick={() => setPage(page - 1)} disabled={page <= 1 || isFetching} className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 text-sm font-bold text-slate-700 disabled:cursor-not-allowed disabled:opacity-45"><ArrowLeft size={16} aria-hidden="true" />Trước</button>
              <span className="text-sm text-slate-600">Trang <strong className="tabular-nums text-slate-950">{data.page}</strong> / {data.total_pages}</span>
              <button type="button" onClick={() => setPage(page + 1)} disabled={page >= data.total_pages || isFetching} className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 text-sm font-bold text-slate-700 disabled:cursor-not-allowed disabled:opacity-45">Sau<ArrowRight size={16} aria-hidden="true" /></button>
            </nav>
          )}
        </>
      ) : null}
    </main>
  )
}
