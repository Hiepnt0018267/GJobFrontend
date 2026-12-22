import { AlertCircle, ArrowLeft, ArrowRight, ClipboardList } from 'lucide-react'
import { useCallback, useMemo } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import AdminHeader from '../../components/admin/AdminHeader'
import AdminApplicationFilters, { type AdminApplicationStatusFilter } from '../../components/admin/audit/AdminApplicationFilters'
import AdminApplicationList from '../../components/admin/audit/AdminApplicationList'
import AdminAuditScope from '../../components/admin/audit/AdminAuditScope'
import QueryFetchFeedback from '../../components/feedback/QueryFetchFeedback'
import { useDataRefreshVersion } from '../../hooks/useDataRefreshVersion'
import { usePaginatedQuery } from '../../hooks/usePaginatedQuery'
import { adminAuditService } from '../../services/adminAuditService'
import { APPLICATION_STATUSES, type ApplicationStatus } from '../../types/application'
import type { AdminAuditApplicationListResponse } from '../../types/adminAudit'
import { adminAuditErrorMessage } from '../../utils/apiError'

const PAGE_SIZE = 10
function ListSkeleton() { return <div className="mt-6 space-y-3" aria-busy="true" aria-label="Đang tải danh sách đơn ứng tuyển">{Array.from({ length: 5 }, (_, index) => <div key={index} className="h-24 animate-pulse rounded-2xl bg-slate-200" />)}</div> }

export default function AdminApplicationsPage() {
  const [params, setParams] = useSearchParams()
  const refreshVersion = useDataRefreshVersion()
  const queryKey = params.toString()
  const currentParams = useMemo(() => new URLSearchParams(queryKey), [queryKey])
  const search = currentParams.get('search') ?? ''
  const normalizedSearch = search.trim() || undefined
  const rawStatus = currentParams.get('status')
  const status = rawStatus && APPLICATION_STATUSES.includes(rawStatus as ApplicationStatus) ? rawStatus as ApplicationStatus : undefined
  const statusFilter: AdminApplicationStatusFilter = status ?? 'ALL'
  const jobId = currentParams.get('job_id') ?? undefined
  const candidateId = currentParams.get('candidate_id') ?? undefined
  const recruiterId = currentParams.get('recruiter_id') ?? undefined
  const rawPage = Number(currentParams.get('page') ?? '1')
  const page = Number.isInteger(rawPage) && rawPage > 0 ? rawPage : 1
  const requestParams = useMemo(() => ({ search: normalizedSearch, status, job_id: jobId, candidate_id: candidateId, recruiter_id: recruiterId, page, page_size: PAGE_SIZE }), [candidateId, jobId, normalizedSearch, page, recruiterId, status])
  const fetcher = useCallback((signal: AbortSignal) => adminAuditService.getApplications(requestParams, signal), [requestParams])
  const { data, error, isFetching, isInitialLoading, refetch } = usePaginatedQuery<AdminAuditApplicationListResponse>({ queryKey, refreshKey: refreshVersion, fetcher })
  const errorMessage = error ? adminAuditErrorMessage(error, 'list', 'application') : null
  const listParams = new URLSearchParams({ page: String(page) })
  if (normalizedSearch) listParams.set('search', normalizedSearch)
  if (status) listParams.set('status', status)
  if (jobId) listParams.set('job_id', jobId)
  if (candidateId) listParams.set('candidate_id', candidateId)
  if (recruiterId) listParams.set('recruiter_id', recruiterId)
  const returnTo = `/admin/applications?${listParams.toString()}`
  const updateParams = useCallback((updates: Record<string, string | null>) => setParams((current) => { const next = new URLSearchParams(current); Object.entries(updates).forEach(([key, value]) => value === null ? next.delete(key) : next.set(key, value)); return next }), [setParams])
  const setSearch = (value: string) => updateParams({ search: value || null, page: null })
  const setStatus = (value: AdminApplicationStatusFilter) => updateParams({ status: value === 'ALL' ? null : value, page: null })
  const setPage = (nextPage: number) => updateParams({ page: String(nextPage) })
  const scopes = [jobId && { key: 'job_id', label: 'Công việc', value: 'đã chọn', to: `/admin/jobs/${jobId}` }, candidateId && { key: 'candidate_id', label: 'Ứng viên', value: 'đã chọn', to: `/admin/users/${candidateId}` }, recruiterId && { key: 'recruiter_id', label: 'Nhà tuyển dụng', value: 'đã chọn', to: `/admin/users/${recruiterId}` }].filter(Boolean) as Array<{ key: string; label: string; value: string; to: string }>
  const hasFilters = Boolean(normalizedSearch || status || jobId || candidateId || recruiterId)

  return <div className="min-h-screen bg-white"><AdminHeader /><main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8"><header className="flex flex-col justify-between gap-5 border-b border-slate-200 pb-6 sm:flex-row sm:items-end"><div><Link to="/admin" className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-500 transition-colors hover:text-black"><ArrowLeft size={16} aria-hidden="true" />Tổng quan</Link><h1 className="mt-3 text-xl font-semibold tracking-tight text-[#1C1C1C]">Đơn ứng tuyển</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">Tra cứu hồ sơ ứng tuyển trên toàn hệ thống. Dữ liệu chỉ dùng để kiểm tra, không chỉnh sửa tại đây.</p></div>{data && <p className="text-sm text-slate-500"><span className="font-semibold tabular-nums text-slate-900">{data.total.toLocaleString('vi-VN')}</span> kết quả</p>}</header><AdminAuditScope scopes={scopes} onClear={(key) => updateParams({ [key]: null, page: null })} /><AdminApplicationFilters search={search} status={statusFilter} onSearchChange={setSearch} onStatusChange={setStatus} onReset={() => updateParams({ search: null, status: null, page: null })} />{data && <QueryFetchFeedback isFetching={isFetching} errorMessage={errorMessage} onRetry={refetch} />}{isInitialLoading ? <ListSkeleton /> : !data && errorMessage ? <section role="alert" className="mt-6 rounded-2xl bg-white px-6 py-12 text-center shadow-sm ring-1 ring-slate-200"><AlertCircle className="mx-auto text-red-600" size={32} aria-hidden="true" /><h2 className="mt-4 text-lg font-bold text-slate-950 font-[Inter,sans-serif]">Không thể tải danh sách đơn ứng tuyển.</h2><p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">{errorMessage}</p><button type="button" onClick={refetch} className="btn-press mt-5 rounded-xl bg-[#1C1C1C] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-black">Thử lại</button></section> : data?.items.length === 0 ? <section className="mt-6 rounded-2xl bg-white px-6 py-16 text-center ring-1 ring-slate-200"><span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-black/[0.04] text-[#1C1C1C] ring-1 ring-black/10"><ClipboardList size={27} aria-hidden="true" /></span><h2 className="mt-5 text-xl font-bold text-slate-950 font-[Inter,sans-serif]">{hasFilters ? 'Không tìm thấy đơn ứng tuyển phù hợp.' : 'Chưa có đơn ứng tuyển nào trong hệ thống.'}</h2><p className="mt-2 text-sm text-slate-500">{hasFilters ? 'Hãy thử thay đổi từ khóa tìm kiếm hoặc bộ lọc.' : 'Các đơn ứng tuyển sẽ xuất hiện tại đây khi ứng viên nộp hồ sơ.'}</p></section> : data ? <><div key={`${statusFilter}-${page}`} className="motion-content-enter"><AdminApplicationList applications={data.items} returnTo={returnTo} /></div>{data.total_pages > 1 && <nav className="mt-8 flex items-center justify-between gap-4" aria-label="Phân trang đơn ứng tuyển"><button type="button" onClick={() => setPage(page - 1)} disabled={page <= 1} className="btn-press inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45 transition-colors"><ArrowLeft size={16} aria-hidden="true" />Trước</button><span className="text-sm text-slate-600">Trang <strong className="tabular-nums text-slate-950">{data.page}</strong> / {data.total_pages}</span><button type="button" onClick={() => setPage(page + 1)} disabled={page >= data.total_pages} className="btn-press inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45 transition-colors">Sau<ArrowRight size={16} aria-hidden="true" /></button></nav>}</> : null}</main></div>
}
