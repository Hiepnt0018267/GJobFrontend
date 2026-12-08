import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  Eye,
  FileText,
  LayoutGrid,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import CVPreview from '../../components/cv/CVPreview'
import { CV_TEMPLATE_STYLE_LABELS } from '../../components/cv/cvTemplateStyles'
import { isSupportedCVTemplateLayout } from '../../components/cv/cvTemplateRegistry'
import { createSampleCVData } from '../../components/cv/sampleCVData'
import type { CVTemplateWizardCriteria } from '../../components/cv/CVTemplateRecommendWizard'
import { LucyBrandBadge, LucyMascot } from '../../components/brand/LucyMascot'
import { resolveApiAssetUrl } from '../../services/api'
import { cvService } from '../../services/cvService'
import { cvTemplateService } from '../../services/cvTemplateService'
import type {
  CVRecommendationPriority,
  CVTemplate,
  CVTemplateExperienceLevel,
  CVTemplateRecommendationItem,
  CVTemplateStyle,
} from '../../types/cv'

const STAGE_LABELS: Record<CVTemplateExperienceLevel, string> = {
  STUDENT: 'Đang học / Thực tập',
  FRESHER: 'Mới tốt nghiệp',
  JUNIOR: 'Đã có 1–3 năm đi làm',
  EXPERIENCED: 'Nhiều kinh nghiệm chuyên môn',
}

const PRIORITY_LABELS: Record<CVRecommendationPriority, string> = {
  ATS_FIRST: 'Ưu tiên ATS',
  BALANCED: 'Cân bằng',
  DESIGN_FIRST: 'Ưu tiên thiết kế',
}

type ResultsLocationState = {
  recommendations?: CVTemplateRecommendationItem[]
  criteria?: CVTemplateWizardCriteria
} | null

function parseCriteriaFromParams(params: URLSearchParams): CVTemplateWizardCriteria {
  const rawExp = params.get('experience_level')
  const experienceLevel: '' | CVTemplateExperienceLevel =
    rawExp === 'STUDENT' || rawExp === 'FRESHER' || rawExp === 'JUNIOR' || rawExp === 'EXPERIENCED'
      ? rawExp
      : ''
  const rawStyle = params.get('style')
  const style: '' | CVTemplateStyle =
    rawStyle === 'SIMPLE' || rawStyle === 'PROFESSIONAL' || rawStyle === 'IMPRESSIVE'
      ? rawStyle
      : ''
  const rawPriority = params.get('priority')
  const priority: CVRecommendationPriority =
    rawPriority === 'ATS_FIRST' || rawPriority === 'DESIGN_FIRST' ? rawPriority : 'BALANCED'

  return {
    experienceLevel,
    industry: params.get('industry') || '',
    industryLabel: null,
    position: params.get('position') || '',
    positionLabel: null,
    style,
    priority,
  }
}

export default function CandidateCVTemplateRecommendResultsPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const [searchParams] = useSearchParams()
  const state = location.state as ResultsLocationState

  const criteria = useMemo(
    () => state?.criteria ?? parseCriteriaFromParams(searchParams),
    [searchParams, state?.criteria],
  )

  const [recommendations, setRecommendations] = useState<CVTemplateRecommendationItem[]>(
    state?.recommendations ?? [],
  )
  const [templates, setTemplates] = useState<CVTemplate[]>([])
  const [loading, setLoading] = useState<boolean>(!state?.recommendations?.length)
  const [error, setError] = useState<string | null>(null)
  const [previewTemplate, setPreviewTemplate] = useState<CVTemplate | null>(null)

  const fetchRecommendations = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const response = await cvService.recommendTemplates({
        preference: {
          ...(criteria.position ? { target_position: criteria.position } : {}),
          ...(criteria.industry ? { industry: criteria.industry } : {}),
          ...(criteria.style ? { preferred_style: criteria.style } : {}),
          recommendation_priority: criteria.priority,
        },
        cv_context: {
          experience_count: 0,
          project_count: 0,
          skill_count: 0,
          content_density: 'SHORT',
          ...(criteria.experienceLevel ? { experience_level: criteria.experienceLevel } : {}),
          locale: 'vi',
        },
        limit: 4,
      })
      setRecommendations(response.recommendations)
    } catch {
      setError('Chưa thể tải danh sách mẫu CV đề xuất. Vui lòng thử lại.')
    } finally {
      setLoading(false)
    }
  }, [criteria])

  useEffect(() => {
    let cancelled = false
    cvTemplateService
      .getCVTemplates()
      .then((res) => {
        if (!cancelled) setTemplates(res.items)
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    if (state?.recommendations?.length) return
    void Promise.resolve().then(fetchRecommendations)
  }, [fetchRecommendations, state?.recommendations])

  useEffect(() => {
    if (!previewTemplate) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setPreviewTemplate(null)
    }
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', onKeyDown)
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [previewTemplate])

  const templateMap = useMemo(() => {
    const map = new Map<string, CVTemplate>()
    for (const tpl of templates) map.set(tpl.id, tpl)
    return map
  }, [templates])

  const handleUseTemplate = (templateId: string) => {
    navigate(`/candidate/cvs/create?templateId=${encodeURIComponent(templateId)}`)
  }

  return (
    <div className="min-h-screen bg-[#f8fafc] pb-20 pt-8 sm:pt-10">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Breadcrumb (same editorial style as CandidateCVTemplatesPage) */}
        <nav aria-label="Đường dẫn" className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-400">
          <Link to="/" className="transition-colors hover:text-[#15999B]">
            Trang chủ
          </Link>
          <span aria-hidden="true">/</span>
          <Link to="/candidate/cvs/ai-recommend" className="transition-colors hover:text-[#15999B]">
            Gợi ý mẫu CV bằng AI
          </Link>
          <span aria-hidden="true">/</span>
          <span className="font-semibold text-slate-700">Kết quả đề xuất</span>
        </nav>

        {/* Clean Editorial Heading (no boxed banner card) */}
        <header className="mt-4">
          <div className="flex items-end justify-between gap-6">
            <div className="min-w-0">
              <LucyBrandBadge size="sm" className="mb-2.5" />
              <h1 className="text-2xl font-extrabold tracking-tight text-slate-950 sm:text-4xl font-[Plus_Jakarta_Sans,sans-serif]">
                Mẫu CV được AI đề xuất{' '}
                <span className="text-[#49BBBD]">phù hợp với bạn</span>
              </h1>
              <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-500 sm:text-base">
                {loading
                  ? 'Đang tuyển chọn 4 mẫu CV tiếng Việt phù hợp với tiêu chí bạn đã chọn...'
                  : `Tuyển chọn ${recommendations.length} mẫu CV tiếng Việt khớp với trọng tâm bố cục, phong cách và ưu tiên ATS bạn đã thiết lập.`}
              </p>
            </div>
            <div className="hidden shrink-0 sm:flex sm:items-end sm:justify-center">
              <LucyMascot
                variant={loading ? 'sparkle' : 'confident'}
                size="lg"
                className="transition-opacity duration-300"
              />
            </div>
          </div>

          {/* Clean Pill Bar (criteria chips + quick actions) */}
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#49BBBD] px-4 py-2 text-xs font-bold text-white shadow-xs">
                <Sparkles size={14} aria-hidden="true" />
                <span>{PRIORITY_LABELS[criteria.priority]}</span>
              </span>
              {criteria.experienceLevel && (
                <span className="inline-flex items-center rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700">
                  {STAGE_LABELS[criteria.experienceLevel]}
                </span>
              )}
              {(criteria.industryLabel || criteria.industry) && (
                <span className="inline-flex items-center rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700">
                  {criteria.industryLabel || criteria.industry}
                </span>
              )}
              {(criteria.positionLabel || criteria.position) && (
                <span className="inline-flex items-center rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700">
                  {criteria.positionLabel || criteria.position}
                </span>
              )}
              {criteria.style && (
                <span className="inline-flex items-center rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700">
                  {CV_TEMPLATE_STYLE_LABELS[criteria.style]}
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Link
                to="/candidate/cvs/ai-recommend"
                className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition-colors hover:border-[#49BBBD] hover:text-[#15999B]"
              >
                <ArrowLeft size={14} aria-hidden="true" />
                <span>Chọn lại tiêu chí</span>
              </Link>
              <Link
                to="/candidate/cvs/templates/styles"
                className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition-colors hover:border-[#49BBBD] hover:text-[#15999B]"
              >
                <LayoutGrid size={14} aria-hidden="true" />
                <span>Tất cả mẫu</span>
              </Link>
            </div>
          </div>
        </header>

        {/* Count Sub-header Row */}
        <div className="mt-8 flex items-center justify-between text-sm">
          <p className="font-bold text-slate-700">
            {loading ? 'Đang tải mẫu CV...' : `${recommendations.length} mẫu CV phù hợp`}
          </p>
          <p className="text-xs font-medium text-slate-400">
            Đề xuất theo tiêu chí cá nhân hóa
          </p>
        </div>

        {/* Results Grid */}
        {loading ? (
          <div className="mt-4 grid gap-6 sm:grid-cols-2 xl:grid-cols-4" aria-busy="true">
            {Array.from({ length: 4 }).map((_, index) => (
              <div
                key={index}
                className="overflow-hidden rounded-2xl bg-slate-100/80 p-3 ring-1 ring-slate-200/70"
              >
                <div className="aspect-[210/297] w-full animate-pulse rounded-xl bg-slate-200" />
                <div className="mt-4 h-4 w-3/4 animate-pulse rounded bg-slate-200" />
                <div className="mt-2 h-3.5 w-1/2 animate-pulse rounded bg-slate-200/70" />
              </div>
            ))}
          </div>
        ) : error ? (
          <section
            role="alert"
            className="mt-6 rounded-2xl border border-red-200 bg-white p-8 text-center shadow-xs"
          >
            <AlertCircle className="mx-auto text-red-500" size={32} aria-hidden="true" />
            <p className="mt-3 text-base font-bold text-slate-900">{error}</p>
            <button
              type="button"
              onClick={() => void fetchRecommendations()}
              className="mt-4 inline-flex items-center gap-2 rounded-full bg-[#49BBBD] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#35A7A9] cursor-pointer"
            >
              <RefreshCw size={15} aria-hidden="true" />
              <span>Thử lại</span>
            </button>
          </section>
        ) : (
          <div className="mt-4 grid gap-6 sm:grid-cols-2 xl:grid-cols-4">
            {recommendations.map((item) => {
              const fullTemplate = templateMap.get(item.template_id)
              return (
                <article
                  key={item.template_id}
                  className="group flex flex-col overflow-hidden rounded-2xl bg-white p-3 shadow-xs ring-1 ring-slate-200/80 transition-all duration-300 hover:-translate-y-1 hover:ring-[#49BBBD] hover:shadow-xl"
                >
                  {/* Soft-framed Full A4 Live Preview Surface (matches CandidateCVTemplatesPage) */}
                  <div className="relative aspect-[210/297] w-full overflow-hidden rounded-xl bg-slate-100 ring-1 ring-slate-200/60">
                    <LiveA4CardPreview template={fullTemplate} fallbackUrl={item.thumbnail_url} name={item.name} />

                    {/* Top-left floating Teal pill badge */}
                    <span className="absolute left-3 top-3 z-10 inline-flex items-center gap-1 rounded-full bg-[#49BBBD] px-3 py-1 text-[11px] font-bold text-white shadow-md">
                      <Sparkles size={11} aria-hidden="true" />
                      <span>Đề xuất #{item.rank}</span>
                    </span>

                    {/* Hover quick actions overlay */}
                    <div className="absolute inset-x-0 bottom-0 z-10 flex items-center justify-center gap-2 bg-gradient-to-t from-slate-950/75 via-slate-950/35 to-transparent px-3 pb-3.5 pt-10 opacity-0 transition-opacity duration-200 group-hover:opacity-100">
                      <button
                        type="button"
                        disabled={!fullTemplate}
                        onClick={() => fullTemplate && setPreviewTemplate(fullTemplate)}
                        className="inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3.5 py-2 text-xs font-bold text-slate-900 shadow-sm hover:bg-white disabled:opacity-50 cursor-pointer"
                      >
                        <Eye size={14} aria-hidden="true" />
                        <span>Xem trước</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleUseTemplate(item.template_id)}
                        className="inline-flex items-center gap-1.5 rounded-full bg-[#49BBBD] px-3.5 py-2 text-xs font-bold text-white shadow-sm hover:bg-[#35A7A9] cursor-pointer"
                      >
                        <span>Dùng mẫu</span>
                        <ArrowRight size={13} aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  {/* Card Info */}
                  <div className="flex flex-1 flex-col px-1 pb-1 pt-3.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {item.ats_status === 'ATS_FRIENDLY' && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                          <ShieldCheck size={12} aria-hidden="true" />
                          <span>Thân thiện ATS</span>
                        </span>
                      )}
                      {item.ats_status === 'ATS_CAUTION' && (
                        <span className="inline-flex rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-bold text-amber-800">
                          ATS: Cần lưu ý
                        </span>
                      )}
                      {item.styles.slice(0, 2).map((style) => (
                        <span
                          key={style}
                          className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600"
                        >
                          {CV_TEMPLATE_STYLE_LABELS[style]}
                        </span>
                      ))}
                    </div>

                    <h2 className="mt-2 line-clamp-2 text-sm font-bold leading-5 text-slate-950">
                      {item.name}
                    </h2>

                    <p className="mt-1.5 line-clamp-2 text-xs leading-5 text-slate-500">
                      {item.reason}
                    </p>

                    <div className="mt-auto flex gap-2 pt-3.5">
                      <button
                        type="button"
                        disabled={!fullTemplate}
                        onClick={() => fullTemplate && setPreviewTemplate(fullTemplate)}
                        className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 transition-colors hover:border-[#49BBBD] hover:text-[#15999B] disabled:opacity-50 cursor-pointer"
                      >
                        <Eye size={14} aria-hidden="true" />
                        <span>Xem trước</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleUseTemplate(item.template_id)}
                        className="inline-flex flex-1 items-center justify-center gap-1 rounded-full bg-[#49BBBD] px-3 py-2 text-xs font-bold text-white transition-colors hover:bg-[#35A7A9] cursor-pointer"
                      >
                        <span>Dùng mẫu</span>
                        <ArrowRight size={13} aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </article>
              )
            })}
          </div>
        )}
      </div>

      {/* Full A4 Preview Dialog */}
      {previewTemplate &&
        createPortal(
          <div
            role="presentation"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) setPreviewTemplate(null)
            }}
            className="fixed inset-0 z-[110] flex items-center justify-center bg-slate-950/60 p-3 backdrop-blur-xs sm:p-6"
          >
            <section
              role="dialog"
              aria-modal="true"
              aria-labelledby="ai-result-preview-title"
              className="grid h-[min(88dvh,820px)] w-[min(94vw,1280px)] overflow-hidden rounded-3xl bg-white shadow-2xl ring-1 ring-white/20 xl:grid-cols-[minmax(0,1fr)_340px]"
            >
              <div className="flex min-h-0 min-w-0 flex-col">
                <header className="flex min-h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white px-5 py-3 sm:px-7">
                  <div className="min-w-0">
                    <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#49BBBD]">
                      Xem trước mẫu CV
                    </p>
                    <h2
                      id="ai-result-preview-title"
                      className="truncate text-lg font-bold text-slate-950 sm:text-xl"
                    >
                      {previewTemplate.name}
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => setPreviewTemplate(null)}
                    aria-label="Đóng bản xem trước"
                    className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-500 transition hover:bg-slate-200 hover:text-slate-900 xl:hidden"
                  >
                    <X size={20} />
                  </button>
                </header>
                <div className="min-h-0 flex-1 overflow-auto bg-slate-100 p-4 sm:p-8">
                  <div className="mx-auto w-[794px] max-w-none bg-white shadow-xl ring-1 ring-slate-300">
                    <CVPreview
                      cv={createSampleCVData(previewTemplate.id)}
                      template={previewTemplate}
                      presentation={{ locale: 'vi' }}
                      className="!max-w-none !shadow-none !ring-0"
                    />
                  </div>
                </div>
              </div>

              <aside className="relative flex min-h-0 flex-col border-t border-slate-200 bg-slate-50 xl:border-l xl:border-t-0">
                <button
                  type="button"
                  onClick={() => setPreviewTemplate(null)}
                  aria-label="Đóng bản xem trước"
                  className="absolute right-4 top-4 hidden h-10 w-10 items-center justify-center rounded-full bg-slate-200 text-slate-500 transition hover:bg-slate-300 hover:text-slate-900 xl:inline-flex"
                >
                  <X size={20} />
                </button>
                <div className="overflow-auto px-5 pb-5 pt-5 sm:px-7 xl:pt-8">
                  <h3 className="pr-10 text-lg font-bold text-[#117D7F]">Bắt đầu với mẫu này</h3>
                  <div className="mt-4 flex items-start gap-3 rounded-2xl border border-[#49BBBD]/70 bg-white p-4 shadow-2xs">
                    <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#49BBBD] text-white">
                      <Check size={13} strokeWidth={3} aria-hidden="true" />
                    </span>
                    <div>
                      <p className="text-sm font-bold text-slate-900">{previewTemplate.name}</p>
                      <p className="mt-1 text-xs leading-5 text-slate-600">
                        Mở trình tạo CV chuẩn A4 với mẫu này và chỉnh sửa trực tiếp nội dung của bạn.
                      </p>
                    </div>
                  </div>
                  <div className="mt-5 flex flex-wrap gap-2">
                    {previewTemplate.styles.map((style) => (
                      <span
                        key={style}
                        className="rounded-full bg-slate-200 px-3 py-1 text-xs font-semibold text-slate-700"
                      >
                        {CV_TEMPLATE_STYLE_LABELS[style]}
                      </span>
                    ))}
                    {previewTemplate.ats_status === 'ATS_FRIENDLY' && (
                      <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-800">
                        Thân thiện ATS
                      </span>
                    )}
                  </div>
                </div>
                <div className="mt-auto border-t border-slate-200 bg-white p-5 sm:px-7">
                  <button
                    type="button"
                    onClick={() => handleUseTemplate(previewTemplate.id)}
                    className="btn-press inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-[#49BBBD] px-5 py-3 text-sm font-bold text-white shadow-md transition-colors hover:bg-[#35A7A9] cursor-pointer"
                  >
                    <span>Dùng mẫu này tạo CV</span>
                    <ArrowRight size={17} aria-hidden="true" />
                  </button>
                </div>
              </aside>
            </section>
          </div>,
          document.body,
        )}
    </div>
  )
}

function LiveA4CardPreview({
  template,
  fallbackUrl,
  name,
}: {
  template?: CVTemplate
  fallbackUrl?: string | null
  name: string
}) {
  const hostRef = useRef<HTMLDivElement>(null)
  const [scale, setScale] = useState(0)
  const canLiveRender = Boolean(template && isSupportedCVTemplateLayout(template.layout_key))
  const resolvedImage = resolveApiAssetUrl(fallbackUrl)
  const sampleCV = useMemo(
    () => (template ? createSampleCVData(template.id) : null),
    [template],
  )

  useEffect(() => {
    if (!canLiveRender) return
    const host = hostRef.current
    if (!host) return
    const updateScale = () => {
      const width = host.getBoundingClientRect().width
      if (width > 0) setScale(width / 794)
    }
    updateScale()
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', updateScale)
      return () => window.removeEventListener('resize', updateScale)
    }
    const observer = new ResizeObserver(updateScale)
    observer.observe(host)
    return () => observer.disconnect()
  }, [canLiveRender])

  if (canLiveRender && template && sampleCV) {
    return (
      <div
        ref={hostRef}
        className="absolute inset-0 overflow-hidden bg-white"
        aria-label={`Bản xem trước của ${name}`}
      >
        {scale === 0 ? (
          <div className="flex h-full items-center justify-center bg-slate-100">
            <FileText className="text-slate-300" size={40} />
          </div>
        ) : (
          <div
            className="pointer-events-none absolute left-0 top-0 origin-top-left"
            style={{ width: 794, transform: `scale(${scale})` }}
          >
            <CVPreview
              cv={sampleCV}
              template={template}
              presentation={{ locale: 'vi' }}
              className="!max-w-none !shadow-none !ring-0"
            />
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="relative flex h-full w-full items-center justify-center bg-slate-100">
      <FileText className="text-slate-300" size={40} aria-hidden="true" />
      {resolvedImage && (
        <img
          src={resolvedImage}
          alt={name}
          loading="lazy"
          className="absolute inset-0 h-full w-full object-cover"
          onError={(event) => {
            event.currentTarget.style.display = 'none'
          }}
        />
      )}
    </div>
  )
}
