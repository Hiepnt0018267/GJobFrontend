import {
  AlertCircle,
  ArrowLeft,
  CalendarClock,
  FileText,
  LoaderCircle,
  Pencil,
  SlidersHorizontal,
  UsersRound,
} from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import AdminHeader from '../../components/admin/AdminHeader'
import AdminCVTemplateActions from '../../components/admin/cv-templates/AdminCVTemplateActions'
import {
  AdminCVTemplateATSBadge,
  AdminCVTemplateFeaturedBadge,
  AdminCVTemplateLayoutBadge,
  AdminCVTemplateStatusBadge,
} from '../../components/admin/cv-templates/AdminCVTemplateBadges'
import { useDataRefreshVersion } from '../../hooks/useDataRefreshVersion'
import { adminCVTemplateService } from '../../services/adminCVTemplateService'
import { resolveApiAssetUrl } from '../../services/api'
import type { AdminCVTemplate } from '../../types/adminCVTemplate'
import { adminCVTemplateErrorMessage } from '../../utils/apiError'

type LocationState = { returnTo?: string }

const formatDate = (value: string) =>
  new Intl.DateTimeFormat('vi-VN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value))

export default function AdminCVTemplateDetailPage() {
  const { id } = useParams()
  const location = useLocation()
  const refreshVersion = useDataRefreshVersion()
  const [template, setTemplate] = useState<AdminCVTemplate | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [retry, setRetry] = useState(0)
  const requestId = useRef(0)
  const returnTo = (location.state as LocationState | null)?.returnTo || '/admin/cv-templates'

  const load = useCallback(() => {
    if (!id) return
    const currentRequest = ++requestId.current
    void adminCVTemplateService
      .getAdminCVTemplate(id)
      .then((response) => {
        if (currentRequest !== requestId.current) return
        setTemplate(response)
        setError(null)
      })
      .catch((requestError) => {
        if (currentRequest === requestId.current) {
          setError(adminCVTemplateErrorMessage(requestError, 'detail'))
        }
      })
      .finally(() => {
        if (currentRequest === requestId.current) setLoading(false)
      })
  }, [id])

  useEffect(() => {
    load()
  }, [id, refreshVersion, retry, load])

  const changed = (
    updated: AdminCVTemplate,
    action: 'activate' | 'deactivate' | 'feature' | 'unfeature'
  ) => {
    setTemplate(updated)
    setNotice(
      action === 'deactivate'
        ? 'Đã ngừng hoạt động mẫu CV; các CV đã dùng mẫu này vẫn được giữ nguyên.'
        : action === 'activate'
          ? 'Mẫu CV đã được kích hoạt.'
          : action === 'feature'
            ? 'Đã đánh dấu mẫu CV nổi bật.'
            : 'Đã bỏ đánh dấu nổi bật.'
    )
  }

  return (
    <div className="min-h-screen bg-[#FAFBFD]">
      <AdminHeader />
      <main className="mx-auto max-w-6xl px-4 py-7 sm:px-6 lg:px-8">
        <Link
          to={returnTo}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-500 transition-colors hover:text-[#1C1C1C]"
        >
          <ArrowLeft size={16} />
          Quản lý mẫu CV
        </Link>

        {loading && (
          <div className="flex min-h-96 items-center justify-center">
            <LoaderCircle className="animate-spin text-[#1C1C1C]" />
          </div>
        )}

        {!loading && error && (
          <section
            role="alert"
            className="mt-5 rounded-2xl border border-slate-200/80 bg-white px-6 py-14 text-center shadow-2xs"
          >
            <AlertCircle className="mx-auto text-red-600" />
            <h1 className="mt-4 text-xl font-bold text-slate-950">Không thể mở mẫu CV</h1>
            <p className="mt-2 text-sm text-slate-600">{error}</p>
            <button
              type="button"
              onClick={() => setRetry((value) => value + 1)}
              className="btn-press mt-5 rounded-xl bg-[#1C1C1C] px-4 py-2.5 text-sm font-semibold text-white hover:bg-black"
            >
              Thử lại
            </button>
          </section>
        )}

        {!loading && template && (
          <>
            {notice && (
              <p
                role="status"
                className="mt-5 rounded-xl bg-black/[0.04] px-4 py-3 text-sm font-medium text-[#1C1C1C] ring-1 ring-black/[0.08]"
              >
                {notice}
              </p>
            )}

            {/* Clean SaaS White Header Card + 4-Metric KPI Strip */}
            <header className="mt-5 overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-2xs">
              <div className="p-6 sm:p-7">
                <div className="flex flex-col justify-between gap-5 md:flex-row md:items-start">
                  <div className="flex min-w-0 items-start gap-5">
                    <div className="relative flex h-24 w-20 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200/80 bg-slate-50 shadow-2xs">
                      <FileText className="absolute text-slate-300" size={28} />
                      {template.thumbnail_url && (
                        <img
                          src={resolveApiAssetUrl(template.thumbnail_url)}
                          alt=""
                          className="relative h-full w-full object-cover"
                          onError={(event) => {
                            event.currentTarget.style.display = 'none'
                          }}
                        />
                      )}
                    </div>

                    <div className="min-w-0">
                      <div className="flex flex-wrap gap-2">
                        <AdminCVTemplateLayoutBadge layoutKey={template.layout_key} />
                        <AdminCVTemplateStatusBadge active={template.is_active} />
                        <AdminCVTemplateFeaturedBadge featured={template.is_featured} />
                        <AdminCVTemplateATSBadge status={template.ats_status} />
                      </div>
                      <h1 className="mt-2.5 break-words text-2xl font-bold tracking-tight text-[#1C1C1C] sm:text-[28px]">
                        {template.name}
                      </h1>
                      <p className="mt-1.5 max-w-2xl text-sm leading-6 text-slate-500">
                        {template.description || 'Chưa có mô tả cho mẫu CV này.'}
                      </p>
                    </div>
                  </div>

                  <Link
                    to={`/admin/cv-templates/${template.id}/edit`}
                    className="btn-press inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[#1C1C1C] px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-black"
                  >
                    <Pencil size={15} />
                    Chỉnh sửa
                  </Link>
                </div>
              </div>

              {/* 4 Key Metrics Strip */}
              <dl className="grid grid-cols-2 divide-y divide-slate-100 border-t border-slate-100 bg-[#FAFBFD]/80 sm:grid-cols-4 sm:divide-x sm:divide-y-0">
                <div className="flex items-center gap-3 px-5 py-4">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-black/[0.05] text-[#1C1C1C]">
                    <SlidersHorizontal size={16} />
                  </span>
                  <div className="min-w-0">
                    <dt className="text-[11px] font-medium text-slate-400">Thứ tự hiển thị</dt>
                    <dd className="truncate text-sm font-bold text-slate-900">{template.sort_order}</dd>
                  </div>
                </div>

                <div className="flex items-center gap-3 px-5 py-4">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-black/[0.05] text-[#1C1C1C]">
                    <UsersRound size={16} />
                  </span>
                  <div className="min-w-0">
                    <dt className="text-[11px] font-medium text-slate-400">Đang sử dụng</dt>
                    <dd className="truncate text-sm font-bold text-slate-900">{template.usage_count} CV</dd>
                  </div>
                </div>

                <div className="flex items-center gap-3 px-5 py-4">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-black/[0.05] text-[#1C1C1C]">
                    <CalendarClock size={16} />
                  </span>
                  <div className="min-w-0">
                    <dt className="text-[11px] font-medium text-slate-400">Phiên bản ATS</dt>
                    <dd className="truncate text-sm font-semibold text-slate-900">{template.qualification_version}</dd>
                  </div>
                </div>

                <div className="flex items-center gap-3 px-5 py-4">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-black/[0.05] text-[#1C1C1C]">
                    <CalendarClock size={16} />
                  </span>
                  <div className="min-w-0">
                    <dt className="text-[11px] font-medium text-slate-400">Cập nhật lúc</dt>
                    <dd className="truncate text-sm font-semibold text-slate-900">{formatDate(template.updated_at)}</dd>
                  </div>
                </div>
              </dl>
            </header>

            <div className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
              <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-2xs sm:p-8">
                <h2 className="text-base font-bold text-slate-950 sm:text-lg">Chi tiết cấu hình mẫu</h2>
                <dl className="mt-4 divide-y divide-slate-100 text-sm">
                  <div className="flex items-center justify-between gap-4 py-3.5">
                    <dt className="text-slate-500">Layout key</dt>
                    <dd className="font-mono text-xs font-semibold text-slate-900">{template.layout_key}</dd>
                  </div>
                  <div className="flex items-center justify-between gap-4 py-3.5">
                    <dt className="text-slate-500">Trạng thái ATS</dt>
                    <dd className="font-semibold text-slate-900">{template.ats_status}</dd>
                  </div>
                  <div className="flex items-center justify-between gap-4 py-3.5">
                    <dt className="text-slate-500">Phiên bản đánh giá ATS</dt>
                    <dd className="font-semibold text-slate-900">{template.qualification_version}</dd>
                  </div>
                  <div className="flex items-center justify-between gap-4 py-3.5">
                    <dt className="text-slate-500">Cập nhật gần nhất</dt>
                    <dd className="font-semibold text-slate-900">{formatDate(template.updated_at)}</dd>
                  </div>
                </dl>
              </section>

              <aside className="rounded-2xl border border-slate-200/70 bg-[#F5F6FA] p-6 lg:sticky lg:top-24">
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">Thao tác mẫu CV</h2>
                <p className="mt-1.5 text-xs leading-5 text-slate-500">
                  Các thay đổi trạng thái có hiệu lực ngay sau khi xác nhận.
                </p>
                <div className="mt-4">
                  <AdminCVTemplateActions
                    template={template}
                    onUpdated={changed}
                    onConflict={(message) => {
                      setNotice(message)
                      load()
                    }}
                  />
                </div>
              </aside>
            </div>
          </>
        )}
      </main>
    </div>
  )
}
