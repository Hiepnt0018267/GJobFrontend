import { AlertCircle, ArrowLeft } from 'lucide-react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useCallback, useEffect, useMemo, useRef, useState, type ComponentProps } from 'react'
import CVWorkspaceEditor from '../../components/cv/CVWorkspaceEditor'
import { buildNewCVPresentationPatch } from '../../components/cv/cvEditorState'
import { isSupportedCVTemplateLayout } from '../../components/cv/cvTemplateRegistry'
import { cvService } from '../../services/cvService'
import { cvTemplateService } from '../../services/cvTemplateService'
import { useAuth } from '../../hooks/useAuth'
import { useToast } from '../../hooks/useToast'
import { emptyCV, isBuilderCV, type CVTemplate } from '../../types/cv'
import { calculateCVCompletion, clearCVLocalDraft, readCVLocalDraft, saveCVLocalDraft } from '../../utils/cvLocalDraft'

export default function CandidateCVCreatePage() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const { user } = useAuth()
  const { info: toastInfo } = useToast()
  const [templates, setTemplates] = useState<CVTemplate[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const notifiedRestoreRef = useRef(false)
  const userId = user?.id ?? ''
  const rawTemplateId = params.get('templateId')
  const resumeRequested = params.get('resumeDraft') === '1'

  const storedDraft = useMemo(
    () => (userId ? readCVLocalDraft(userId) : null),
    [userId],
  )
  const templateId = rawTemplateId || (storedDraft?.mode === 'create' ? storedDraft.templateId : null)

  const loadTemplates = useCallback(async () => {
    setLoading(true)
    setLoadError(null)
    try {
      setTemplates((await cvTemplateService.getCVTemplates()).items)
    } catch {
      setLoadError('Không thể tải mẫu CV. Hãy kiểm tra kết nối và thử lại.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let cancelled = false
    cvTemplateService.getCVTemplates()
      .then((response) => { if (!cancelled) setTemplates(response.items) })
      .catch(() => { if (!cancelled) setLoadError('Không thể tải mẫu CV. Hãy kiểm tra kết nối và thử lại.') })
      .finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [])

  const selectedTemplate = useMemo(() => templates.find((template) => template.id === templateId) ?? null, [templateId, templates])
  const initial = useMemo(() => selectedTemplate ? emptyCV(selectedTemplate.id, { full_name: user?.full_name ?? null, email: user?.email ?? null, phone: user?.phone ?? null, address: user?.address ?? null, avatar_url: user?.avatar_url ?? null }) : null, [selectedTemplate, user])
  const restoredDraft = useMemo(() => {
    if (!selectedTemplate || !storedDraft || storedDraft.mode !== 'create') return null
    if (!resumeRequested && storedDraft.templateId !== selectedTemplate.id) return null
    return {
      content: { ...storedDraft.content, template_id: selectedTemplate.id },
      presentation: { ...storedDraft.presentation, templateId: selectedTemplate.id },
    }
  }, [resumeRequested, selectedTemplate, storedDraft])

  useEffect(() => {
    if (restoredDraft && !notifiedRestoreRef.current) {
      notifiedRestoreRef.current = true
      toastInfo('Đã khôi phục bản nháp CV chưa lưu.')
    }
  }, [restoredDraft, toastInfo])

  const handleDraftChange = useCallback<NonNullable<ComponentProps<typeof CVWorkspaceEditor>['onDraftChange']>>(
    ({ content, presentation, template, dirty }) => {
      if (!userId || !dirty) return
      const fullTemplate = templates.find((item) => item.id === template.id)
      saveCVLocalDraft(userId, {
        version: 1,
        mode: 'create',
        cvId: null,
        templateId: template.id,
        templateName: template.name,
        templateThumbnailUrl: fullTemplate?.thumbnail_url ?? null,
        content,
        presentation,
        completionPercent: calculateCVCompletion(content),
        updatedAt: new Date().toISOString(),
      })
    },
    [templates, userId],
  )

  const handleSaveSuccess = useCallback(() => {
    if (userId) clearCVLocalDraft(userId, { mode: 'create' })
  }, [userId])

  if (loading) return <div className="min-h-screen bg-slate-50"><div className="mx-auto mt-8 h-[720px] max-w-4xl animate-pulse rounded-xl bg-slate-200" /></div>
  if (loadError) return <div className="min-h-screen bg-slate-50"><main className="mx-auto max-w-2xl px-4 py-10"><ErrorPanel text={loadError} retry={loadTemplates} /></main></div>
  if (!selectedTemplate || !isSupportedCVTemplateLayout(selectedTemplate.layout_key)) return <div className="min-h-screen bg-slate-50"><main className="mx-auto max-w-2xl px-4 py-10"><div role="alert" className="rounded-xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-800"><p className="font-semibold">Mẫu CV không khả dụng</p><p className="mt-1">Mẫu bạn chọn không còn hoạt động hoặc chưa được GJob hỗ trợ.</p><Link to="/candidate/cvs/templates/styles" className="mt-4 inline-flex items-center gap-1 font-semibold underline underline-offset-2"><ArrowLeft size={15} />Quay lại chọn mẫu</Link></div></main></div>

  return <>{saveError && <p role="alert" className="fixed bottom-4 right-4 z-[120] max-w-sm rounded-xl bg-red-600 px-4 py-3 text-sm font-semibold text-white shadow-xl">{saveError}</p>}<CVWorkspaceEditor key={`${selectedTemplate.id}:${restoredDraft ? 'restored' : 'fresh'}`} initial={initial!} restoredDraft={restoredDraft} onDraftChange={handleDraftChange} onSaveSuccess={handleSaveSuccess} currentTemplate={selectedTemplate} templates={templates} submitLabel="Lưu CV" submitting={submitting} onCancel={() => navigate('/candidate/cvs')} onLibrary={() => navigate('/candidate/cvs')} onSave={async (data, presentationDraft, pendingPhoto) => { setSubmitting(true); setSaveError(null); try { let cv = await cvService.createCV(data); if (!isBuilderCV(cv)) throw new Error('Created CV is not builder-backed'); const presentationPatch = buildNewCVPresentationPatch(cv.presentation.locale, presentationDraft); if (Object.keys(presentationPatch).length) cv = await cvService.updateCVPresentation(cv.id, presentationPatch); if (pendingPhoto) cv = await cvService.uploadCVPhoto(cv.id, pendingPhoto); handleSaveSuccess(); navigate(`/candidate/cvs/${cv.id}`); return cv } catch (requestError) { setSaveError('Không thể lưu CV. Nội dung bạn đang chỉnh sửa vẫn được giữ.'); throw requestError } finally { setSubmitting(false) } }} /></>
}

function ErrorPanel({ text, retry }: { text: string; retry: () => Promise<void> }) {
  return <div role="alert" className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-700"><AlertCircle size={18} className="mt-0.5 shrink-0" /><div><p className="font-semibold">Chưa thể mở trình tạo CV</p><p className="mt-1">{text}</p><button type="button" onClick={() => void retry()} className="mt-3 font-semibold underline underline-offset-2">Thử lại</button></div></div>
}
