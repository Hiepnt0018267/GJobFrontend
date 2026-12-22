import { useCallback, useEffect, useMemo, useRef, useState, type ComponentProps } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import CVWorkspaceEditor from '../../components/cv/CVWorkspaceEditor'
import { buildExistingCVPresentationPatch, deriveSaveRoute } from '../../components/cv/cvEditorState'
import { isSupportedCVTemplateLayout } from '../../components/cv/cvTemplateRegistry'
import { useAuth } from '../../hooks/useAuth'
import { useToast } from '../../hooks/useToast'
import { cvService } from '../../services/cvService'
import { cvTemplateService } from '../../services/cvTemplateService'
import { cvToEditableData, isBuilderCV, type CV, type CVCreateRequest, type CVTemplate } from '../../types/cv'
import { calculateCVCompletion, clearCVLocalDraft, readCVLocalDraft, saveCVLocalDraft } from '../../utils/cvLocalDraft'

const canonicalContent = ({ template_id: ignoredTemplateId, ...content }: CVCreateRequest): Omit<CVCreateRequest, 'template_id'> => {
  void ignoredTemplateId
  return content
}

export default function CandidateCVEditPage() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const { info: toastInfo } = useToast()
  const [cv, setCV] = useState<CV | null>(null)
  const [templates, setTemplates] = useState<CVTemplate[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const notifiedRestoreRef = useRef(false)
  const userId = user?.id ?? ''

  useEffect(() => {
    let cancelled = false
    Promise.all([cvService.getCV(id), cvTemplateService.getCVTemplates()])
      .then(([currentCV, catalog]) => {
        if (!cancelled) {
          setCV(currentCV)
          setTemplates(catalog.items)
        }
      })
      .catch(() => {
        if (!cancelled) setLoadError('Không thể tải CV hoặc danh sách mẫu. Hãy thử lại.')
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => { cancelled = true }
  }, [id])

  const restoredDraft = useMemo(() => {
    if (!userId || !cv || !isBuilderCV(cv)) return null
    const draft = readCVLocalDraft(userId)
    if (!draft || draft.mode !== 'edit' || draft.cvId !== cv.id) return null
    const draftTime = Date.parse(draft.updatedAt)
    const serverTime = Date.parse(cv.updated_at)
    if (!Number.isNaN(serverTime) && draftTime < serverTime) return null
    return {
      content: draft.content,
      presentation: draft.presentation,
    }
  }, [cv, userId])

  useEffect(() => {
    if (restoredDraft && !notifiedRestoreRef.current) {
      notifiedRestoreRef.current = true
      toastInfo('Đã khôi phục bản nháp CV chưa lưu.')
    }
  }, [restoredDraft, toastInfo])

  const handleDraftChange = useCallback<NonNullable<ComponentProps<typeof CVWorkspaceEditor>['onDraftChange']>>(
    ({ content, presentation, template, dirty }) => {
      if (!userId || !cv || !dirty) return
      const fullTemplate = templates.find((item) => item.id === template.id)
      saveCVLocalDraft(userId, {
        version: 1,
        mode: 'edit',
        cvId: cv.id,
        templateId: template.id,
        templateName: template.name,
        templateThumbnailUrl: fullTemplate?.thumbnail_url ?? null,
        content,
        presentation,
        completionPercent: calculateCVCompletion(content),
        updatedAt: new Date().toISOString(),
      })
    },
    [cv, templates, userId],
  )

  const handleSaveSuccess = useCallback(() => {
    if (userId && cv) clearCVLocalDraft(userId, { mode: 'edit', cvId: cv.id })
  }, [cv, userId])

  if (loading) return <div className="min-h-screen bg-slate-50"><div className="mx-auto mt-7 h-96 max-w-4xl animate-pulse rounded-xl bg-slate-200" /></div>
  if (loadError || !cv) return <div className="min-h-screen bg-slate-50"><p role="alert" className="mx-auto mt-4 max-w-4xl rounded-lg bg-red-50 p-3 text-sm text-red-700">{loadError || 'Không thể tải CV này.'}</p></div>
  if (!isBuilderCV(cv)) return <div className="min-h-screen bg-slate-50"><div className="mx-auto mt-6 max-w-4xl rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200"><h1 className="text-xl font-bold text-slate-950">CV tải lên không chỉnh sửa trực tiếp được</h1><button type="button" onClick={() => navigate(`/candidate/cvs/${id}`)} className="mt-5 rounded-xl bg-[#49BBBD] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#49BBBD]/90 active:bg-[#49BBBD]/80">Quay lại CV</button></div></div>
  if (!isSupportedCVTemplateLayout(cv.template.layout_key)) return <p role="alert" className="m-8 text-amber-800">Mẫu CV này chưa được hỗ trợ chỉnh sửa.</p>

  return <><CVWorkspaceEditor
    key={`${cv.id}:${restoredDraft ? 'restored' : 'fresh'}`}
    initial={cvToEditableData(cv)}
    restoredDraft={restoredDraft}
    onDraftChange={handleDraftChange}
    onSaveSuccess={handleSaveSuccess}
    currentTemplate={cv.template}
    templates={templates}
    cvId={cv.id}
    hasManagedPhoto={cv.has_managed_photo}
    photoVersion={cv.updated_at}
    onPhotoUpdated={setCV}
    presentation={{
      locale: cv.presentation.locale,
      templateConfigSnapshot: cv.presentation.template_config_snapshot,
      candidateOverrides: cv.presentation.candidate_overrides,
    }}
    submitLabel="Lưu thay đổi"
    submitting={submitting}
    onCancel={() => navigate(`/candidate/cvs/${id}`)}
    onLibrary={() => navigate('/candidate/cvs')}
    onSave={async (data, presentationDraft) => {
      setSubmitting(true)
      setSaveError(null)
      try {
        const content = canonicalContent(data)
        const currentContent = canonicalContent(cvToEditableData(cv))
        const contentChanged = JSON.stringify(content) !== JSON.stringify(currentContent)
        const configPatch = buildExistingCVPresentationPatch(cv.presentation, presentationDraft)
        const presentationChanged = Object.keys(configPatch).length > 0
        const saveRoute = deriveSaveRoute({ contentDirty: contentChanged, presentationDirty: presentationChanged })

        if (saveRoute === 'combined') {
          await cvService.updateCV(id, { ...content, ...configPatch })
        } else if (saveRoute === 'content') {
          await cvService.updateCVContent(id, content)
        } else if (saveRoute === 'presentation') {
          await cvService.updateCVPresentation(id, configPatch)
        }
        const reconciled = await cvService.getCV(id)
        handleSaveSuccess()
        setCV(reconciled)
        return reconciled
      } catch (requestError) {
        setSaveError('Không thể lưu CV. Nội dung bạn đang chỉnh sửa vẫn được giữ.')
        throw requestError
      } finally {
        setSubmitting(false)
      }
    }}
  />{saveError && <p role="alert" className="fixed bottom-4 right-4 z-[120] max-w-sm rounded-xl bg-red-600 px-4 py-3 text-sm font-semibold text-white shadow-xl">{saveError}</p>}</>
}
