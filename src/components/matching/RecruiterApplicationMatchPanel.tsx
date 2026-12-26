import { AlertCircle, Loader2, ScanSearch } from 'lucide-react'
import { useCallback, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useMatchRequest } from '../../hooks/useMatchRequest'
import { matchingService } from '../../services/matchingService'
import { matchErrorMessage } from '../../utils/matchingError'
import { isFeatureNotIncludedError } from '../../utils/apiError'
import MatchResultPanel from './MatchResultPanel'

type Props = {
  applicationId: string
  candidateName: string
  jobTitle: string
  entitled: boolean
  entitlementLoading: boolean
  onEntitlementDenied: () => void
}

export default function RecruiterApplicationMatchPanel({
  applicationId,
  candidateName,
  jobTitle,
  entitled,
  entitlementLoading,
  onEntitlementDenied,
}: Props) {
  const request = useCallback(
    (signal: AbortSignal) => matchingService.matchRecruiterApplication(applicationId, signal),
    [applicationId],
  )
  const { result, error, isFetching, run } = useMatchRequest(applicationId, request)
  const normalizedError = error ? matchErrorMessage(error, 'recruiter') : null
  const staleEntitlement = isFeatureNotIncludedError(error, 'DETAILED_CV_JD_MATCH')

  useEffect(() => {
    if (staleEntitlement) onEntitlementDenied()
  }, [onEntitlementDenied, staleEntitlement])

  if (entitlementLoading) {
    return (
      <section
        aria-busy="true"
        className="h-20 animate-pulse rounded-2xl border border-slate-200/80 bg-white"
        aria-label="Đang kiểm tra quyền đối chiếu CV"
      />
    )
  }

  if (!entitled || staleEntitlement) {
    return (
      <section
        aria-labelledby="recruiter-match-title"
        className="rounded-2xl border border-slate-200/80 bg-white px-5 py-4 shadow-2xs"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-400">
              <ScanSearch size={18} aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h2 id="recruiter-match-title" className="text-sm font-bold text-slate-900">
                Đối chiếu CV và công việc
              </h2>
              <p className="text-xs text-slate-500">
                Phân tích chi tiết CV–JD không có trong gói hiện tại của bạn.
              </p>
            </div>
          </div>
          <Link
            to="/recruiter/plans"
            className="shrink-0 text-xs font-semibold text-[#2b8789] underline underline-offset-4 hover:text-[#49BBBD]"
          >
            Xem các gói dịch vụ
          </Link>
        </div>
      </section>
    )
  }

  return (
    <section
      aria-labelledby="recruiter-match-title"
      aria-busy={isFetching}
      className="rounded-2xl border border-slate-200/80 bg-white px-5 py-4 shadow-2xs"
    >
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#49BBBD]/12 text-[#2b8789]">
            <ScanSearch size={18} aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h2 id="recruiter-match-title" className="text-sm font-bold text-slate-950">
              Phân tích độ phù hợp CV – JD
            </h2>
            <p className="truncate text-xs text-slate-500">
              So khớp hồ sơ <span className="font-medium text-slate-700">{candidateName}</span> với{' '}
              <span className="font-medium text-slate-700">{jobTitle}</span>
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => void run()}
          disabled={isFetching}
          className="btn-press inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl border border-[#49BBBD]/40 bg-[#49BBBD]/10 px-4 py-2 text-xs font-semibold text-[#2b8789] transition-colors hover:bg-[#49BBBD] hover:text-white disabled:cursor-wait disabled:opacity-60"
        >
          {isFetching ? (
            <Loader2 size={15} className="animate-spin" aria-hidden="true" />
          ) : (
            <ScanSearch size={15} aria-hidden="true" />
          )}
          {isFetching ? 'Đang so khớp…' : result ? 'So khớp lại' : 'So khớp CV'}
        </button>
      </div>

      {normalizedError && (
        <div
          role="alert"
          className="motion-error mt-4 flex flex-col gap-3 rounded-xl bg-red-50 p-3.5 text-xs leading-5 text-red-700 ring-1 ring-red-100 sm:flex-row sm:items-center sm:justify-between"
        >
          <span className="flex items-start gap-2">
            <AlertCircle size={15} className="mt-0.5 shrink-0" aria-hidden="true" />
            {normalizedError.message}
          </span>
          <button
            type="button"
            onClick={() => void run()}
            disabled={isFetching}
            className="inline-flex shrink-0 items-center self-start rounded-lg px-2 font-semibold underline underline-offset-4 disabled:opacity-60 sm:self-auto"
          >
            Thử lại
          </button>
        </div>
      )}

      {result && !isFetching && (
        <p role="status" className="sr-only">
          So khớp CV ứng viên và công việc đã hoàn tất.
        </p>
      )}
      {result && (
        <MatchResultPanel
          baseline={result.baseline}
          semantic={result.semantic}
          computedAt={result.computed_at}
          isFetching={isFetching}
          onRetry={() => void run()}
        />
      )}
    </section>
  )
}
