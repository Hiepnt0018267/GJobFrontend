import { AlertCircle, ArrowLeft, BriefcaseBusiness, CalendarClock, FileText, MapPin, MessageSquare, RefreshCw, Undo2 } from 'lucide-react'
import { useCallback, useMemo, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import CandidateApplicationStatusBadge from '../../components/candidate/CandidateApplicationStatusBadge'
import CandidateWithdrawDialog from '../../components/candidate/CandidateWithdrawDialog'
import QueryFetchFeedback from '../../components/feedback/QueryFetchFeedback'
import { useDataRefreshVersion } from '../../hooks/useDataRefreshVersion'
import { usePaginatedQuery } from '../../hooks/usePaginatedQuery'
import { applicationService } from '../../services/applicationService'
import { connectService } from '../../services/connectService'
import type { CandidateApplicationDetail } from '../../types/application'
import { cvFileTypeLabel, formatFileSize, isBuilderCV } from '../../types/cv'
import { candidateApplicationErrorMessage } from '../../utils/apiError'
import { canWithdrawApplication } from '../../utils/applicationDisplay'
import { openConnectTabAsync } from '../../utils/connectEvents'
import { formatJobTimestamp, workModeLabel } from '../../utils/jobDisplay'

const getReturnPath = (state: unknown) => typeof state === 'object' && state !== null && 'returnTo' in state && typeof state.returnTo === 'string' && state.returnTo.startsWith('/candidate/applications') ? state.returnTo : '/candidate/applications'

export default function CandidateApplicationDetailPage() {
  const { id = '' } = useParams()
  const location = useLocation()
  const refreshVersion = useDataRefreshVersion()
  const [isWithdrawDialogOpen, setIsWithdrawDialogOpen] = useState(false)
  const [openingConnect, setOpeningConnect] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)
  const returnTo = useMemo(() => getReturnPath(location.state), [location.state])
  const { data: application, error, isFetching, isInitialLoading, refetch, replaceData } = usePaginatedQuery<CandidateApplicationDetail>({ queryKey: id, refreshKey: refreshVersion, fetcher: useCallback((signal) => id ? applicationService.getApplicationById(id, signal) : Promise.reject(new Error('Missing application id')), [id]) })
  const errorMessage = error ? candidateApplicationErrorMessage(error, 'detail') : null
  const withdraw = async () => { if (!application) return; replaceData(await applicationService.withdrawApplication(application.id)); setNotice('Đơn ứng tuyển của bạn đã được rút.') }
  const openConnect = async () => {
    if (!application || openingConnect) return
    setOpeningConnect(true)
    try {
      await openConnectTabAsync(async () => {
        const conv = await connectService.openFromApplication(application.id)
        return {
          path: `/candidate/connect?conversation=${encodeURIComponent(conv.id)}`,
          result: conv,
        }
      })
    } catch {
      setNotice('Không thể mở GJob Connect lúc này. Vui lòng thử lại.')
    } finally {
      setOpeningConnect(false)
    }
  }

  return <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8"><Link to={returnTo} className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-500 hover:text-[#49BBBD]"><ArrowLeft size={16} aria-hidden="true" />Đơn ứng tuyển của tôi</Link>{isInitialLoading ? <div className="mt-6 space-y-6" aria-busy="true"><div className="h-36 animate-pulse rounded-2xl bg-slate-200" /><div className="h-52 animate-pulse rounded-2xl bg-slate-200" /></div> : !application ? <section role="alert" className="mt-6 rounded-2xl bg-white px-6 py-14 text-center shadow-sm ring-1 ring-slate-200"><AlertCircle className="mx-auto text-red-600" size={34} /><h1 className="mt-4 text-xl font-bold text-slate-950">Không thể tải chi tiết đơn ứng tuyển.</h1><p className="mt-2 text-sm text-slate-500">{errorMessage}</p><button type="button" onClick={refetch} className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#49BBBD] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#49BBBD]/90 active:bg-[#49BBBD]/80"><RefreshCw size={16} />Thử lại</button></section> : <div className="mt-6 space-y-6"><header className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200 sm:p-6"><div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-start"><div><div className="flex flex-wrap items-center gap-3"><h1 className="text-2xl font-bold tracking-tight text-slate-950">Đơn ứng tuyển</h1><CandidateApplicationStatusBadge status={application.status} /></div><p className="mt-2 text-sm leading-6 text-slate-600">Theo dõi công việc và CV đang liên kết với đơn này.</p></div><div className="flex shrink-0 flex-wrap items-center gap-2.5"><button type="button" disabled={openingConnect} onClick={() => void openConnect()} className="inline-flex items-center gap-2 rounded-xl bg-[#49BBBD] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#3aa5a7] disabled:opacity-60"><MessageSquare size={16} />{openingConnect ? 'Đang mở Connect…' : 'Nhắn tin qua GJob Connect'}</button>{canWithdrawApplication(application.status) && <button type="button" onClick={() => setIsWithdrawDialogOpen(true)} className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-red-200 px-4 py-2.5 text-sm font-semibold text-red-700 hover:bg-red-50"><Undo2 size={16} />Rút đơn ứng tuyển</button>}</div></div><div className="mt-5 flex flex-wrap gap-x-6 gap-y-2 border-t border-slate-100 pt-4 text-sm text-slate-500"><span className="inline-flex items-center gap-1.5"><CalendarClock size={16} />Nộp {formatJobTimestamp(application.created_at)}</span><span>Cập nhật {formatJobTimestamp(application.updated_at)}</span></div></header>{notice && <p role="status" className="rounded-xl bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">{notice}</p>}<QueryFetchFeedback isFetching={isFetching} errorMessage={errorMessage} onRetry={refetch} /><section className="grid gap-5 lg:grid-cols-2"><article className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200 sm:p-6"><span className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-50 text-[#49BBBD]"><BriefcaseBusiness size={21} /></span><h2 className="mt-5 text-lg font-bold text-slate-950">Công việc</h2><h3 className="mt-3 break-words text-xl font-bold text-slate-950">{application.job.title}</h3><p className="mt-1 text-sm font-semibold text-[#49BBBD]">{application.job.company_name}</p><div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm text-slate-600"><span className="inline-flex items-center gap-1.5"><MapPin size={15} className="text-slate-400" />{application.job.location || 'Chưa cập nhật địa điểm'}</span><span>{workModeLabel(application.job.work_mode)}</span></div><Link to={`/jobs/${application.job_id}`} className="mt-6 inline-flex text-sm font-semibold text-[#49BBBD] hover:text-[#49BBBD]">Xem công việc</Link></article><article className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200 sm:p-6"><span className="flex h-11 w-11 items-center justify-center rounded-xl bg-violet-50 text-violet-700"><FileText size={21} /></span><h2 className="mt-5 text-lg font-bold text-slate-950">CV đã sử dụng</h2><h3 className="mt-3 break-words text-xl font-bold text-slate-950">{application.cv.title}</h3><p className="mt-1 text-sm text-slate-600">{isBuilderCV(application.cv) ? `Mẫu: ${application.cv.template.name}` : `CV tải lên · ${cvFileTypeLabel(application.cv.mime_type)} · ${formatFileSize(application.cv.file_size)}`}</p><p className="mt-4 text-sm leading-6 text-slate-500">CV hiển thị là phiên bản hiện tại trong hồ sơ của bạn.</p><Link to={`/candidate/cvs/${application.cv_id}`} className="mt-6 inline-flex text-sm font-semibold text-[#49BBBD] hover:text-[#49BBBD]">Xem CV</Link></article></section>{isWithdrawDialogOpen && <CandidateWithdrawDialog jobTitle={application.job.title} onClose={() => setIsWithdrawDialogOpen(false)} onConfirm={withdraw} />}</div>}</main>
}
