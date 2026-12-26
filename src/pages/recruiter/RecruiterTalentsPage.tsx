import { useEffect, useMemo, useRef, useState, type FormEvent, type KeyboardEvent } from 'react'
import { Link } from 'react-router-dom'
import axios from 'axios'
import {
  AlertCircle,
  Award,
  Briefcase,
  Building2,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Clock,
  FileText,
  GraduationCap,
  MapPin,
  Plus,
  RotateCcw,
  Search,
  SlidersHorizontal,
  UserSearch,
  X,
} from 'lucide-react'
import RecruiterTalentUpgradeGate from '../../components/recruiter/RecruiterTalentUpgradeGate'
import { VIETNAM_PROVINCES, foldVietnamese } from '../../constants/vietnamProvinces'
import { useDataRefreshVersion } from '../../hooks/useDataRefreshVersion'
import { recruiterTalentService } from '../../services/recruiterTalentService'
import { subscriptionService } from '../../services/subscriptionService'
import type {
  RecruiterTalentEducationPreview,
  RecruiterTalentListItem,
  RecruiterTalentListResponse,
  TalentExperienceBand,
  TalentSortBy,
} from '../../types/talent'
import { isFeatureNotIncludedError } from '../../utils/apiError'
import { hasRecruiterFeature } from '../../utils/subscription'
import { getViewedTalentIds } from '../../utils/viewedTalents'

const PAGE_SIZE = 10

const EXPERIENCE_BAND_OPTIONS: Array<{ value: TalentExperienceBand | ''; label: string }> = [
  { value: '', label: 'Tất cả' },
  { value: 'NO_EXPERIENCE', label: 'Chưa có KN' },
  { value: 'UNDER_1_YEAR', label: 'Dưới 1 năm' },
  { value: 'ONE_TO_THREE_YEARS', label: '1 – 3 năm' },
  { value: 'THREE_TO_FIVE_YEARS', label: '3 – 5 năm' },
  { value: 'OVER_FIVE_YEARS', label: 'Trên 5 năm' },
]

const QUICK_LOCATIONS = ['Hà Nội', 'TP. Hồ Chí Minh', 'Đà Nẵng']

const PRIORITY_SORT_OPTIONS: Array<{ value: TalentSortBy; label: string }> = [
  { value: 'updated_desc', label: 'Mới cập nhật' },
  { value: 'experience_desc', label: 'Có kinh nghiệm' },
]

function relativeUpdateLabel(isoDate: string): string {
  const diffMs = Date.now() - new Date(isoDate).getTime()
  const days = Math.floor(diffMs / 86_400_000)
  if (days <= 0) return 'Cập nhật: hôm nay'
  if (days === 1) return 'Cập nhật: hôm qua'
  if (days < 30) return `Cập nhật: ${days} ngày trước`
  const months = Math.floor(days / 30)
  return `Cập nhật: ${months} tháng trước`
}

function experienceBandLabel(band: TalentExperienceBand): string {
  return EXPERIENCE_BAND_OPTIONS.find((item) => item.value === band)?.label ?? band
}

function formatEducationSubtitle(edu: RecruiterTalentEducationPreview): string {
  const parts: string[] = []
  const field = edu.field_of_study?.trim()
  const degree = edu.degree?.trim()
  if (field) parts.push(field)
  if (degree && degree.toLowerCase() !== field?.toLowerCase()) parts.push(degree)
  return parts.join(' · ')
}

function TalentListSkeleton() {
  return (
    <div
      className="divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white"
      aria-busy="true"
      aria-label="Đang tải danh sách CV ứng viên"
    >
      {Array.from({ length: 4 }, (_, i) => (
        <div key={i} className="flex flex-col gap-5 p-6 md:flex-row">
          <div className="w-full space-y-2.5 md:w-56 md:shrink-0">
            <div className="h-5 w-3/4 animate-pulse rounded bg-slate-200" />
            <div className="h-3.5 w-1/2 animate-pulse rounded bg-slate-100" />
            <div className="h-3.5 w-4/5 animate-pulse rounded bg-slate-100" />
            <div className="h-3.5 w-2/3 animate-pulse rounded bg-slate-100" />
          </div>
          <div className="flex-1 space-y-3">
            <div className="h-4 w-1/3 animate-pulse rounded bg-slate-200" />
            <div className="h-3.5 w-5/6 animate-pulse rounded bg-slate-100" />
            <div className="h-3.5 w-2/3 animate-pulse rounded bg-slate-100" />
            <div className="flex gap-2 pt-1">
              <div className="h-6 w-20 animate-pulse rounded-full bg-slate-100" />
              <div className="h-6 w-20 animate-pulse rounded-full bg-slate-100" />
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}

function TalentCVRowCard({
  item,
  viewed,
}: {
  item: RecruiterTalentListItem
  viewed: boolean
}) {
  const detailPath = `/recruiter/talents/${item.candidate_id}`

  return (
    <article className="group flex flex-col gap-5 p-6 transition-colors hover:bg-slate-50/70 md:flex-row">
      {/* Left Identity Column */}
      <div className="w-full space-y-3 md:w-56 md:shrink-0 md:border-r md:border-slate-100 md:pr-5">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Link
              to={detailPath}
              className="text-base font-bold leading-snug text-slate-900 group-hover:underline"
            >
              {item.full_name}
            </Link>
            {viewed && (
              <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                Đã xem
              </span>
            )}
          </div>
          <p className="mt-1 text-xs text-slate-400">
            {item.public_cv_source_type === 'BUILDER' ? 'CV tạo trên GJob' : 'CV tải lên'}
          </p>
        </div>

        <ul className="space-y-2 text-[13px] text-slate-600">
          {item.headline && (
            <li className="flex items-start gap-2 font-semibold text-slate-800">
              <Briefcase size={14} className="mt-0.5 shrink-0 text-slate-400" />
              <span className="line-clamp-2">{item.headline}</span>
            </li>
          )}
          {item.location && (
            <li className="flex items-center gap-2">
              <MapPin size={14} className="shrink-0 text-slate-400" />
              <span className="truncate">{item.location}</span>
            </li>
          )}
          <li className="flex items-center gap-2 text-slate-500">
            <Clock size={14} className="shrink-0 text-slate-400" />
            <span>{relativeUpdateLabel(item.updated_at)}</span>
          </li>
        </ul>
      </div>

      {/* Right CV Summary Column */}
      <div className="flex min-w-0 flex-1 flex-col justify-between gap-4">
        <div className="space-y-3.5">
          {/* Kinh nghiệm */}
          {item.experience_highlights.length > 0 && (
            <div>
              <h3 className="text-[13px] font-bold text-slate-900">
                Kinh nghiệm
                {item.experience_duration_label && (
                  <span className="ml-1.5 font-medium text-slate-500">
                    ({item.experience_duration_label})
                  </span>
                )}
              </h3>
              <ul className="mt-1.5 space-y-1.5">
                {item.experience_highlights.map((exp, idx) => (
                  <li key={idx} className="flex items-start gap-2 text-[13px] text-slate-700">
                    <Briefcase size={14} className="mt-0.5 shrink-0 text-slate-400" />
                    <span className="min-w-0 leading-snug">
                      <strong className="font-semibold text-slate-900">{exp.position}</strong>
                      {exp.company_name && (
                        <span className="text-slate-600"> — {exp.company_name}</span>
                      )}
                      {exp.period && <span className="text-slate-400"> ({exp.period})</span>}
                    </span>
                  </li>
                ))}
              </ul>
              {item.experience_total_count > item.experience_highlights.length && (
                <Link
                  to={detailPath}
                  className="mt-1.5 inline-block text-xs font-semibold text-slate-700 underline decoration-slate-300 underline-offset-2 hover:text-black"
                >
                  Xem thêm...
                </Link>
              )}
            </div>
          )}

          {/* Học vấn */}
          {item.education_highlights.length > 0 && (
            <div>
              <h3 className="text-[13px] font-bold text-slate-900">Học vấn</h3>
              <ul className="mt-1.5 space-y-1.5">
                {item.education_highlights.map((edu, idx) => {
                  const subtitle = formatEducationSubtitle(edu)
                  return (
                    <li key={idx} className="flex items-start gap-2 text-[13px] text-slate-700">
                      <GraduationCap size={15} className="mt-0.5 shrink-0 text-slate-400" />
                      <span className="leading-snug">
                        {subtitle ? `${subtitle} – ` : ''}
                        <strong className="font-semibold text-slate-900">{edu.school_name}</strong>
                      </span>
                    </li>
                  )
                })}
              </ul>
            </div>
          )}

          {/* Mục tiêu sự nghiệp */}
          {item.career_objective && (
            <div>
              <h3 className="text-[13px] font-bold text-slate-900">Mục tiêu sự nghiệp</h3>
              <p className="mt-1 line-clamp-2 text-[13px] leading-relaxed text-slate-600">
                {item.career_objective}
              </p>
              {item.career_objective.length > 140 && (
                <Link
                  to={detailPath}
                  className="mt-1 inline-block text-xs font-semibold text-slate-700 underline decoration-slate-300 underline-offset-2 hover:text-black"
                >
                  Xem thêm...
                </Link>
              )}
            </div>
          )}

          {/* Kỹ năng từ CV */}
          {item.skills.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-0.5">
              {item.skills.slice(0, 8).map((skill) => (
                <span
                  key={skill}
                  className="rounded-full border border-slate-200 bg-slate-50/70 px-2.5 py-1 text-xs font-medium text-slate-700"
                >
                  {skill}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Bottom Row */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3.5">
          <span className="inline-flex min-w-0 items-center gap-1.5 text-[13px] font-medium text-slate-600">
            <FileText size={14} className="shrink-0 text-slate-400" />
            <span className="truncate">{item.public_cv_title}</span>
          </span>

          <Link
            to={detailPath}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[#49BBBD] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#35A7A9]"
          >
            Xem CV & Hồ sơ
          </Link>
        </div>
      </div>
    </article>
  )
}

function MultiTagInput({
  id,
  label,
  placeholder,
  tags,
  onAdd,
  onRemove,
  tone = 'dark',
}: {
  id: string
  label: string
  placeholder: string
  tags: string[]
  onAdd: (value: string) => void
  onRemove: (value: string) => void
  tone?: 'dark' | 'danger'
}) {
  const [draft, setDraft] = useState('')

  const commit = () => {
    const parts = draft
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
    parts.forEach(onAdd)
    setDraft('')
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter' || event.key === ',') {
      event.preventDefault()
      commit()
    }
  }

  return (
    <div>
      <label htmlFor={id} className="block text-[13px] font-semibold text-slate-700">
        {label}
      </label>
      <div className="mt-1.5 flex gap-1.5">
        <input
          id={id}
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-[13px] text-slate-800 outline-none focus:border-[#49BBBD]"
        />
        <button
          type="button"
          onClick={commit}
          disabled={!draft.trim()}
          aria-label={`Thêm ${label}`}
          className="inline-flex shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 px-3 text-slate-700 hover:bg-slate-100 disabled:opacity-40"
        >
          <Plus size={14} />
        </button>
      </div>
      {tags.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {tags.map((tag) => (
            <span
              key={tag}
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                tone === 'dark'
                  ? 'bg-[#49BBBD] text-white'
                  : 'border border-rose-200 bg-rose-50 text-rose-800'
              }`}
            >
              {tone === 'danger' ? `− ${tag}` : tag}
              <button
                type="button"
                onClick={() => onRemove(tag)}
                aria-label={`Xóa ${tag}`}
                className="rounded-full p-0.5 hover:opacity-75"
              >
                <X size={11} />
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  )
}

export default function RecruiterTalentsPage() {
  const refreshVersion = useDataRefreshVersion()

  const [entitlementState, setEntitlementState] = useState<'loading' | 'allowed' | 'blocked'>(
    'loading',
  )
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false)
  const [advancedOpen, setAdvancedOpen] = useState(false)
  const [provinceMenuOpen, setProvinceMenuOpen] = useState(false)
  const [provinceFilterText, setProvinceFilterText] = useState('')
  const provincePopoverRef = useRef<HTMLDivElement | null>(null)
  const [viewedIds] = useState<Set<string>>(() => getViewedTalentIds())

  // Clean 6-field + collapsible advanced filter state
  const [searchInput, setSearchInput] = useState('')
  const [appliedSearch, setAppliedSearch] = useState('')
  const [experienceBand, setExperienceBand] = useState<TalentExperienceBand | ''>('')
  const [skills, setSkills] = useState<string[]>([])
  const [locationInput, setLocationInput] = useState('')
  const [appliedLocation, setAppliedLocation] = useState('')
  const [educationInput, setEducationInput] = useState('')
  const [appliedEducation, setAppliedEducation] = useState('')
  const [langCertInput, setLangCertInput] = useState('')
  const [appliedLangCert, setAppliedLangCert] = useState('')
  const [companyInput, setCompanyInput] = useState('')
  const [appliedCompany, setAppliedCompany] = useState('')
  const [excludeKeywords, setExcludeKeywords] = useState<string[]>([])
  const [sortBy, setSortBy] = useState<TalentSortBy>('updated_desc')
  const [page, setPage] = useState(1)

  const [data, setData] = useState<RecruiterTalentListResponse | null>(null)
  const [loading, setLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    let active = true

    subscriptionService
      .getMyRecruiterSubscription(controller.signal)
      .then((sub) => {
        if (!active) return
        setEntitlementState(
          hasRecruiterFeature(sub, 'TALENT_SEARCH_CONNECT') ? 'allowed' : 'blocked',
        )
      })
      .catch((err) => {
        if (!active || axios.isCancel(err)) return
        setEntitlementState('allowed')
      })

    return () => {
      active = false
      controller.abort()
    }
  }, [refreshVersion])

  useEffect(() => {
    if (!provinceMenuOpen) return
    const handleOutside = (event: MouseEvent) => {
      if (
        provincePopoverRef.current &&
        !provincePopoverRef.current.contains(event.target as Node)
      ) {
        setProvinceMenuOpen(false)
      }
    }
    const handleKey = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') setProvinceMenuOpen(false)
    }
    document.addEventListener('mousedown', handleOutside)
    document.addEventListener('keydown', handleKey)
    return () => {
      document.removeEventListener('mousedown', handleOutside)
      document.removeEventListener('keydown', handleKey)
    }
  }, [provinceMenuOpen])

  const filteredProvinces = useMemo(() => {
    const q = foldVietnamese(provinceFilterText)
    if (!q) return VIETNAM_PROVINCES
    return VIETNAM_PROVINCES.filter((province) => foldVietnamese(province).includes(q))
  }, [provinceFilterText])

  const skillsKey = skills.join('|')
  const excludeKey = excludeKeywords.join('|')

  useEffect(() => {
    if (entitlementState !== 'allowed') return
    const controller = new AbortController()
    let active = true

    const activeSkills = skillsKey ? skillsKey.split('|') : []
    const activeExclude = excludeKey ? excludeKey.split('|') : []

    Promise.resolve()
      .then(() => {
        if (active) {
          setLoading(true)
          setErrorMsg(null)
        }
        return recruiterTalentService.listTalents(
          {
            search: appliedSearch || undefined,
            experience_band: experienceBand || undefined,
            skills: activeSkills.length > 0 ? activeSkills : undefined,
            location: appliedLocation || undefined,
            education: appliedEducation || undefined,
            language_or_cert: appliedLangCert || undefined,
            company: appliedCompany || undefined,
            exclude_keywords: activeExclude.length > 0 ? activeExclude : undefined,
            sort_by: sortBy,
            page,
            page_size: PAGE_SIZE,
          },
          controller.signal,
        )
      })
      .then((res) => {
        if (!active) return
        setData(res)
      })
      .catch((err) => {
        if (!active || axios.isCancel(err)) return
        if (isFeatureNotIncludedError(err, 'TALENT_SEARCH_CONNECT')) {
          setEntitlementState('blocked')
          return
        }
        setErrorMsg('Không thể tải danh sách CV ứng viên công khai. Vui lòng thử lại.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
      controller.abort()
    }
  }, [
    entitlementState,
    appliedSearch,
    experienceBand,
    skillsKey,
    appliedLocation,
    appliedEducation,
    appliedLangCert,
    appliedCompany,
    excludeKey,
    sortBy,
    page,
    refreshVersion,
  ])

  const addTag = (
    setter: React.Dispatch<React.SetStateAction<string[]>>,
    raw: string,
  ) => {
    const cleaned = raw.trim().slice(0, 64)
    if (!cleaned) return
    setter((prev) => {
      if (prev.length >= 10) return prev
      if (prev.some((item) => item.toLowerCase() === cleaned.toLowerCase())) return prev
      return [...prev, cleaned]
    })
    setPage(1)
  }

  const removeTag = (
    setter: React.Dispatch<React.SetStateAction<string[]>>,
    target: string,
  ) => {
    setter((prev) => prev.filter((item) => item !== target))
    setPage(1)
  }

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    setAppliedSearch(searchInput.trim())
    setAppliedLocation(locationInput.trim())
    setAppliedEducation(educationInput.trim())
    setAppliedLangCert(langCertInput.trim())
    setAppliedCompany(companyInput.trim())
    setPage(1)
  }

  const resetFilters = () => {
    setSearchInput('')
    setAppliedSearch('')
    setExperienceBand('')
    setSkills([])
    setLocationInput('')
    setAppliedLocation('')
    setEducationInput('')
    setAppliedEducation('')
    setLangCertInput('')
    setAppliedLangCert('')
    setCompanyInput('')
    setAppliedCompany('')
    setExcludeKeywords([])
    setSortBy('updated_desc')
    setPage(1)
  }

  const activeChips = useMemo(() => {
    const list: Array<{ key: string; label: string; remove: () => void }> = []
    if (appliedSearch) {
      list.push({
        key: 'search',
        label: `Từ khóa: "${appliedSearch}"`,
        remove: () => {
          setSearchInput('')
          setAppliedSearch('')
          setPage(1)
        },
      })
    }
    if (experienceBand) {
      list.push({
        key: 'exp',
        label: `Kinh nghiệm: ${experienceBandLabel(experienceBand)}`,
        remove: () => {
          setExperienceBand('')
          setPage(1)
        },
      })
    }
    skills.forEach((sk) => {
      list.push({
        key: `skill-${sk}`,
        label: `Kỹ năng: ${sk}`,
        remove: () => removeTag(setSkills, sk),
      })
    })
    if (appliedLocation) {
      list.push({
        key: 'location',
        label: `Địa điểm: ${appliedLocation}`,
        remove: () => {
          setLocationInput('')
          setAppliedLocation('')
          setPage(1)
        },
      })
    }
    if (appliedEducation) {
      list.push({
        key: 'education',
        label: `Học vấn: ${appliedEducation}`,
        remove: () => {
          setEducationInput('')
          setAppliedEducation('')
          setPage(1)
        },
      })
    }
    if (appliedLangCert) {
      list.push({
        key: 'langCert',
        label: `Ngoại ngữ / CC: ${appliedLangCert}`,
        remove: () => {
          setLangCertInput('')
          setAppliedLangCert('')
          setPage(1)
        },
      })
    }
    if (appliedCompany) {
      list.push({
        key: 'company',
        label: `Công ty: ${appliedCompany}`,
        remove: () => {
          setCompanyInput('')
          setAppliedCompany('')
          setPage(1)
        },
      })
    }
    excludeKeywords.forEach((kw) => {
      list.push({
        key: `excl-${kw}`,
        label: `Loại trừ: ${kw}`,
        remove: () => removeTag(setExcludeKeywords, kw),
      })
    })
    return list
  }, [
    appliedSearch,
    experienceBand,
    skills,
    appliedLocation,
    appliedEducation,
    appliedLangCert,
    appliedCompany,
    excludeKeywords,
  ])

  if (entitlementState === 'loading') {
    return (
      <main className="mx-auto max-w-7xl px-4 py-7 sm:px-6 lg:px-8 space-y-6">
        <div className="h-14 w-72 animate-pulse rounded-xl bg-slate-200" />
        <div className="grid gap-6 lg:grid-cols-[19.5rem_minmax(0,1fr)]">
          <div className="h-[34rem] animate-pulse rounded-2xl bg-slate-100" />
          <TalentListSkeleton />
        </div>
      </main>
    )
  }

  if (entitlementState === 'blocked') {
    return (
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <RecruiterTalentUpgradeGate />
      </main>
    )
  }

  const advancedCount = (appliedCompany ? 1 : 0) + excludeKeywords.length

  return (
    <main className="mx-auto max-w-7xl px-4 py-7 sm:px-6 lg:px-8 space-y-6">
      {/* Clean Recruiter Center page header */}
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-[#1C1C1C]">Tìm CV ứng viên</h1>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" aria-hidden="true" />
              Gói PRO
            </span>
          </div>
          <p className="mt-1 text-sm text-slate-500">
            Tìm kiếm thông minh không phân biệt dấu trên toàn bộ CV công khai — lọc nhanh theo kinh
            nghiệm, kỹ năng, học vấn và ngoại ngữ.
          </p>
        </div>
      </header>

      {/* Mobile filter toggle */}
      <div className="flex items-center justify-between lg:hidden">
        <button
          type="button"
          onClick={() => setMobileFiltersOpen((prev) => !prev)}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-800 shadow-xs"
        >
          <SlidersHorizontal size={14} />
          Bộ lọc tìm CV
          {activeChips.length > 0 && (
            <span className="rounded-full bg-[#49BBBD] px-1.5 py-0.5 text-[10px] font-bold text-white">
              {activeChips.length}
            </span>
          )}
        </button>

        {activeChips.length > 0 && (
          <button
            type="button"
            onClick={resetFilters}
            className="text-xs font-semibold text-slate-500 underline underline-offset-4 hover:text-slate-900"
          >
            Đặt lại bộ lọc
          </button>
        )}
      </div>

      {/* Left Filter Sidebar + Right CV Feed */}
      <div className="grid gap-6 lg:grid-cols-[19.5rem_minmax(0,1fr)] lg:items-start">
        <aside
          aria-label="Bộ lọc tìm kiếm CV"
          className={`${mobileFiltersOpen ? 'block' : 'hidden'} lg:block`}
        >
          <form
            onSubmit={handleSubmit}
            className="rounded-2xl border border-slate-200 bg-white shadow-xs"
          >
            <div className="space-y-4 p-5">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <SlidersHorizontal size={15} className="text-[#49BBBD]" />
                  <h2 className="text-sm font-bold text-[#1C1C1C]">Bộ lọc CV</h2>
                </div>
                {activeChips.length > 0 && (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-[#49BBBD]"
                  >
                    <RotateCcw size={12} />
                    Xóa lọc
                  </button>
                )}
              </div>

              {/* 1. Smart Search */}
              <div>
                <label
                  htmlFor="talent-keyword"
                  className="block text-[13px] font-semibold text-slate-700"
                >
                  Tìm kiếm thông minh
                </label>
                <div className="relative mt-1.5">
                  <Search
                    size={15}
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                  <input
                    id="talent-keyword"
                    type="text"
                    value={searchInput}
                    onChange={(e) => setSearchInput(e.target.value)}
                    placeholder="VD: Flutter BigDataTech, bach khoa..."
                    className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-8 text-[13px] text-slate-900 outline-none focus:border-[#49BBBD]"
                  />
                  {searchInput && (
                    <button
                      type="button"
                      aria-label="Xóa từ khóa"
                      onClick={() => {
                        setSearchInput('')
                        if (appliedSearch) {
                          setAppliedSearch('')
                          setPage(1)
                        }
                      }}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                    >
                      <X size={13} />
                    </button>
                  )}
                </div>
              </div>

              {/* 2. Experience 1-Click Presets */}
              <div>
                <span className="block text-[13px] font-semibold text-slate-700">Kinh nghiệm</span>
                <div className="mt-2 grid grid-cols-2 gap-1.5">
                  {EXPERIENCE_BAND_OPTIONS.map((opt) => (
                    <button
                      key={opt.value || 'all'}
                      type="button"
                      onClick={() => {
                        setExperienceBand(opt.value)
                        setPage(1)
                      }}
                      className={`rounded-xl px-2.5 py-2 text-center text-xs font-semibold transition ${
                        experienceBand === opt.value
                          ? 'bg-[#49BBBD] text-white shadow-xs'
                          : 'border border-slate-200 bg-slate-50/70 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* 3. Skills multi-tag */}
              <MultiTagInput
                id="filter-skills"
                label="Kỹ năng"
                placeholder="Nhập kỹ năng + Enter (VD: Flutter)"
                tags={skills}
                onAdd={(val) => addTag(setSkills, val)}
                onRemove={(val) => removeTag(setSkills, val)}
              />

              {/* 4. Location + province picker button + quick cities */}
              <div ref={provincePopoverRef} className="relative">
                <label
                  htmlFor="talent-location"
                  className="block text-[13px] font-semibold text-slate-700"
                >
                  Địa điểm
                </label>
                <div className="mt-1.5 flex gap-1.5">
                  <div className="relative min-w-0 flex-1">
                    <MapPin
                      size={15}
                      className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                    />
                    <input
                      id="talent-location"
                      type="text"
                      value={locationInput}
                      onChange={(e) => setLocationInput(e.target.value)}
                      placeholder="Hà Nội, TP.HCM, Đà Nẵng..."
                      className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-8 text-[13px] text-slate-900 outline-none focus:border-[#49BBBD]"
                    />
                    {locationInput && (
                      <button
                        type="button"
                        aria-label="Xóa địa điểm"
                        onClick={() => {
                          setLocationInput('')
                          if (appliedLocation) {
                            setAppliedLocation('')
                            setPage(1)
                          }
                        }}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                      >
                        <X size={13} />
                      </button>
                    )}
                  </div>
                  <button
                    type="button"
                    aria-label="Chọn tỉnh/thành phố Việt Nam"
                    aria-expanded={provinceMenuOpen}
                    aria-haspopup="listbox"
                    title="Chọn từ danh sách tỉnh/thành phố"
                    onClick={() => {
                      setProvinceFilterText('')
                      setProvinceMenuOpen((prev) => !prev)
                    }}
                    className={`inline-flex shrink-0 items-center justify-center rounded-xl border px-3 transition ${
                      provinceMenuOpen
                        ? 'border-[#49BBBD] bg-[#49BBBD] text-white'
                        : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <ChevronDown
                      size={15}
                      className={`transition-transform ${provinceMenuOpen ? 'rotate-180' : ''}`}
                    />
                  </button>
                </div>

                {/* Vietnam Provinces Popover */}
                {provinceMenuOpen && (
                  <div
                    role="listbox"
                    aria-label="Danh sách tỉnh thành phố Việt Nam"
                    className="absolute left-0 right-0 z-30 mt-1.5 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg"
                  >
                    <div className="border-b border-slate-100 p-2">
                      <div className="relative">
                        <Search
                          size={13}
                          className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400"
                        />
                        <input
                          type="text"
                          value={provinceFilterText}
                          onChange={(e) => setProvinceFilterText(e.target.value)}
                          placeholder="Tìm tỉnh / thành phố..."
                          autoFocus
                          className="w-full rounded-lg border border-slate-200 bg-slate-50 py-1.5 pl-8 pr-2.5 text-xs text-slate-900 outline-none focus:border-[#49BBBD] focus:bg-white"
                        />
                      </div>
                    </div>
                    <div className="max-h-56 overflow-y-auto p-1">
                      {filteredProvinces.length === 0 ? (
                        <p className="px-3 py-4 text-center text-xs text-slate-400">
                          Không tìm thấy tỉnh/thành phù hợp
                        </p>
                      ) : (
                        filteredProvinces.map((province) => {
                          const selected =
                            foldVietnamese(appliedLocation) === foldVietnamese(province)
                          return (
                            <button
                              key={province}
                              type="button"
                              role="option"
                              aria-selected={selected}
                              onClick={() => {
                                setLocationInput(province)
                                setAppliedLocation(province)
                                setPage(1)
                                setProvinceMenuOpen(false)
                              }}
                              className={`flex w-full items-center justify-between rounded-lg px-3 py-1.5 text-left text-xs transition ${
                                selected
                                  ? 'bg-[#49BBBD] font-semibold text-white'
                                  : 'font-medium text-slate-700 hover:bg-slate-100'
                              }`}
                            >
                              <span>{province}</span>
                              {selected && <Check size={13} />}
                            </button>
                          )
                        })
                      )}
                    </div>
                  </div>
                )}

                <div className="mt-2 flex flex-wrap gap-1.5">
                  {QUICK_LOCATIONS.map((city) => {
                    const active = appliedLocation.toLowerCase() === city.toLowerCase()
                    return (
                      <button
                        key={city}
                        type="button"
                        onClick={() => {
                          if (active) {
                            setLocationInput('')
                            setAppliedLocation('')
                          } else {
                            setLocationInput(city)
                            setAppliedLocation(city)
                          }
                          setPage(1)
                        }}
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold transition ${
                          active
                            ? 'bg-[#49BBBD] text-white'
                            : 'border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                        }`}
                      >
                        {city}
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* 5. Education */}
              <div>
                <label
                  htmlFor="filter-education"
                  className="block text-[13px] font-semibold text-slate-700"
                >
                  Học vấn / Trường học
                </label>
                <div className="relative mt-1.5">
                  <GraduationCap
                    size={15}
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                  <input
                    id="filter-education"
                    type="text"
                    value={educationInput}
                    onChange={(e) => setEducationInput(e.target.value)}
                    placeholder="VD: Bách Khoa, Kinh tế, CNTT..."
                    className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-[13px] text-slate-800 outline-none focus:border-[#49BBBD]"
                  />
                </div>
              </div>

              {/* 6. Language / Certificate */}
              <div>
                <label
                  htmlFor="filter-lang-cert"
                  className="block text-[13px] font-semibold text-slate-700"
                >
                  Ngoại ngữ / Chứng chỉ
                </label>
                <div className="relative mt-1.5">
                  <Award
                    size={15}
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                  <input
                    id="filter-lang-cert"
                    type="text"
                    value={langCertInput}
                    onChange={(e) => setLangCertInput(e.target.value)}
                    placeholder="VD: Tiếng Anh, IELTS, Nhật, AWS..."
                    className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-[13px] text-slate-800 outline-none focus:border-[#49BBBD]"
                  />
                </div>
              </div>

              {/* 7. Collapsible Advanced Filters */}
              <div className="border-t border-slate-100 pt-3">
                <button
                  type="button"
                  aria-expanded={advancedOpen}
                  onClick={() => setAdvancedOpen((prev) => !prev)}
                  className="flex w-full items-center justify-between text-xs font-bold text-slate-600 hover:text-[#49BBBD]"
                >
                  <span className="inline-flex items-center gap-1.5">
                    Bộ lọc nâng cao
                    {advancedCount > 0 && (
                      <span className="rounded-full bg-[#49BBBD] px-1.5 py-0.5 text-[10px] font-bold text-white">
                        {advancedCount}
                      </span>
                    )}
                  </span>
                  {advancedOpen ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
                </button>

                {advancedOpen && (
                  <div className="mt-3.5 space-y-3.5">
                    <div>
                      <label
                        htmlFor="filter-company"
                        className="block text-[13px] font-semibold text-slate-700"
                      >
                        Từng làm trong công ty
                      </label>
                      <div className="relative mt-1.5">
                        <Building2
                          size={15}
                          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                        />
                        <input
                          id="filter-company"
                          type="text"
                          value={companyInput}
                          onChange={(e) => setCompanyInput(e.target.value)}
                          placeholder="VD: FPT, Viettel, Shopee..."
                          className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-[13px] text-slate-800 outline-none focus:border-[#49BBBD]"
                        />
                      </div>
                    </div>

                    <MultiTagInput
                      id="exclude-keywords"
                      label="Loại trừ từ khóa"
                      placeholder="Nhập từ khóa cần bỏ qua + Enter"
                      tags={excludeKeywords}
                      onAdd={(val) => addTag(setExcludeKeywords, val)}
                      onRemove={(val) => removeTag(setExcludeKeywords, val)}
                      tone="danger"
                    />
                  </div>
                )}
              </div>
            </div>

            {/* Bottom CTA */}
            <div className="rounded-b-2xl border-t border-slate-100 bg-slate-50/80 p-4">
              <button
                type="submit"
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#49BBBD] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#35A7A9]"
              >
                <Search size={15} />
                Tìm CV
              </button>
            </div>
          </form>
        </aside>

        {/* RIGHT RESULTS PANE */}
        <div className="min-w-0 space-y-4">
          {/* Instant Priority Sort Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-5 py-3.5 shadow-2xs">
            <div
              role="radiogroup"
              aria-label="Ưu tiên hiển thị"
              className="flex flex-wrap items-center gap-x-6 gap-y-2"
            >
              <span className="text-[13px] font-semibold text-slate-600">Ưu tiên hiển thị:</span>
              {PRIORITY_SORT_OPTIONS.map((opt) => (
                <label
                  key={opt.value}
                  className="inline-flex cursor-pointer items-center gap-2 text-[13px] font-semibold text-slate-800"
                >
                  <input
                    type="radio"
                    name="talent-priority-sort"
                    checked={sortBy === opt.value}
                    onChange={() => {
                      setSortBy(opt.value)
                      setPage(1)
                    }}
                    className="h-4 w-4 accent-[#49BBBD]"
                  />
                  <span>{opt.label}</span>
                </label>
              ))}
            </div>

            {loading && data && <span className="text-xs text-slate-400">Đang cập nhật…</span>}
          </div>

          {/* Active filter chips */}
          {activeChips.length > 0 && (
            <section className="flex flex-wrap items-center gap-2" aria-label="Bộ lọc đang áp dụng">
              <span className="mr-0.5 text-xs font-bold text-slate-500">Đang lọc:</span>
              {activeChips.map((chip) => (
                <button
                  key={chip.key}
                  type="button"
                  onClick={chip.remove}
                  className="inline-flex min-h-[28px] items-center gap-1.5 rounded-full border border-slate-300 bg-white px-3 py-1 text-xs font-semibold text-slate-800 transition hover:border-[#49BBBD] hover:bg-slate-50"
                >
                  {chip.label}
                  <X size={12} aria-hidden="true" />
                </button>
              ))}
              <button
                type="button"
                onClick={resetFilters}
                className="ml-1 text-xs font-semibold text-slate-500 underline decoration-slate-300 underline-offset-4 hover:text-[#49BBBD]"
              >
                Xóa tất cả
              </button>
            </section>
          )}

          {/* Results Section */}
          <section aria-live="polite" className="space-y-3">
            {data && (
              <p className="px-0.5 text-[13px] font-extrabold uppercase tracking-wide text-slate-700">
                TÌM THẤY{' '}
                <span className="text-[#1C1C1C]">{data.total.toLocaleString('vi-VN')}</span> ỨNG
                VIÊN PHÙ HỢP
              </p>
            )}

            {errorMsg && (
              <div
                role="alert"
                className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
              >
                <AlertCircle size={16} />
                <span>{errorMsg}</span>
              </div>
            )}

            {loading && !data ? (
              <TalentListSkeleton />
            ) : data && data.items.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
                <UserSearch size={32} className="mx-auto text-slate-400" />
                <h3 className="mt-3 text-base font-bold text-slate-900">
                  Chưa tìm thấy CV ứng viên phù hợp
                </h3>
                <p className="mx-auto mt-1 max-w-md text-sm text-slate-500">
                  Thử nới lỏng từ khóa hoặc bộ lọc bên trái để xem thêm các ứng viên đang bật công
                  khai CV.
                </p>
                {activeChips.length > 0 && (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[#49BBBD] px-4 py-2 text-xs font-semibold text-white hover:bg-[#35A7A9]"
                  >
                    <RotateCcw size={13} />
                    Xem tất cả CV công khai
                  </button>
                )}
              </div>
            ) : data ? (
              <>
                <div
                  key={`${sortBy}-${experienceBand}-${appliedSearch}-${page}`}
                  className="motion-content-enter divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs"
                >
                  {data.items.map((item) => (
                    <TalentCVRowCard
                      key={item.candidate_id}
                      item={item}
                      viewed={viewedIds.has(item.candidate_id)}
                    />
                  ))}
                </div>

                {data.total_pages > 1 && (
                  <div className="flex items-center justify-center gap-2 pt-2">
                    <button
                      type="button"
                      disabled={page <= 1}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                    >
                      <ChevronLeft size={14} /> Trước
                    </button>
                    <span className="text-xs font-medium text-slate-600">
                      Trang {data.page} / {data.total_pages}
                    </span>
                    <button
                      type="button"
                      disabled={page >= data.total_pages}
                      onClick={() => setPage((p) => Math.min(data.total_pages, p + 1))}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                    >
                      Sau <ChevronRight size={14} />
                    </button>
                  </div>
                )}
              </>
            ) : null}
          </section>
        </div>
      </div>
    </main>
  )
}
