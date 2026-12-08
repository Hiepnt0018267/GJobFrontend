import { FileText, LayoutGrid } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import GJobLogo from '../../components/brand/GJobLogo'
import DeepTealHeroBackdrop from '../../components/brand/DeepTealHeroBackdrop'
import CVTemplateRecommendWizard, {
  type CVTemplateWizardCriteria,
} from '../../components/cv/CVTemplateRecommendWizard'
import { cvTemplateService } from '../../services/cvTemplateService'
import type { CVTemplate, CVTemplateRecommendationItem } from '../../types/cv'

export default function CandidateCVTemplateWizardPage() {
  const navigate = useNavigate()
  const [templates, setTemplates] = useState<CVTemplate[]>([])

  useEffect(() => {
    let cancelled = false
    cvTemplateService
      .getCVTemplates()
      .then((res) => {
        if (!cancelled) setTemplates(res.items)
      })
      .catch(() => {
        // Wizard still lets candidate complete criteria
      })
    return () => {
      cancelled = true
    }
  }, [])

  const handleSelectTemplate = (templateId: string) => {
    navigate(`/candidate/cvs/create?templateId=${encodeURIComponent(templateId)}`)
  }

  const handleComplete = ({
    recommendations,
    criteria,
  }: {
    recommendations: CVTemplateRecommendationItem[]
    criteria: CVTemplateWizardCriteria
  }) => {
    const params = new URLSearchParams()
    if (criteria.experienceLevel) params.set('experience_level', criteria.experienceLevel)
    if (criteria.industry) params.set('industry', criteria.industry)
    if (criteria.position) params.set('position', criteria.position)
    if (criteria.style) params.set('style', criteria.style)
    params.set('priority', criteria.priority)

    navigate(`/candidate/cvs/ai-recommend/results?${params.toString()}`, {
      state: { recommendations, criteria },
    })
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#188488]">
      {/* Standalone Top Bar with Clear Navigation Exits */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <Link to="/" aria-label="Trang chủ GJob" className="inline-flex items-center">
            <GJobLogo palette="brand" className="h-9 w-auto" />
          </Link>

          <nav aria-label="Điều hướng nhanh" className="flex items-center gap-2 sm:gap-3">
            <Link
              to="/candidate/cvs/templates/styles"
              className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-100 hover:text-[#15999B] sm:text-sm"
            >
              <LayoutGrid size={15} aria-hidden="true" />
              <span>Thư viện mẫu CV</span>
            </Link>
            <Link
              to="/candidate/cvs"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition-colors hover:border-[#49BBBD] hover:text-[#15999B] sm:text-sm"
            >
              <FileText size={15} aria-hidden="true" />
              <span>CV của tôi</span>
            </Link>
          </nav>
        </div>
      </header>

      {/* Centered Wizard Canvas with Bright Layered Teal Backdrop */}
      <main className="relative flex flex-1 items-center justify-center overflow-hidden px-4 py-8 sm:px-6 sm:py-12">
        <DeepTealHeroBackdrop variant="wizard" />
        <div className="relative z-10 flex w-full justify-center">
          <CVTemplateRecommendWizard
            variant="standalone"
            templates={templates}
            resultLimit={4}
            onPreview={() => {}}
            onSelect={handleSelectTemplate}
            onComplete={handleComplete}
            onSkipToLibrary={() => navigate('/candidate/cvs/templates/styles')}
          />
        </div>
      </main>
    </div>
  )
}
