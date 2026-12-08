import { Sparkles } from 'lucide-react'
import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import type { CVCreateRequest, CVPresentationLocale, CVTemplate } from '../../types/cv'
import { deriveRecommendationContext } from './cvRecommendationContext'
import CVTemplateRecommendWizard from './CVTemplateRecommendWizard'

type Props = {
  data: CVCreateRequest
  locale: CVPresentationLocale
  cvId?: string
  currentTemplateId: string
  templates: CVTemplate[]
  onPreview: (templateId: string) => void
  onSelect: (templateId: string) => void
}

export default function CVTemplateRecommendation({
  data,
  locale,
  cvId,
  currentTemplateId,
  templates,
  onPreview,
  onSelect,
}: Props) {
  const [open, setOpen] = useState(false)

  useEffect(() => {
    if (!open) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', onKeyDown)
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  const initialContext = deriveRecommendationContext(data)

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="mb-4 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-[#49BBBD] bg-[#49BBBD] px-3 py-2.5 text-sm font-bold text-white shadow-sm transition-colors hover:bg-[#3ba8aa] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#49BBBD] focus-visible:ring-offset-2 cursor-pointer"
      >
        <Sparkles size={17} aria-hidden="true" />
        Gợi ý mẫu bằng AI
      </button>

      {open &&
        createPortal(
          <div
            role="presentation"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) setOpen(false)
            }}
            className="fixed inset-0 z-[95] flex items-center justify-center bg-slate-950/60 p-3 backdrop-blur-xs sm:p-6 overflow-y-auto"
          >
            <CVTemplateRecommendWizard
              variant="editor-modal"
              templates={templates}
              locale={locale}
              cvId={cvId}
              currentTemplateId={currentTemplateId}
              initialContext={initialContext}
              onPreview={onPreview}
              onSelect={onSelect}
              onClose={() => setOpen(false)}
            />
          </div>,
          document.body,
        )}
    </>
  )
}
