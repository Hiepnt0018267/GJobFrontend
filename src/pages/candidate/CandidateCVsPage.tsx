import { AlertCircle, Eye, FilePlus2, FileText, Globe2, LoaderCircle, Pencil, RefreshCw, Star, Trash2, Upload } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import CVUploadDialog from '../../components/cv/CVUploadDialog'
import { useDataRefreshVersion } from '../../hooks/useDataRefreshVersion'
import { usePaginatedQuery } from '../../hooks/usePaginatedQuery'
import { useToast } from '../../hooks/useToast'
import { candidatePublicProfileService } from '../../services/candidatePublicProfileService'
import { cvService } from '../../services/cvService'
import { cvFileTypeLabel, cvSourceLabel, formatFileSize, isBuilderCV, type CV, type CVListItem, type CVListResponse } from '../../types/cv'
import { notifyDataRefresh } from '../../utils/dataRefresh'
import { cvExtractionError } from '../../utils/apiError'
import { runExtractionExclusive } from '../../utils/extractionOperation'
import { candidateCVReadinessMeta, getCandidateCVReadiness } from '../../utils/cvReadiness'

const formatDate = (value: string) => new Intl.DateTimeFormat('vi-VN', { dateStyle: 'medium' }).format(new Date(value))

export default function CandidateCVsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const refreshVersion = useDataRefreshVersion()
  const { success: toastSuccess, info: toastInfo, error: toastError } = useToast()
  const [busy, setBusy] = useState<string | null>(null)
  const [extractionBusy, setExtractionBusy] = useState<string | null>(null)
  const extractionLock = useRef(false)
  const [uploadOpenedManually, setUploadOpenedManually] = useState(false)
  const [publicCvId, setPublicCvId] = useState<string | null>(null)
  const uploadOpen = uploadOpenedManually || searchParams.get('upload') === '1'
  const { data, error, isInitialLoading, isFetching, refetch, replaceData } = usePaginatedQuery<CVListResponse>({ queryKey: 'candidate-cvs', refreshKey: refreshVersion, fetcher: useCallback(() => cvService.getCVs(), []) })
  const items = data?.items ?? []

  useEffect(() => {
    const controller = new AbortController()
    let active = true
    candidatePublicProfileService
      .getPublicProfile(controller.signal)
      .then((profile) => {
        if (!active) return
        setPublicCvId(profile.is_public ? profile.public_cv_id : null)
      })
      .catch(() => {
        if (active) setPublicCvId(null)
      })
    return () => {
      active = false
      controller.abort()
    }
  }, [refreshVersion])
  const replace = (updated: CV) => replaceData({ items: items.map((item) => item.id === updated.id ? updated : { ...item, is_default: updated.is_default }), total: data?.total ?? items.length })
  const effectiveReadiness = (cv: CVListItem) =>
    extractionBusy === cv.id && !isBuilderCV(cv) && cv.is_matchable !== true
      ? 'PROCESSING'
      : getCandidateCVReadiness(cv)

  const closeUpload = () => {
    setUploadOpenedManually(false)
    if (!searchParams.has('upload')) return
    const next = new URLSearchParams(searchParams)
    next.delete('upload')
    setSearchParams(next, { replace: true })
  }

  const processExtraction = (id: string, updateExisting = true) => runExtractionExclusive(extractionLock, async () => {
    if (extractionBusy !== null) return
    setExtractionBusy(id)
    if (updateExisting) {
      replaceData({
        items: items.map((item) => item.id === id ? { ...item, extraction_status: 'PROCESSING', extraction_error_code: null } : item),
        total: data?.total ?? items.length,
      })
    }
    try {
      const result = await cvService.triggerExtraction(id)
      if (result.status === 'SUCCEEDED') {
        toastSuccess('CV đã sẵn sàng để sử dụng.')
      } else {
        toastInfo('CV đang được hệ thống xử lý.')
      }
    } catch (err: unknown) {
      toastError(`CV vẫn được lưu an toàn. ${cvExtractionError(err).message}`)
    } finally {
      setExtractionBusy(null)
      refetch()
      notifyDataRefresh({ local: false })
    }
  })

  const upload = async (title: string, file: File) => {
    const created = await cvService.uploadCV(title, file)
    replaceData({
      items: [{ ...created, extraction_status: 'PROCESSING', extraction_error_code: null, is_matchable: false, is_verified: false }, ...items],
      total: items.length + 1,
    })
    toastInfo('CV đã được tải lên. Hệ thống đang xử lý dữ liệu để hỗ trợ so khớp.')
    notifyDataRefresh({ local: false })
    void processExtraction(created.id, false)
    return created
  }

  const setDefault = async (id: string) => {
    setBusy(id)
    try {
      replace(await cvService.setDefaultCV(id))
      toastSuccess('Đã đặt làm CV mặc định.')
      notifyDataRefresh({ local: false })
    } catch {
      toastError('Không thể đặt CV mặc định. Vui lòng thử lại.')
    } finally {
      setBusy(null)
    }
  }

  const remove = async (item: CVListItem) => {
    if (!window.confirm('Xóa CV này? Hành động này sẽ xóa tệp CV khỏi tài khoản của bạn.')) return
    setBusy(item.id)
    try {
      await cvService.deleteCV(item.id)
      toastSuccess('Đã xóa CV thành công.')
      refetch()
      notifyDataRefresh({ local: false })
    } catch {
      toastError('Không thể xóa CV vì CV này có thể đã được dùng để ứng tuyển.')
    } finally {
      setBusy(null)
    }
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-950">CV của tôi</h1>
            <p className="mt-2 text-sm text-slate-600">Tạo CV trên GJob hoặc tải lên CV PDF/DOCX có sẵn.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link to="/candidate/cvs/templates/styles" className="inline-flex items-center gap-2 rounded-lg bg-[#49BBBD] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#49BBBD]/90 active:bg-[#49BBBD]/80">
              <FilePlus2 size={16} />Tạo CV
            </Link>
            <button
              type="button"
              disabled={extractionBusy !== null}
              onClick={() => setUploadOpenedManually(true)}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-wait disabled:opacity-60"
            >
              {extractionBusy ? <LoaderCircle size={16} className="animate-spin" /> : <Upload size={16} />}
              {extractionBusy ? 'Đang xử lý CV' : 'Tải CV lên'}
            </button>
          </div>
        </header>

        {isInitialLoading && (
          <div className="mt-8 grid gap-4 md:grid-cols-2">
            {[0, 1].map((index) => <div key={index} className="h-48 animate-pulse rounded-2xl bg-slate-200" />)}
          </div>
        )}

        {Boolean(error) && data && (
          <div className="mt-5 flex items-center gap-3 rounded-xl bg-amber-50 p-3 text-sm text-amber-800">
            <AlertCircle size={17} />Không thể cập nhật danh sách CV mới nhất.
            <button type="button" onClick={refetch} className="font-semibold underline">Thử lại</button>
          </div>
        )}

        {!isInitialLoading && !data && (
          <div role="alert" className="mt-8 rounded-xl bg-red-50 p-4 text-sm text-red-700">
            Không thể tải danh sách CV. <button type="button" onClick={refetch} className="font-semibold underline">Thử lại</button>
          </div>
        )}

        {data && (
          <section className="mt-8">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900">CV của bạn</h2>
              {isFetching && <span className="text-xs text-slate-500">Đang cập nhật…</span>}
            </div>

            {items.length === 0 ? (
              <div className="mt-4 rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
                <FileText className="mx-auto text-[#49BBBD]" size={34} />
                <h3 className="mt-4 font-bold text-slate-900">Bạn chưa có CV nào.</h3>
                <p className="mx-auto mt-2 max-w-md text-sm text-slate-600">Bạn có thể tạo CV trực tiếp trên GJob hoặc tải lên CV có sẵn.</p>
              </div>
            ) : (
              <div className="mt-4 grid gap-4 md:grid-cols-2">
                {items.map((item) => (
                  <article key={item.id} className={`motion-card rounded-2xl bg-white p-5 ${item.is_default ? 'ring-2 ring-teal-200' : 'ring-1 ring-slate-200'}`}>
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="truncate font-bold text-slate-900">{item.title}</h3>
                          <span className="rounded-full bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-600">{cvSourceLabel(item)}</span>
                          {item.is_default && <span className="motion-badge-pop rounded-full bg-teal-50 px-2 py-1 text-xs font-semibold text-[#49BBBD]">Mặc định</span>}
                          {publicCvId === item.id && (
                            <Link
                              to="/candidate/profile#public-profile"
                              className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-1 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                            >
                              <Globe2 size={12} />
                              Đang công khai trên hồ sơ
                            </Link>
                          )}
                          {!isBuilderCV(item) && (() => {
                            const statusMeta = candidateCVReadinessMeta[effectiveReadiness(item)]
                            return <span className={`rounded-full px-2 py-1 text-xs font-semibold ${statusMeta.className}`}>{statusMeta.label}</span>
                          })()}
                        </div>
                        {isBuilderCV(item) ? (
                          <p className="mt-2 truncate text-xs text-slate-500">{item.template.name} · Cập nhật {formatDate(item.updated_at)}</p>
                        ) : (
                          <p className="mt-2 truncate text-xs text-slate-500" title={item.original_filename}>
                            {item.original_filename} · {cvFileTypeLabel(item.mime_type)} · {formatFileSize(item.file_size)}
                          </p>
                        )}
                      </div>
                      <FileText className="shrink-0 text-[#49BBBD]" />
                    </div>

                    <div className="mt-5 flex flex-wrap gap-2 border-t border-slate-100 pt-4">
                      <Link to={`/candidate/cvs/${item.id}`} className="inline-flex items-center gap-1 rounded-lg bg-teal-50 px-2.5 py-1.5 text-xs font-semibold text-[#49BBBD] hover:bg-teal-100">
                        <Eye size={14} />Xem
                      </Link>
                      {isBuilderCV(item) && (
                        <Link to={`/candidate/cvs/${item.id}/edit`} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700">
                          <Pencil size={14} />Chỉnh sửa
                        </Link>
                      )}
                      {!isBuilderCV(item) && effectiveReadiness(item) === 'NEEDS_RETRY' && (
                        <button type="button" disabled={extractionBusy !== null} onClick={() => void processExtraction(item.id)} aria-label={`Thử lại xử lý ${item.title}`} className="inline-flex min-h-11 items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-50 disabled:cursor-wait disabled:opacity-50">
                          <RefreshCw size={14} />{extractionBusy === item.id ? 'Đang thử lại…' : 'Thử lại'}
                        </button>
                      )}
                      {!item.is_default && (
                        <button disabled={busy === item.id} onClick={() => void setDefault(item.id)} className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-[#49BBBD] hover:bg-teal-50 disabled:opacity-50">
                          <Star size={14} />Đặt mặc định
                        </button>
                      )}
                      <button disabled={busy === item.id} onClick={() => void remove(item)} className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-red-600 disabled:opacity-50">
                        <Trash2 size={14} />Xóa
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        )}

        {uploadOpen && <CVUploadDialog onClose={closeUpload} onUpload={upload} />}
      </main>
    </div>
  )
}
