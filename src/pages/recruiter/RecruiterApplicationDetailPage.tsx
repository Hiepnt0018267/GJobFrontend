import {
  AlertCircle,
  ArrowLeft,
  ArrowUpRight,
  BriefcaseBusiness,
  CalendarClock,
  Check,
  ChevronDown,
  Clock3,
  Laptop,
  Loader2,
  Lock,
  Mail,
  MapPin,
  MessageSquare,
  Phone,
  RefreshCw,
  ScanSearch,
} from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import QueryFetchFeedback from '../../components/feedback/QueryFetchFeedback'
import MatchResultPanel from '../../components/matching/MatchResultPanel'
import RecruiterApplicationActionDialog from '../../components/recruiter/RecruiterApplicationActionDialog'
import RecruiterApplicationAvatar from '../../components/recruiter/RecruiterApplicationAvatar'
import RecruiterApplicationStatusBadge from '../../components/recruiter/RecruiterApplicationStatusBadge'
import RecruiterCVPreviewReadOnly from '../../components/recruiter/RecruiterCVPreviewReadOnly'
import JobStatusBadge from '../../components/recruiter/JobStatusBadge'
import { useDataRefreshVersion } from '../../hooks/useDataRefreshVersion'
import { useMatchRequest } from '../../hooks/useMatchRequest'
import { usePaginatedQuery } from '../../hooks/usePaginatedQuery'
import { useRecruiterSubscription } from '../../hooks/useRecruiterSubscription'
import { connectService } from '../../services/connectService'
import { matchingService } from '../../services/matchingService'
import { recruiterApplicationService } from '../../services/recruiterApplicationService'
import type { RecruiterApplicationDetail, RecruiterApplicationStatus } from '../../types/recruiterApplication'
import {
  getApiErrorStatus,
  isFeatureNotIncludedError,
  recruiterApplicationErrorMessage,
} from '../../utils/apiError'
import { openConnectTabAsync } from '../../utils/connectEvents'
import { notifyDataRefresh } from '../../utils/dataRefresh'
import { formatJobTimestamp, workModeLabel } from '../../utils/jobDisplay'
import { matchErrorMessage } from '../../utils/matchingError'
import {
  availableRecruiterApplicationActions,
  type RecruiterApplicationAction,
} from '../../utils/recruiterApplicationDisplay'
import { hasRecruiterFeature } from '../../utils/subscription'

type Notice = { tone: 'success' | 'warning' | 'error'; message: string }

const PIPELINE_STEPS: Array<{ key: RecruiterApplicationStatus; label: string }> = [
  { key: 'SUBMITTED', label: 'Mới ứng tuyển' },
  { key: 'REVIEWING', label: 'Đang xem xét' },
  { key: 'SHORTLISTED', label: 'Danh sách ngắn' },
  { key: 'HIRED', label: 'Đã tuyển' },
]

function pipelineStepIndex(status: RecruiterApplicationStatus): number {
  return PIPELINE_STEPS.findIndex((step) => step.key === status)
}

function DetailSkeleton() {
  return (
    <div className="mt-5 animate-pulse grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]" aria-busy="true" aria-label="Đang tải chi tiết ứng viên">
      <div className="space-y-5">
        <div className="h-36 rounded-2xl border border-slate-200/80 bg-white" />
        <div className="h-32 rounded-2xl border border-slate-200/80 bg-white" />
      </div>
      <div className="h-96 rounded-2xl border border-slate-200/70 bg-[#F5F6FA]" />
    </div>
  )
}

function getReturnTo(state: unknown): string {
  if (typeof state !== 'object' || state === null || !('returnTo' in state)) return '/recruiter/applications'
  const value = state.returnTo
  return typeof value === 'string' &&
    (value.startsWith('/recruiter/applications') || /^\/recruiter\/jobs\/[^/]+\/applications(?:\?|$)/.test(value))
    ? value
    : '/recruiter/applications'
}

function terminalMessage(status: RecruiterApplicationDetail['status']): string | null {
  if (status === 'HIRED') return 'Ứng viên đã được tuyển — đơn đang ở chế độ chỉ xem.'
  if (status === 'REJECTED') return 'Ứng viên đã bị từ chối — đơn đang ở chế độ chỉ xem.'
  if (status === 'WITHDRAWN') return 'Ứng viên đã rút đơn và không thể tiếp tục xử lý.'
  return null
}

export default function RecruiterApplicationDetailPage() {
  const { id = '' } = useParams()
  const location = useLocation()
  const refreshVersion = useDataRefreshVersion()
  const subscriptionQuery = useRecruiterSubscription()
  const refetchSubscription = subscriptionQuery.refetch
  const [dialogAction, setDialogAction] = useState<Extract<RecruiterApplicationAction, 'reject' | 'hire'> | null>(null)
  const [busyAction, setBusyAction] = useState<RecruiterApplicationAction | null>(null)
  const [openingConnect, setOpeningConnect] = useState(false)
  const [notice, setNotice] = useState<Notice | null>(null)
  const [matchCollapsed, setMatchCollapsed] = useState(false)
  const returnTo = useMemo(() => getReturnTo(location.state), [location.state])

  const fetcher = useCallback(
    (signal: AbortSignal) =>
      id ? recruiterApplicationService.getApplicationById(id, signal) : Promise.reject(new Error('missing-application-id')),
    [id],
  )
  const { data: application, error, isFetching, isInitialLoading, refetch, replaceData } =
    usePaginatedQuery<RecruiterApplicationDetail>({ queryKey: id, refreshKey: refreshVersion, fetcher })

  const matchRequest = useCallback(
    (signal: AbortSignal) => matchingService.matchRecruiterApplication(id, signal),
    [id],
  )
  const {
    result: matchResult,
    error: matchError,
    isFetching: isMatchFetching,
    run: runMatch,
  } = useMatchRequest(id, matchRequest)

  const errorMessage = error ? recruiterApplicationErrorMessage(error, 'detail') : null
  const isNotFound =
    getApiErrorStatus(error) === 404 || (error instanceof Error && error.message === 'missing-application-id')

  const staleEntitlement = isFeatureNotIncludedError(matchError, 'DETAILED_CV_JD_MATCH')
  const canUseDetailedMatch = hasRecruiterFeature(subscriptionQuery.data, 'DETAILED_CV_JD_MATCH') && !staleEntitlement
  const normalizedMatchError = matchError && !staleEntitlement ? matchErrorMessage(matchError, 'recruiter') : null

  useEffect(() => {
    if (!staleEntitlement) return
    refetchSubscription()
  }, [refetchSubscription, staleEntitlement])

  const handleRunMatch = () => {
    setMatchCollapsed(false)
    void runMatch()
  }

  const transition = async (action: RecruiterApplicationAction, reportInDialog = false) => {
    if (!application) return
    setBusyAction(action)
    setNotice(null)
    try {
      const nextApplication =
        action === 'review'
          ? await recruiterApplicationService.reviewApplication(application.id)
          : action === 'shortlist'
            ? await recruiterApplicationService.shortlistApplication(application.id)
            : action === 'reject'
              ? await recruiterApplicationService.rejectApplication(application.id)
              : await recruiterApplicationService.hireApplication(application.id)
      replaceData(nextApplication)
      notifyDataRefresh({ local: false })
      setNotice({
        tone: 'success',
        message:
          action === 'review'
            ? 'Đơn ứng tuyển đã chuyển sang Đang xem xét.'
            : action === 'shortlist'
              ? 'Ứng viên đã được đưa vào danh sách ngắn.'
              : action === 'reject'
                ? 'Ứng viên đã bị từ chối.'
                : 'Ứng viên đã được tuyển.',
      })
    } catch (requestError: unknown) {
      if (getApiErrorStatus(requestError) === 409) {
        setNotice({ tone: 'warning', message: 'Trạng thái đơn ứng tuyển đã thay đổi. Đang tải lại dữ liệu mới nhất.' })
        refetch()
        return
      }
      if (reportInDialog) throw requestError
      setNotice({ tone: 'error', message: recruiterApplicationErrorMessage(requestError, 'action') })
    } finally {
      setBusyAction(null)
    }
  }

  const openConnect = async () => {
    if (!application || openingConnect) return
    setOpeningConnect(true)
    setNotice(null)
    try {
      await openConnectTabAsync(async () => {
        const conv = await connectService.openFromApplication(application.id)
        return {
          path: `/recruiter/connect?conversation=${encodeURIComponent(conv.id)}`,
          result: conv,
        }
      })
    } catch (requestError: unknown) {
      setNotice({ tone: 'error', message: recruiterApplicationErrorMessage(requestError, 'action') })
    } finally {
      setOpeningConnect(false)
    }
  }

  const actions = application ? availableRecruiterApplicationActions(application.status) : []
  const terminal = application ? terminalMessage(application.status) : null
  const currentStep = application ? pipelineStepIndex(application.status) : -1
  const hasMatchDetails = Boolean(matchResult || normalizedMatchError)
  const isMatchExpanded = hasMatchDetails && !matchCollapsed
  const noticeClass =
    notice?.tone === 'success'
      ? 'border-[#49BBBD]/30 bg-[#49BBBD]/10 text-[#2b8789]'
      : notice?.tone === 'warning'
        ? 'border-amber-200 bg-amber-50 text-amber-900'
        : 'border-red-200 bg-red-50 text-red-700'

  return (
    <div className="min-h-screen bg-[#FAFBFD]">
      <main className="mx-auto max-w-6xl px-4 py-7 sm:px-6 lg:px-8">
        <Link
          to={returnTo}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-500 transition-colors hover:text-[#49BBBD]"
        >
          <ArrowLeft size={16} aria-hidden="true" />
          Quay lại danh sách ứng viên
        </Link>

        {isInitialLoading ? (
          <DetailSkeleton />
        ) : !application && errorMessage ? (
          <section
            role="alert"
            className="mt-5 rounded-2xl border border-slate-200/80 bg-white px-6 py-14 text-center shadow-2xs"
          >
            <AlertCircle className="mx-auto text-red-600" size={34} aria-hidden="true" />
            <h1 className="mt-4 text-xl font-bold text-slate-950">
              {isNotFound
                ? 'Không tìm thấy đơn ứng tuyển hoặc bạn không có quyền truy cập.'
                : 'Không thể tải chi tiết ứng viên.'}
            </h1>
            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">{errorMessage}</p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Link
                to={returnTo}
                className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Quay lại danh sách
              </Link>
              {!isNotFound && (
                <button
                  type="button"
                  onClick={refetch}
                  className="btn-press inline-flex items-center gap-2 rounded-xl bg-[#49BBBD] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#35A7A9]"
                >
                  <RefreshCw size={16} aria-hidden="true" />
                  Thử lại
                </button>
              )}
            </div>
          </section>
        ) : application ? (
          <div className="mt-5 space-y-4">
            {notice && (
              <p role="status" className={`motion-error rounded-xl border px-4 py-3 text-sm font-medium ${noticeClass}`}>
                {notice.message}
              </p>
            )}
            <QueryFetchFeedback isFetching={isFetching} errorMessage={errorMessage} onRetry={refetch} />

            {/* Side-by-Side 2-Column Layout from the very top */}
            <section
              aria-label="CV và thông tin ứng viên"
              className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px]"
            >
              {/* Left Column: Expandable Candidate Name + Match Card, then CV Card */}
              <div className="min-w-0 space-y-5">
                <header
                  aria-busy={isMatchFetching}
                  className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs transition-all sm:p-6"
                >
                  {/* Row 1: Avatar + Name + Status on left | So khớp CV button on right */}
                  <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                    <div className="flex min-w-0 items-center gap-4">
                      <RecruiterApplicationAvatar
                        name={application.candidate.full_name}
                        url={application.candidate.avatar_url}
                        size="lg"
                      />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <h1 className="break-words text-xl font-bold tracking-tight text-slate-950 sm:text-2xl">
                            {application.candidate.full_name}
                          </h1>
                          <RecruiterApplicationStatusBadge status={application.status} />
                        </div>
                        <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 sm:text-sm">
                          <Link
                            to={`/recruiter/jobs/${application.job_id}`}
                            className="inline-flex items-center gap-1 font-medium text-slate-700 transition-colors hover:text-[#49BBBD]"
                          >
                            <BriefcaseBusiness size={14} className="text-[#49BBBD]" aria-hidden="true" />
                            <span className="truncate">{application.job.title}</span>
                          </Link>
                          <span className="text-slate-300" aria-hidden="true">•</span>
                          <span className="inline-flex items-center gap-1 text-slate-500">
                            <CalendarClock size={14} className="text-slate-400" aria-hidden="true" />
                            Nộp {formatJobTimestamp(application.created_at)}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* So khớp CV trigger integrated into the Candidate Card */}
                    <div className="flex shrink-0 items-center gap-2">
                      {subscriptionQuery.isInitialLoading ? (
                        <span className="h-9 w-28 animate-pulse rounded-xl bg-slate-100" aria-hidden="true" />
                      ) : canUseDetailedMatch ? (
                        <>
                          <button
                            type="button"
                            onClick={handleRunMatch}
                            disabled={isMatchFetching}
                            className="btn-press inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#49BBBD]/40 bg-[#49BBBD]/10 px-3.5 py-2 text-xs font-semibold text-[#2b8789] transition-colors hover:bg-[#49BBBD] hover:text-white disabled:cursor-wait disabled:opacity-60"
                          >
                            {isMatchFetching ? (
                              <Loader2 size={14} className="animate-spin" aria-hidden="true" />
                            ) : (
                              <ScanSearch size={14} aria-hidden="true" />
                            )}
                            {isMatchFetching ? 'Đang so khớp…' : matchResult ? 'So khớp lại' : 'So khớp CV'}
                          </button>
                          {hasMatchDetails && (
                            <button
                              type="button"
                              onClick={() => setMatchCollapsed((prev) => !prev)}
                              aria-expanded={isMatchExpanded}
                              aria-label={isMatchExpanded ? 'Thu gọn kết quả so khớp' : 'Mở rộng kết quả so khớp'}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500 transition-colors hover:border-[#49BBBD]/40 hover:text-[#2b8789]"
                            >
                              <ChevronDown
                                size={16}
                                className={`transition-transform duration-200 ${isMatchExpanded ? 'rotate-180' : ''}`}
                                aria-hidden="true"
                              />
                            </button>
                          )}
                        </>
                      ) : (
                        <Link
                          to="/recruiter/plans"
                          title="Phân tích chi tiết CV–JD không có trong gói hiện tại"
                          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-600 transition-colors hover:border-[#49BBBD]/40 hover:text-[#2b8789]"
                        >
                          <Lock size={13} aria-hidden="true" />
                          Nâng cấp để so khớp CV
                        </Link>
                      )}
                    </div>
                  </div>

                  {/* Row 2: Recruitment decision buttons or terminal status note */}
                  {actions.length > 0 && (
                    <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4">
                      {actions.includes('review') && (
                        <button
                          type="button"
                          disabled={busyAction === 'review'}
                          onClick={() => void transition('review')}
                          className="btn-press rounded-xl bg-[#49BBBD] px-4 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#35A7A9] disabled:cursor-wait disabled:opacity-60 sm:text-sm"
                        >
                          {busyAction === 'review' ? 'Đang cập nhật…' : 'Bắt đầu xem xét'}
                        </button>
                      )}
                      {actions.includes('hire') && (
                        <button
                          type="button"
                          disabled={busyAction === 'hire'}
                          onClick={() => setDialogAction('hire')}
                          className="btn-press rounded-xl bg-[#49BBBD] px-4 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#35A7A9] disabled:cursor-wait disabled:opacity-60 sm:text-sm"
                        >
                          Tuyển ứng viên
                        </button>
                      )}
                      {actions.includes('shortlist') && (
                        <button
                          type="button"
                          disabled={busyAction === 'shortlist'}
                          onClick={() => void transition('shortlist')}
                          className="btn-press rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:border-[#49BBBD]/50 hover:text-[#2b8789] disabled:cursor-wait disabled:opacity-60 sm:text-sm"
                        >
                          {busyAction === 'shortlist' ? 'Đang cập nhật…' : 'Đưa vào danh sách ngắn'}
                        </button>
                      )}
                      {actions.includes('reject') && (
                        <button
                          type="button"
                          disabled={busyAction === 'reject'}
                          onClick={() => setDialogAction('reject')}
                          className="btn-press ml-auto rounded-xl border border-red-200 bg-white px-3.5 py-2 text-xs font-semibold text-red-600 transition-colors hover:bg-red-50 disabled:cursor-wait disabled:opacity-60 sm:text-sm"
                        >
                          Từ chối
                        </button>
                      )}
                    </div>
                  )}

                  {terminal && (
                    <p className="mt-4 border-t border-slate-100 pt-3 text-xs font-medium text-slate-500">
                      {terminal}
                    </p>
                  )}

                  {/* Row 3: Smoothly expanding AI Match Analysis right inside the Candidate Card */}
                  <div
                    data-open={isMatchExpanded ? 'true' : 'false'}
                    aria-hidden={!isMatchExpanded}
                    className="motion-accordion-panel"
                  >
                    <div>
                      {normalizedMatchError && (
                        <div
                          role="alert"
                          className="mt-4 flex flex-col gap-3 rounded-xl bg-red-50 p-3.5 text-xs leading-5 text-red-700 ring-1 ring-red-100 sm:flex-row sm:items-center sm:justify-between"
                        >
                          <span className="flex items-start gap-2">
                            <AlertCircle size={15} className="mt-0.5 shrink-0" aria-hidden="true" />
                            {normalizedMatchError.message}
                          </span>
                          <button
                            type="button"
                            onClick={handleRunMatch}
                            disabled={isMatchFetching}
                            className="inline-flex shrink-0 items-center self-start rounded-lg px-2 font-semibold underline underline-offset-4 disabled:opacity-60 sm:self-auto"
                          >
                            Thử lại
                          </button>
                        </div>
                      )}

                      {matchResult && !isMatchFetching && (
                        <p role="status" className="sr-only">
                          So khớp CV ứng viên và công việc đã hoàn tất.
                        </p>
                      )}

                      {matchResult && (
                        <MatchResultPanel
                          baseline={matchResult.baseline}
                          semantic={matchResult.semantic}
                          computedAt={matchResult.computed_at}
                          isFetching={isMatchFetching}
                          onRetry={handleRunMatch}
                        />
                      )}
                    </div>
                  </div>
                </header>

                {/* Attached CV / CV Preview Card */}
                <article className="min-w-0">
                  <RecruiterCVPreviewReadOnly applicationId={application.id} cv={application.cv} />
                </article>
              </div>

              {/* Right Column: Side-by-side Consolidated Sidebar (#F5F6FA) */}
              <aside className="rounded-2xl border border-slate-200/70 bg-[#F5F6FA] p-5 lg:sticky lg:top-24">
                <div className="divide-y divide-slate-200/70">
                  {/* 1. Candidate Contact + Connect */}
                  <div className="pb-5">
                    <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                      Liên hệ ứng viên
                    </h2>
                    <div className="mt-3 space-y-2.5 text-sm">
                      <a
                        href={`mailto:${application.candidate.email}`}
                        className="flex items-start gap-2.5 break-all font-medium text-slate-700 transition-colors hover:text-[#2b8789]"
                      >
                        <Mail size={15} className="mt-0.5 shrink-0 text-slate-400" aria-hidden="true" />
                        <span>{application.candidate.email}</span>
                      </a>
                      {application.candidate.phone && (
                        <a
                          href={`tel:${application.candidate.phone}`}
                          className="flex items-center gap-2.5 font-medium text-slate-700 transition-colors hover:text-[#2b8789]"
                        >
                          <Phone size={15} className="shrink-0 text-slate-400" aria-hidden="true" />
                          <span>{application.candidate.phone}</span>
                        </a>
                      )}
                    </div>

                    <button
                      type="button"
                      disabled={openingConnect}
                      onClick={() => void openConnect()}
                      className="btn-press mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-800 shadow-2xs transition-colors hover:border-[#49BBBD]/50 hover:text-[#2b8789] disabled:opacity-60"
                    >
                      <MessageSquare size={15} className="text-[#49BBBD]" aria-hidden="true" />
                      {openingConnect ? 'Đang mở GJob Connect…' : 'Nhắn tin qua GJob Connect'}
                    </button>
                  </div>

                  {/* 2. Recruitment Pipeline Progress */}
                  <div className="py-5">
                    <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                      Tiến trình xử lý
                    </h2>
                    <ol className="mt-3 space-y-2.5">
                      {PIPELINE_STEPS.map((step, index) => {
                        const isDone = currentStep > index
                        const isCurrent = currentStep === index
                        return (
                          <li key={step.key} className="flex items-center gap-2.5 text-xs">
                            <span
                              className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${
                                isDone
                                  ? 'bg-[#49BBBD] text-white'
                                  : isCurrent
                                    ? 'bg-[#49BBBD]/15 text-[#2b8789] ring-2 ring-[#49BBBD]/40'
                                    : 'bg-slate-200/80 text-slate-400'
                              }`}
                            >
                              {isDone ? <Check size={11} aria-hidden="true" /> : index + 1}
                            </span>
                            <span
                              className={
                                isCurrent
                                  ? 'font-semibold text-slate-950'
                                  : isDone
                                    ? 'font-medium text-slate-600'
                                    : 'text-slate-400'
                              }
                            >
                              {step.label}
                            </span>
                          </li>
                        )
                      })}
                    </ol>
                    <p className="mt-3.5 flex items-center gap-1.5 text-[11px] text-slate-500">
                      <Clock3 size={12} className="text-slate-400" aria-hidden="true" />
                      Cập nhật {formatJobTimestamp(application.updated_at)}
                    </p>
                  </div>

                  {/* 3. Job Context */}
                  <div className="pt-5">
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                        Tin tuyển dụng
                      </h2>
                      <JobStatusBadge status={application.job.status} />
                    </div>
                    <Link
                      to={`/recruiter/jobs/${application.job_id}`}
                      className="group mt-2.5 flex items-start justify-between gap-2 text-sm font-bold text-slate-900 transition-colors hover:text-[#2b8789]"
                    >
                      <span className="break-words">{application.job.title}</span>
                      <ArrowUpRight
                        size={15}
                        className="mt-0.5 shrink-0 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#49BBBD]"
                        aria-hidden="true"
                      />
                    </Link>
                    <p className="mt-1 text-xs font-medium text-slate-500">{application.job.company_name}</p>
                    <div className="mt-3 space-y-1.5 text-xs text-slate-600">
                      <p className="flex items-center gap-1.5">
                        <MapPin size={13} className="shrink-0 text-slate-400" aria-hidden="true" />
                        <span>{application.job.location || 'Chưa cập nhật địa điểm'}</span>
                      </p>
                      <p className="flex items-center gap-1.5">
                        <Laptop size={13} className="shrink-0 text-slate-400" aria-hidden="true" />
                        <span>{workModeLabel(application.job.work_mode)}</span>
                      </p>
                    </div>
                  </div>
                </div>
              </aside>
            </section>

            {dialogAction && (
              <RecruiterApplicationActionDialog
                action={dialogAction}
                candidateName={application.candidate.full_name}
                onClose={() => setDialogAction(null)}
                onConfirm={() => transition(dialogAction, true)}
              />
            )}
          </div>
        ) : null}
      </main>
    </div>
  )
}
