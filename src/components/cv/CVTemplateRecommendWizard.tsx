import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  BriefcaseBusiness,
  Check,
  Eye,
  GraduationCap,
  Layers,
  Palette,
  Search,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { cvService } from '../../services/cvService'
import { cvTemplateService } from '../../services/cvTemplateService'
import type {
  CVPresentationLocale,
  CVRecommendationPriority,
  CVTemplate,
  CVTemplateExperienceLevel,
  CVTemplateRecommendationItem,
  CVTemplateStyle,
  CVTemplateTaxonomy,
} from '../../types/cv'
import type { CVRecommendationContextSnapshot } from './cvRecommendationContext'
import CVTemplateThumbnail from './CVTemplateThumbnail'
import LucyAnalyzingCard from '../brand/LucyAnalyzingCard'
import { LucyBrandBadge, LucyMascot } from '../brand/LucyMascot'
import { TEMPLATE_WIZARD_TRANSITION_MS, waitRemainingTransition } from '../../utils/aiTransitionDelay'

export type WizardStep = 'intro' | 'stage' | 'position' | 'style' | 'summary' | 'results'

export type CVTemplateWizardCriteria = {
  experienceLevel: '' | CVTemplateExperienceLevel
  industry: string
  industryLabel: string | null
  position: string
  positionLabel: string | null
  style: '' | CVTemplateStyle
  priority: CVRecommendationPriority
}

const STEP_ORDER: WizardStep[] = ['stage', 'position', 'style', 'summary']

const styleOptions: Array<{ value: '' | CVTemplateStyle; label: string; description: string }> = [
  { value: '', label: 'Không ưu tiên phong cách', description: 'Để hệ thống đề xuất bố cục đa dạng theo ngành và mục tiêu ưu tiên.' },
  { value: 'SIMPLE', label: 'Đơn giản', description: 'Bố cục một cột tối giản, tập trung tối đa vào khả năng đọc nhanh.' },
  { value: 'PROFESSIONAL', label: 'Chuyên nghiệp', description: 'Bố cục phân tách tiêu chuẩn, sắc thái trung tính và mạch lạc.' },
  { value: 'IMPRESSIVE', label: 'Ấn tượng', description: 'Bố cục có điểm nhấn màu sắc và phân khu trực quan rõ rệt.' },
]

const styleLabels: Record<CVTemplateStyle, string> = {
  SIMPLE: 'Đơn giản',
  PROFESSIONAL: 'Chuyên nghiệp',
  IMPRESSIVE: 'Ấn tượng',
}

const priorityOptions: Array<{ value: CVRecommendationPriority; label: string; description: string }> = [
  { value: 'ATS_FIRST', label: 'Ưu tiên ATS', description: 'Ưu tiên mẫu có cấu trúc thân thiện với máy lọc hồ sơ tự động.' },
  { value: 'BALANCED', label: 'Cân bằng', description: 'Cân đối giữa cấu trúc dễ đọc chuẩn ATS và bố cục hài hòa.' },
  { value: 'DESIGN_FIRST', label: 'Ưu tiên thiết kế', description: 'Ưu tiên hình thức trình bày thị giác và phong cách đã chọn.' },
]

const priorityLabels: Record<CVRecommendationPriority, string> = {
  ATS_FIRST: 'Ưu tiên ATS',
  BALANCED: 'Cân bằng',
  DESIGN_FIRST: 'Ưu tiên thiết kế',
}

const stageOptions: Array<{
  value: CVTemplateExperienceLevel
  label: string
  description: string
  icon: typeof GraduationCap
}> = [
  {
    value: 'STUDENT',
    label: 'Đang học / Thực tập',
    description: 'Ưu tiên không gian trình bày Học vấn, Hoạt động và Kỹ năng nền tảng.',
    icon: BookOpen,
  },
  {
    value: 'FRESHER',
    label: 'Mới tốt nghiệp',
    description: 'Cân đối giữa Đồ án, Dự án thực hành, Học vấn và Kỹ năng chuyên môn.',
    icon: GraduationCap,
  },
  {
    value: 'JUNIOR',
    label: 'Đã có 1–3 năm đi làm',
    description: 'Đưa mục Kinh nghiệm làm việc và Dự án thực tế lên trọng tâm.',
    icon: BriefcaseBusiness,
  },
  {
    value: 'EXPERIENCED',
    label: 'Nhiều kinh nghiệm chuyên môn',
    description: 'Tối ưu diện tích cho chuỗi Kinh nghiệm làm việc và Kết quả công việc.',
    icon: Layers,
  },
]

const stageLabels: Record<CVTemplateExperienceLevel, string> = {
  STUDENT: 'Đang học / Thực tập',
  FRESHER: 'Mới tốt nghiệp',
  JUNIOR: 'Đã có 1–3 năm đi làm',
  EXPERIENCED: 'Nhiều kinh nghiệm chuyên môn',
}

export type CVTemplateRecommendWizardProps = {
  variant: 'standalone' | 'editor-modal'
  templates: CVTemplate[]
  locale?: CVPresentationLocale
  cvId?: string
  currentTemplateId?: string
  initialContext?: CVRecommendationContextSnapshot
  resultLimit?: number
  onPreview: (templateId: string) => void
  onSelect: (templateId: string) => void
  onComplete?: (payload: {
    recommendations: CVTemplateRecommendationItem[]
    criteria: CVTemplateWizardCriteria
  }) => void
  onClose?: () => void
  onSkipToLibrary?: () => void
}

export default function CVTemplateRecommendWizard({
  variant,
  templates,
  locale = 'vi',
  cvId,
  currentTemplateId,
  initialContext,
  resultLimit = 3,
  onPreview,
  onSelect,
  onComplete,
  onClose,
  onSkipToLibrary,
}: CVTemplateRecommendWizardProps) {
  const [step, setStep] = useState<WizardStep>(variant === 'standalone' ? 'intro' : 'stage')
  const [taxonomy, setTaxonomy] = useState<CVTemplateTaxonomy | null>(null)
  const [taxonomyError, setTaxonomyError] = useState(false)
  const [experienceLevel, setExperienceLevel] = useState<'' | CVTemplateExperienceLevel>(
    initialContext?.experience_level ?? '',
  )
  const [industry, setIndustry] = useState('')
  const [position, setPosition] = useState('')
  const [positionQuery, setPositionQuery] = useState('')
  const [style, setStyle] = useState<'' | CVTemplateStyle>('')
  const [priority, setPriority] = useState<CVRecommendationPriority>('BALANCED')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [results, setResults] = useState<CVTemplateRecommendationItem[] | null>(null)
  const requestController = useRef<AbortController | null>(null)

  useEffect(() => {
    let cancelled = false
    cvTemplateService
      .getCVTemplateTaxonomy()
      .then((value) => {
        if (!cancelled) setTaxonomy(value)
      })
      .catch(() => {
        if (!cancelled) setTaxonomyError(true)
      })
    return () => {
      cancelled = true
      requestController.current?.abort()
    }
  }, [])

  const allPositions = useMemo(() => {
    if (!taxonomy) return []
    const unique = new Map<string, { code: string; display_name: string; industryCode: string; industryName: string }>()
    for (const ind of taxonomy.industries) {
      if (industry && ind.code !== industry) continue
      for (const pos of ind.positions) {
        if (!unique.has(pos.code)) {
          unique.set(pos.code, {
            code: pos.code,
            display_name: pos.display_name,
            industryCode: ind.code,
            industryName: ind.display_name,
          })
        }
      }
    }
    return [...unique.values()].sort((a, b) => a.display_name.localeCompare(b.display_name, 'vi'))
  }, [industry, taxonomy])

  const filteredPositions = useMemo(() => {
    const q = positionQuery.trim().toLocaleLowerCase('vi')
    if (!q) return allPositions
    return allPositions.filter(
      (item) =>
        item.display_name.toLocaleLowerCase('vi').includes(q) ||
        item.industryName.toLocaleLowerCase('vi').includes(q),
    )
  }, [allPositions, positionQuery])

  const selectedIndustryLabel = useMemo(() => {
    if (!industry || !taxonomy) return null
    return taxonomy.industries.find((item) => item.code === industry)?.display_name ?? null
  }, [industry, taxonomy])

  const selectedPositionLabel = useMemo(() => {
    if (!position || !taxonomy) return null
    for (const ind of taxonomy.industries) {
      const found = ind.positions.find((p) => p.code === position)
      if (found) return found.display_name
    }
    return null
  }, [position, taxonomy])

  const progressIndex = STEP_ORDER.indexOf(step)
  const progressPercent =
    step === 'results' ? 100 : progressIndex >= 0 ? Math.round(((progressIndex + 1) / STEP_ORDER.length) * 100) : 0

  const cancelRecommendations = () => {
    requestController.current?.abort()
    requestController.current = null
    setLoading(false)
    setError(null)
  }

  const goBack = () => {
    if (loading) {
      cancelRecommendations()
      return
    }
    setError(null)
    if (step === 'stage') {
      if (variant === 'standalone') setStep('intro')
      else onClose?.()
      return
    }
    if (step === 'position') setStep('stage')
    else if (step === 'style') setStep('position')
    else if (step === 'summary') setStep('style')
    else if (step === 'results') {
      setResults(null)
      setStep('stage')
    }
  }

  const requestRecommendations = async () => {
    setLoading(true)
    setError(null)
    requestController.current?.abort()
    const controller = new AbortController()
    requestController.current = controller
    const startedAt = Date.now()
    try {
      const baseContext = initialContext ?? {
        experience_count: 0,
        project_count: 0,
        skill_count: 0,
        content_density: 'SHORT' as const,
        experience_level: 'STUDENT' as CVTemplateExperienceLevel,
      }
      const response = await cvService.recommendTemplates(
        {
          ...(cvId ? { cv_id: cvId } : {}),
          preference: {
            ...(position ? { target_position: position } : {}),
            ...(industry ? { industry } : {}),
            ...(style ? { preferred_style: style } : {}),
            recommendation_priority: priority,
          },
          cv_context: {
            experience_count: baseContext.experience_count,
            project_count: baseContext.project_count,
            skill_count: baseContext.skill_count,
            content_density: baseContext.content_density,
            ...(experienceLevel ? { experience_level: experienceLevel } : {}),
            locale,
            ...(currentTemplateId ? { current_template_id: currentTemplateId } : {}),
          },
          limit: resultLimit,
        },
        controller.signal,
      )
      await waitRemainingTransition(startedAt, TEMPLATE_WIZARD_TRANSITION_MS, controller.signal)
      if (controller.signal.aborted) return
      setResults(response.recommendations)
      if (onComplete) {
        onComplete({
          recommendations: response.recommendations,
          criteria: {
            experienceLevel,
            industry,
            industryLabel: selectedIndustryLabel,
            position,
            positionLabel: selectedPositionLabel,
            style,
            priority,
          },
        })
      } else {
        setStep('results')
      }
    } catch {
      if (!controller.signal.aborted) {
        setError('Chưa thể gợi ý mẫu lúc này. Hãy thử lại sau.')
      }
    } finally {
      if (requestController.current === controller) {
        requestController.current = null
        setLoading(false)
      }
    }
  }

  return (
    <section
      aria-label="Gợi ý mẫu CV phù hợp"
      className="relative w-full max-w-2xl overflow-hidden rounded-3xl bg-white shadow-[0_24px_64px_-20px_rgba(19,149,152,0.45)] ring-1 ring-white/40"
    >
      {/* Top Wizard Bar (hidden on Intro & Analyzing screens for clean centered focus) */}
      {step !== 'intro' && !(step === 'summary' && loading) && (
        <div className="px-6 pt-5 sm:px-8 sm:pt-6">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={goBack}
                aria-label="Quay lại bước trước"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#49BBBD]"
              >
                <ArrowLeft size={17} aria-hidden="true" />
              </button>
              <span className="text-sm font-bold text-slate-900">
                Gợi ý bố cục mẫu CV phù hợp
              </span>
            </div>

            {onClose && (
              <button
                type="button"
                onClick={onClose}
                aria-label="Đóng gợi ý mẫu"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-slate-500 transition-colors hover:bg-slate-200 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#49BBBD]"
              >
                <X size={16} aria-hidden="true" />
              </button>
            )}
          </div>

          {/* Progress Bar */}
          <div
            className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-slate-100"
            role="progressbar"
            aria-valuenow={progressPercent}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Tiến độ chọn tiêu chí mẫu CV"
          >
            <div
              className="h-full rounded-full bg-[#49BBBD] transition-all duration-300"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>
      )}

      {/* Body */}
      <div className="p-6 sm:p-8" aria-live="polite">
        {/* ── INTRO SCREEN ── */}
        {step === 'intro' && (
          <div className="flex flex-col items-center py-4 text-center sm:py-6">
            <div className="relative mb-5 flex flex-col items-center">
              <div className="relative flex h-32 w-32 items-end justify-center rounded-full bg-gradient-to-b from-teal-50/90 via-[#49BBBD]/12 to-teal-100/70 ring-1 ring-[#49BBBD]/25">
                <LucyMascot variant="confident" size="xl" className="-mb-1" />
              </div>
              <LucyBrandBadge size="sm" tone="solid" className="relative z-10 -mt-3 ring-2 ring-white" />
            </div>

            <h1 className="text-xl font-extrabold tracking-tight text-slate-950 sm:text-2xl font-[Plus_Jakarta_Sans,sans-serif]">
              Tìm bố cục mẫu CV phù hợp với bạn
            </h1>
            <p className="mt-2.5 max-w-md text-sm leading-6 text-slate-500">
              Trả lời nhanh 3 câu hỏi ngắn về trọng tâm nội dung và phong cách trình bày để GJob đề xuất các mẫu CV phù hợp.
            </p>

            <button
              type="button"
              onClick={() => setStep('stage')}
              className="btn-press mt-7 inline-flex items-center justify-center gap-2 rounded-full bg-[#49BBBD] px-7 py-3 text-sm font-bold text-white shadow-md transition-colors hover:bg-[#35A7A9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#49BBBD] focus-visible:ring-offset-2 cursor-pointer"
            >
              <span>Bắt đầu ngay</span>
              <ArrowRight size={16} aria-hidden="true" />
            </button>

            {onSkipToLibrary && (
              <button
                type="button"
                onClick={onSkipToLibrary}
                className="mt-4 text-xs font-semibold text-slate-500 transition-colors hover:text-slate-800 hover:underline cursor-pointer"
              >
                Tôi sẽ tự chọn trong thư viện
              </button>
            )}
          </div>
        )}

        {/* ── STEP 1: EXPERIENCE STAGE / LAYOUT FOCUS ── */}
        {step === 'stage' && (
          <div>
            <div className="text-center">
              <h2 className="text-lg font-bold text-[#15999B] sm:text-xl">
                Bạn muốn bố cục CV tập trung vào giai đoạn nào?
              </h2>
              <p className="mt-1 text-xs text-slate-500 sm:text-sm">
                Lựa chọn này chỉ giúp sắp xếp tỷ lệ các mục trình bày trên mẫu CV, không đánh giá hồ sơ của bạn.
              </p>
            </div>

            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              {stageOptions.map(({ value, label, description, icon: Icon }) => {
                const selected = experienceLevel === value
                return (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setExperienceLevel(value)}
                    className={`group flex flex-col items-start rounded-2xl border p-4 text-left transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#49BBBD] ${
                      selected
                        ? 'border-[#49BBBD] bg-[#49BBBD]/10 ring-1 ring-[#49BBBD]'
                        : 'border-slate-200 bg-white hover:border-[#49BBBD]/60 hover:bg-slate-50/60'
                    }`}
                  >
                    <div className="flex w-full items-center justify-between gap-2">
                      <span
                        className={`flex h-10 w-10 items-center justify-center rounded-xl transition-colors ${
                          selected
                            ? 'bg-[#49BBBD] text-white'
                            : 'bg-[#49BBBD]/12 text-[#15999B] group-hover:bg-[#49BBBD]/20'
                        }`}
                      >
                        <Icon size={20} aria-hidden="true" />
                      </span>
                      <span
                        className={`flex h-5 w-5 items-center justify-center rounded-full border ${
                          selected
                            ? 'border-[#49BBBD] bg-[#49BBBD] text-white'
                            : 'border-slate-300 bg-white'
                        }`}
                      >
                        {selected && <Check size={12} strokeWidth={3} aria-hidden="true" />}
                      </span>
                    </div>
                    <span className="mt-3 text-sm font-bold text-slate-900">{label}</span>
                    <span className="mt-1 text-xs leading-5 text-slate-500">{description}</span>
                  </button>
                )
              })}
            </div>

            <div className="mt-7 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => {
                  setExperienceLevel('')
                  setStep('position')
                }}
                className="text-xs font-semibold text-slate-500 transition-colors hover:text-slate-800 cursor-pointer"
              >
                Bỏ qua bước này
              </button>
              <button
                type="button"
                onClick={() => setStep('position')}
                className="btn-press inline-flex items-center gap-2 rounded-full bg-[#49BBBD] px-6 py-2.5 text-sm font-bold text-white shadow-sm transition-colors hover:bg-[#35A7A9] cursor-pointer"
              >
                <span>Tiếp tục</span>
                <ArrowRight size={16} aria-hidden="true" />
              </button>
            </div>
          </div>
        )}

        {/* ── STEP 2: INDUSTRY & TARGET POSITION ── */}
        {step === 'position' && (
          <div>
            <div className="text-center">
              <h2 className="text-lg font-bold text-slate-900 sm:text-xl">
                Vị trí mục tiêu &amp; Ngành nghề của bạn là gì?
              </h2>
              <p className="mt-1 text-xs text-slate-500 sm:text-sm">
                Chọn ngành nghề hoặc vị trí cụ thể để lọc các mẫu CV có cấu trúc sát nhất với lĩnh vực đó.
              </p>
            </div>

            {taxonomyError && (
              <p role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-xs text-red-700">
                Không tải được danh mục vị trí và ngành nghề. Bạn vẫn có thể tiếp tục sang bước tiếp theo.
              </p>
            )}

            {/* Industry quick pills */}
            {taxonomy && taxonomy.industries.length > 0 && (
              <div className="mt-5">
                <p className="mb-2 text-xs font-semibold text-slate-600">Ngành nghề</p>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    aria-pressed={industry === ''}
                    onClick={() => {
                      setIndustry('')
                      setPosition('')
                    }}
                    className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                      industry === ''
                        ? 'bg-[#15999B] text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    Tất cả ngành
                  </button>
                  {taxonomy.industries.map((ind) => (
                    <button
                      key={ind.code}
                      type="button"
                      aria-pressed={industry === ind.code}
                      onClick={() => {
                        setIndustry(ind.code)
                        setPosition('')
                      }}
                      className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                        industry === ind.code
                          ? 'bg-[#15999B] text-white'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {ind.display_name}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Searchable Position Radio List (TopCV Step 4 style) */}
            <div className="mt-4">
              <label className="relative block">
                <span className="sr-only">Tìm kiếm vị trí mục tiêu</span>
                <Search
                  size={16}
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={positionQuery}
                  onChange={(e) => setPositionQuery(e.target.value)}
                  placeholder="Tìm kiếm vị trí mục tiêu..."
                  className="w-full rounded-full border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm text-slate-800 placeholder-slate-400 focus:border-[#15999B] focus:outline-none focus:ring-1 focus:ring-[#15999B]"
                />
              </label>

              <div className="mt-3 max-h-56 space-y-2 overflow-y-auto pr-1">
                <button
                  type="button"
                  aria-pressed={position === ''}
                  onClick={() => setPosition('')}
                  className={`flex w-full items-center justify-between rounded-xl border px-4 py-2.5 text-left text-sm transition-colors cursor-pointer ${
                    position === ''
                      ? 'border-[#15999B] bg-teal-50/70 font-semibold text-[#117D7F]'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <span>Chưa xác định vị trí cụ thể</span>
                  <span
                    className={`flex h-4 w-4 items-center justify-center rounded-full border ${
                      position === '' ? 'border-[#15999B]' : 'border-slate-300'
                    }`}
                  >
                    {position === '' && <span className="h-2 w-2 rounded-full bg-[#15999B]" />}
                  </span>
                </button>

                {filteredPositions.map((item) => {
                  const selected = position === item.code
                  return (
                    <button
                      key={item.code}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => {
                        setPosition(item.code)
                        if (!industry) setIndustry(item.industryCode)
                      }}
                      className={`flex w-full items-center justify-between gap-3 rounded-xl border px-4 py-2.5 text-left text-sm transition-colors cursor-pointer ${
                        selected
                          ? 'border-[#15999B] bg-teal-50/70 font-semibold text-[#117D7F]'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <span className="min-w-0 truncate">
                        {item.display_name}
                        <span className="ml-2 text-xs font-normal text-slate-400">
                          · {item.industryName}
                        </span>
                      </span>
                      <span
                        className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                          selected ? 'border-[#15999B]' : 'border-slate-300'
                        }`}
                      >
                        {selected && <span className="h-2 w-2 rounded-full bg-[#15999B]" />}
                      </span>
                    </button>
                  )
                })}

                {taxonomy && filteredPositions.length === 0 && (
                  <p className="py-4 text-center text-xs text-slate-500">
                    Không tìm thấy vị trí khớp với &quot;{positionQuery}&quot;. Bạn có thể chọn &quot;Chưa xác định vị trí cụ thể&quot;.
                  </p>
                )}
              </div>
            </div>

            <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-4">
              <span className="text-xs text-slate-500">
                {selectedPositionLabel ? `Đã chọn: ${selectedPositionLabel}` : 'Đã chọn: Chưa xác định'}
              </span>
              <button
                type="button"
                onClick={() => setStep('style')}
                className="btn-press inline-flex items-center gap-2 rounded-full bg-[#49BBBD] px-6 py-2.5 text-sm font-bold text-white shadow-sm transition-colors hover:bg-[#35A7A9] cursor-pointer"
              >
                <span>Tiếp tục</span>
                <ArrowRight size={16} aria-hidden="true" />
              </button>
            </div>
          </div>
        )}

        {/* ── STEP 3: STYLE & ATS PRIORITY ── */}
        {step === 'style' && (
          <div>
            <div className="text-center">
              <h2 className="text-lg font-bold text-slate-900 sm:text-xl">
                Phong cách trình bày &amp; Mức độ ưu tiên
              </h2>
              <p className="mt-1 text-xs text-slate-500 sm:text-sm">
                Chọn hình thức hiển thị bạn mong muốn và trọng số giữa tính chuẩn ATS với thiết kế.
              </p>
            </div>

            <div className="mt-5">
              <p className="mb-2.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
                <Palette size={14} className="text-[#15999B]" aria-hidden="true" />
                <span>Phong cách</span>
              </p>
              <div className="grid gap-2.5 sm:grid-cols-2">
                {styleOptions.map((item) => {
                  const selected = style === item.value
                  return (
                    <button
                      key={item.value || 'ANY'}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => setStyle(item.value)}
                      className={`rounded-xl border p-3.5 text-left transition-all cursor-pointer ${
                        selected
                          ? 'border-[#49BBBD] bg-[#49BBBD]/10 ring-1 ring-[#49BBBD]'
                          : 'border-slate-200 bg-white hover:border-[#49BBBD]/60'
                      }`}
                    >
                      <span className="block text-sm font-bold text-slate-900">{item.label}</span>
                      <span className="mt-1 block text-xs leading-5 text-slate-500">{item.description}</span>
                    </button>
                  )
                })}
              </div>
            </div>

            <fieldset className="mt-5">
              <legend className="mb-2.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
                <ShieldCheck size={14} className="text-[#49BBBD]" aria-hidden="true" />
                <span>Ưu tiên ATS hay thiết kế?</span>
              </legend>
              <div className="grid gap-2.5 sm:grid-cols-3">
                {priorityOptions.map((item) => {
                  const selected = priority === item.value
                  return (
                    <button
                      key={item.value}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => setPriority(item.value)}
                      className={`rounded-xl border p-3 text-left transition-all cursor-pointer ${
                        selected
                          ? 'border-[#49BBBD] bg-[#49BBBD]/10 text-slate-900 ring-1 ring-[#49BBBD]'
                          : 'border-slate-200 bg-white text-slate-700 hover:border-[#49BBBD]/60'
                      }`}
                    >
                      <span className={`block text-xs font-bold ${selected ? 'text-[#117D7F]' : 'text-slate-900'}`}>
                        {item.label}
                      </span>
                      <span className="mt-1 block text-[11px] leading-4 text-slate-500">
                        {item.description}
                      </span>
                    </button>
                  )
                })}
              </div>
            </fieldset>

            <div className="mt-7 flex justify-end">
              <button
                type="button"
                onClick={() => setStep('summary')}
                className="btn-press inline-flex items-center gap-2 rounded-full bg-[#49BBBD] px-6 py-2.5 text-sm font-bold text-white shadow-sm transition-colors hover:bg-[#35A7A9] cursor-pointer"
              >
                <span>Tiếp tục</span>
                <ArrowRight size={16} aria-hidden="true" />
              </button>
            </div>
          </div>
        )}

        {/* ── STEP 4: SUMMARY CONFIRMATION / LUCY AI ANALYZING STATE ── */}
        {step === 'summary' && loading && (
          <div className="py-4 sm:py-6">
            <LucyAnalyzingCard
              title="Đang tổng hợp mẫu CV phù hợp với tiêu chí"
              description={`Hệ thống đang chọn lọc Top ${resultLimit} bố cục khớp với phong cách và ưu tiên bạn đã thiết lập.`}
              ariaLabel="Đang tổng hợp mẫu CV phù hợp"
              cvTitle={[selectedPositionLabel || selectedIndustryLabel, priorityLabels[priority]].filter(Boolean).join(' · ')}
              onCancel={cancelRecommendations}
              cancelLabel="Quay lại chỉnh tiêu chí"
            />
          </div>
        )}

        {step === 'summary' && !loading && (
          <div className="motion-page-candidate">
            <div className="text-center">
              <div className="mx-auto mb-3 flex flex-col items-center">
                <div className="flex h-24 w-24 items-end justify-center rounded-full bg-teal-50/90 ring-1 ring-teal-200/70">
                  <LucyMascot variant="sparkle" size="lg" className="-mb-0.5" />
                </div>
                <LucyBrandBadge size="xs" className="relative z-10 -mt-2.5 bg-white" />
              </div>
              <h2 className="text-lg font-extrabold text-slate-950 sm:text-xl font-[Plus_Jakarta_Sans,sans-serif]">
                Tiêu chí gợi ý mẫu CV đã sẵn sàng!
              </h2>
              <p className="mt-1 text-xs text-slate-500 sm:text-sm">
                Kiểm tra nhanh các tiêu chí bạn vừa chọn trước khi hệ thống đề xuất Top {resultLimit} mẫu CV phù hợp.
              </p>
            </div>

            <dl className="mt-6 divide-y divide-slate-100 rounded-2xl border border-slate-200/80 bg-slate-50/50 px-4 py-1 text-sm">
              <div className="flex flex-wrap items-center justify-between gap-2 py-3">
                <dt className="text-xs font-semibold text-slate-500">Trọng tâm bố cục</dt>
                <dd className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-slate-800 ring-1 ring-slate-200">
                  {experienceLevel ? stageLabels[experienceLevel] : 'Không giới hạn'}
                </dd>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 py-3">
                <dt className="text-xs font-semibold text-slate-500">Ngành nghề</dt>
                <dd className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-slate-800 ring-1 ring-slate-200">
                  {selectedIndustryLabel || 'Chưa xác định'}
                </dd>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 py-3">
                <dt className="text-xs font-semibold text-slate-500">Vị trí mục tiêu</dt>
                <dd className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-slate-800 ring-1 ring-slate-200">
                  {selectedPositionLabel || 'Chưa xác định'}
                </dd>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 py-3">
                <dt className="text-xs font-semibold text-slate-500">Phong cách &amp; Ưu tiên</dt>
                <dd className="flex flex-wrap gap-1.5">
                  <span className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-slate-800 ring-1 ring-slate-200">
                    {style ? styleLabels[style] : 'Không ưu tiên phong cách'}
                  </span>
                  <span className="rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-[#117D7F] ring-1 ring-teal-200">
                    {priorityLabels[priority]}
                  </span>
                </dd>
              </div>
            </dl>

            <p className="mt-4 rounded-xl bg-slate-50 px-3.5 py-2.5 text-[11px] leading-5 text-slate-500 ring-1 ring-slate-200/70">
              GJob chỉ gửi mã tiêu chí và số lượng mục (không gửi họ tên, email, số điện thoại hay nội dung CV) cho hệ thống gợi ý. Bạn toàn quyền xem trước và quyết định mẫu sử dụng.
            </p>

            {error && (
              <p role="alert" className="mt-3 rounded-xl bg-red-50 p-3 text-xs text-red-700">
                {error}
              </p>
            )}

            <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-between">
              <button
                type="button"
                onClick={() => setStep('stage')}
                className="rounded-full px-4 py-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                Chỉnh lại tiêu chí
              </button>
              <button
                type="button"
                onClick={() => void requestRecommendations()}
                className="btn-press inline-flex items-center justify-center gap-2 rounded-full bg-[#49BBBD] px-6 py-3 text-sm font-bold text-white shadow-md transition-colors hover:bg-[#35A7A9] cursor-pointer"
              >
                <Sparkles size={16} aria-hidden="true" />
                <span>Khám phá ngay mẫu CV phù hợp</span>
                <ArrowRight size={16} aria-hidden="true" />
              </button>
            </div>
          </div>
        )}

        {/* ── RESULTS SCREEN (Top 3 templates) ── */}
        {step === 'results' && results && (
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-lg font-extrabold text-slate-950 font-[Plus_Jakarta_Sans,sans-serif]">
                  Mẫu CV đề xuất theo tiêu chí của bạn
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Xem trước bản đầy đủ trước khi chọn; hệ thống không tự lưu hay thay đổi CV hiện có.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setResults(null)
                  setStep('stage')
                }}
                className="inline-flex items-center gap-1 text-xs font-bold text-[#15999B] hover:text-[#117D7F] cursor-pointer"
              >
                <ArrowLeft size={14} aria-hidden="true" />
                <span>Thử lại với tiêu chí khác</span>
              </button>
            </div>

            <div className="mt-5 max-h-[60dvh] space-y-3 overflow-y-auto pr-1">
              {results.map((item) => {
                const template = templates.find((value) => value.id === item.template_id)
                return (
                  <article
                    key={item.template_id}
                    className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs transition-colors hover:border-teal-300"
                  >
                    <div className="flex gap-4">
                      <CVTemplateThumbnail
                        name={item.name}
                        url={item.thumbnail_url}
                        className="h-24 w-16 rounded-lg"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="text-sm font-bold text-slate-950 sm:text-base">
                            {item.rank}. {item.name}
                          </h3>
                          {item.is_current && (
                            <span className="shrink-0 rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-bold text-slate-600">
                              Đang dùng
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 text-xs text-slate-500">
                          {item.styles.map((value) => styleLabels[value]).join(' · ') || 'Đa phong cách'}
                        </p>
                        <span
                          className={`mt-2 inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                            item.ats_status === 'ATS_FRIENDLY'
                              ? 'bg-emerald-50 text-emerald-700'
                              : item.ats_status === 'ATS_CAUTION'
                                ? 'bg-amber-50 text-amber-800'
                                : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {item.ats_status === 'ATS_FRIENDLY'
                            ? 'Thân thiện ATS'
                            : item.ats_status === 'ATS_CAUTION'
                              ? 'ATS: Cần lưu ý'
                              : 'ATS: Chưa đánh giá'}
                        </span>
                      </div>
                    </div>

                    <p className="mt-3 text-xs leading-5 text-slate-600">{item.reason}</p>
                    <ul aria-label="Điểm phù hợp" className="mt-2 space-y-1 text-xs leading-5 text-slate-500">
                      {item.strengths.map((strength) => (
                        <li key={strength} className="flex gap-1.5">
                          <span aria-hidden="true" className="text-[#15999B]">•</span>
                          <span>{strength}</span>
                        </li>
                      ))}
                    </ul>

                    <div className="mt-4 flex gap-2.5">
                      <button
                        type="button"
                        disabled={!template}
                        onClick={() => onPreview(item.template_id)}
                        className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
                      >
                        <Eye size={14} aria-hidden="true" />
                        <span>Xem trước</span>
                      </button>
                      <button
                        type="button"
                        disabled={!template || item.is_current}
                        onClick={() => {
                          onSelect(item.template_id)
                          onClose?.()
                        }}
                        className="flex-1 rounded-xl bg-[#49BBBD] px-3 py-2 text-xs font-bold text-white transition-colors hover:bg-[#35A7A9] disabled:cursor-default disabled:opacity-50 cursor-pointer"
                      >
                        {item.is_current ? 'Đang sử dụng' : 'Chọn mẫu'}
                      </button>
                    </div>
                  </article>
                )
              })}
            </div>

            {onSkipToLibrary && (
              <div className="mt-4 border-t border-slate-100 pt-3 text-center">
                <button
                  type="button"
                  onClick={onSkipToLibrary}
                  className="text-xs font-semibold text-slate-500 hover:text-[#15999B] hover:underline cursor-pointer"
                >
                  Xem toàn bộ thư viện mẫu CV
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  )
}
