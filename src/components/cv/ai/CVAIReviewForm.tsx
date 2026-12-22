import { Plus, Trash2 } from 'lucide-react'
import { useId, useState, type FormEvent, type ReactNode } from 'react'
import type {
  CVCertificateItem,
  CVDateValue,
  CVEducationItem,
  CVExperienceItem,
  CVPersonalInfo,
  CVProjectItem,
  CVSkillItem,
} from '../../../types/cv'
import { CV_DATE_FORMAT_ERROR, CV_DATE_FORMAT_HINT, formatCVDateForEditor, isCVOpenEndedDate } from '../../../utils/cvDate'
import { cvReviewDateErrors, newReviewRow, type CVReviewDraft, type ReviewLanguageItem, type ReviewRow } from './cvReviewDraft'

type Props = {
  formId?: string
  draft: CVReviewDraft
  submitting: boolean
  submitError: string | null
  onChange: (draft: CVReviewDraft) => void
  onSubmit: () => void
}

const fieldClass = 'mt-1.5 w-full rounded-xl bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 ring-1 ring-inset ring-slate-200 outline-none transition-[background-color,box-shadow] duration-[var(--motion-feedback)] ease-[var(--ease-gjob)] placeholder:text-slate-400 hover:bg-white focus:bg-white focus:ring-2 focus:ring-inset focus:ring-[#49BBBD] disabled:cursor-not-allowed disabled:text-slate-400'
const labelClass = 'text-xs font-semibold text-slate-600'

function Field({ label, children, className = '', required = false }: { label: string; children: ReactNode; className?: string; required?: boolean }) {
  return <label className={`${labelClass} ${className}`}>{label}{required && <span className="ml-1 text-red-600" aria-hidden="true">*</span>}{required && <span className="sr-only"> (bắt buộc)</span>}{children}</label>
}

function EmptyHint({ label }: { label: string }) {
  return <p className="rounded-xl bg-slate-50 px-4 py-3 text-sm text-slate-500">Chưa phát hiện {label.toLowerCase()} trong CV.</p>
}

function Section({ id, title, description, children }: { id?: string; title: string; description: string; children: ReactNode }) {
  const headingId = useId()
  return <section id={id} className="scroll-mt-24 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200 sm:p-6" aria-labelledby={headingId}>
    <div className="mb-5">
      <h3 id={headingId} className="text-base font-bold tracking-tight text-slate-950">{title}</h3>
      <p className="mt-1 text-sm leading-6 text-slate-500">{description}</p>
    </div>
    {children}
  </section>
}

function ItemCard({ label, onRemove, children }: { label: string; onRemove: () => void; children: ReactNode }) {
  return <article className="relative rounded-xl bg-slate-50 p-4 ring-1 ring-inset ring-slate-200">
    <button type="button" onClick={onRemove} aria-label={`Xóa ${label}`} className="absolute right-3 top-3 inline-flex h-11 w-11 items-center justify-center rounded-lg text-red-500 transition-colors hover:bg-red-50 hover:text-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500">
      <Trash2 size={16} aria-hidden="true" />
    </button>
    <div className="pr-12">{children}</div>
  </article>
}

function AddButton({ children, onClick }: { children: ReactNode; onClick: () => void }) {
  return <button type="button" onClick={onClick} className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-xl px-3 text-sm font-semibold text-[#49BBBD] transition-colors hover:bg-teal-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#49BBBD]">
    <Plus size={16} aria-hidden="true" />{children}
  </button>
}

function CVDateField({
  label,
  value,
  disabled = false,
  invalid = false,
  onChange,
}: {
  label: string
  value: CVDateValue | null | undefined
  disabled?: boolean
  invalid?: boolean
  onChange: (value: string) => void
}) {
  const descriptionId = useId()
  return <Field label={label}>
    <input
      className={`${fieldClass} tabular-nums ${invalid ? 'ring-red-300 focus:ring-red-500' : ''}`}
      type="text"
      inputMode="numeric"
      value={formatCVDateForEditor(value)}
      placeholder="2022, 2022-08 hoặc 2022-08-15"
      maxLength={10}
      disabled={disabled}
      aria-invalid={invalid || undefined}
      aria-describedby={descriptionId}
      onChange={(event) => onChange(event.target.value)}
    />
    <span id={descriptionId} className={`mt-1.5 block text-xs leading-5 ${invalid ? 'font-medium text-red-700' : 'text-slate-500'}`}>
      {invalid ? CV_DATE_FORMAT_ERROR : disabled ? 'Đang được đánh dấu là hiện tại.' : CV_DATE_FORMAT_HINT}
    </span>
  </Field>
}

const updateRow = <T,>(rows: ReviewRow<T>[], key: string, changes: Partial<T>): ReviewRow<T>[] => rows.map((row) => row.key === key ? { ...row, value: { ...row.value, ...changes } } : row)
const removeRow = <T,>(rows: ReviewRow<T>[], key: string): ReviewRow<T>[] => rows.filter((row) => row.key !== key)

export default function CVAIReviewForm({ formId, draft, submitting, submitError, onChange, onSubmit }: Props) {
  const [invalidDatePaths, setInvalidDatePaths] = useState<ReadonlySet<string>>(new Set())
  const changePersonalInfo = (changes: Partial<CVPersonalInfo>) => onChange({ ...draft, personal_info: { ...draft.personal_info, ...changes } })
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const errors = new Set(cvReviewDateErrors(draft))
    setInvalidDatePaths(errors)
    if (errors.size === 0) onSubmit()
  }
  const changeDate = (path: string, apply: () => void) => {
    if (invalidDatePaths.has(path)) {
      setInvalidDatePaths((current) => {
        const next = new Set(current)
        next.delete(path)
        return next
      })
    }
    apply()
  }

  return <form id={formId} onSubmit={submit} className="space-y-4" noValidate={false}>
    <Section id="cv-review-personal" title="Thông tin cá nhân" description="Kiểm tra kỹ thông tin liên hệ vì dữ liệu này sẽ được dùng trong hồ sơ của bạn.">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Họ và tên"><input className={fieldClass} value={draft.personal_info.full_name ?? ''} maxLength={255} onChange={(event) => changePersonalInfo({ full_name: event.target.value })} /></Field>
        <Field label="Email"><input className={fieldClass} type="email" value={draft.personal_info.email ?? ''} onChange={(event) => changePersonalInfo({ email: event.target.value })} /></Field>
        <Field label="Số điện thoại"><input className={fieldClass} value={draft.personal_info.phone ?? ''} maxLength={20} onChange={(event) => changePersonalInfo({ phone: event.target.value })} /></Field>
        <Field label="Ngày sinh"><input className={fieldClass} type="date" value={draft.personal_info.date_of_birth ?? ''} onChange={(event) => changePersonalInfo({ date_of_birth: event.target.value })} /></Field>
        <Field label="Địa chỉ" className="sm:col-span-2"><input className={fieldClass} value={draft.personal_info.address ?? ''} maxLength={500} onChange={(event) => changePersonalInfo({ address: event.target.value })} /></Field>
        <Field label="LinkedIn"><input className={fieldClass} type="url" value={draft.personal_info.linkedin_url ?? ''} placeholder="https://linkedin.com/in/..." onChange={(event) => changePersonalInfo({ linkedin_url: event.target.value })} /></Field>
        <Field label="GitHub"><input className={fieldClass} type="url" value={draft.personal_info.github_url ?? ''} placeholder="https://github.com/..." onChange={(event) => changePersonalInfo({ github_url: event.target.value })} /></Field>
        <Field label="Portfolio" className="sm:col-span-2"><input className={fieldClass} type="url" value={draft.personal_info.portfolio_url ?? ''} placeholder="https://..." onChange={(event) => changePersonalInfo({ portfolio_url: event.target.value })} /></Field>
      </div>
    </Section>

    <Section id="cv-review-objective" title="Mục tiêu nghề nghiệp" description="Điều chỉnh nội dung để thể hiện đúng định hướng của bạn.">
      <Field label="Mục tiêu"><textarea className={`${fieldClass} min-h-32 resize-y leading-6`} value={draft.career_objective} maxLength={5000} onChange={(event) => onChange({ ...draft, career_objective: event.target.value })} /></Field>
    </Section>

    <Section id="cv-review-educations" title="Học vấn" description="Bổ sung trường học, bằng cấp và thời gian nếu thông tin còn thiếu.">
      <div className="space-y-3">{draft.educations.length === 0 && <EmptyHint label="học vấn" />}{draft.educations.map(({ key, value }, index) => <ItemCard key={key} label={`học vấn ${index + 1}`} onRemove={() => onChange({ ...draft, educations: removeRow(draft.educations, key) })}>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Trường học" required><input required className={fieldClass} value={value.school_name} maxLength={255} onChange={(event) => onChange({ ...draft, educations: updateRow<CVEducationItem>(draft.educations, key, { school_name: event.target.value }) })} /></Field>
          <Field label="Bằng cấp"><input className={fieldClass} value={value.degree ?? ''} maxLength={255} onChange={(event) => onChange({ ...draft, educations: updateRow<CVEducationItem>(draft.educations, key, { degree: event.target.value }) })} /></Field>
          <Field label="Chuyên ngành" className="sm:col-span-2"><input className={fieldClass} value={value.field_of_study ?? ''} maxLength={255} onChange={(event) => onChange({ ...draft, educations: updateRow<CVEducationItem>(draft.educations, key, { field_of_study: event.target.value }) })} /></Field>
          <CVDateField label="Bắt đầu" value={value.start_date} invalid={invalidDatePaths.has(`educations.${index}.start_date`)} onChange={(next) => changeDate(`educations.${index}.start_date`, () => onChange({ ...draft, educations: updateRow<CVEducationItem>(draft.educations, key, { start_date: next }) }))} />
          <CVDateField label="Kết thúc" value={value.is_current ? { state: 'current' } : value.end_date} disabled={value.is_current} invalid={invalidDatePaths.has(`educations.${index}.end_date`)} onChange={(next) => changeDate(`educations.${index}.end_date`, () => onChange({ ...draft, educations: updateRow<CVEducationItem>(draft.educations, key, { end_date: next }) }))} />
          <label className="flex items-center gap-2 text-sm font-medium text-slate-700 sm:col-span-2"><input type="checkbox" checked={value.is_current} onChange={(event) => onChange({ ...draft, educations: updateRow<CVEducationItem>(draft.educations, key, { is_current: event.target.checked, end_date: event.target.checked ? { state: 'current' } : isCVOpenEndedDate(value.end_date) ? null : value.end_date }) })} className="h-4 w-4 rounded border-slate-300 text-[#49BBBD] focus:ring-[#49BBBD]" />Đang theo học</label>
          <Field label="Mô tả" className="sm:col-span-2"><textarea className={`${fieldClass} min-h-24 resize-y leading-6`} value={value.description ?? ''} maxLength={5000} onChange={(event) => onChange({ ...draft, educations: updateRow<CVEducationItem>(draft.educations, key, { description: event.target.value }) })} /></Field>
        </div>
      </ItemCard>)}</div>
      <AddButton onClick={() => onChange({ ...draft, educations: [...draft.educations, newReviewRow({ school_name: '', is_current: false })] })}>Thêm học vấn</AddButton>
    </Section>

    <Section id="cv-review-experiences" title="Kinh nghiệm" description="Mỗi mục cần có công ty và vị trí để lưu chính xác.">
      <div className="space-y-3">{draft.experiences.length === 0 && <EmptyHint label="kinh nghiệm" />}{draft.experiences.map(({ key, value }, index) => <ItemCard key={key} label={`kinh nghiệm ${index + 1}`} onRemove={() => onChange({ ...draft, experiences: removeRow(draft.experiences, key) })}>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Vị trí" required><input required className={fieldClass} value={value.position} maxLength={255} onChange={(event) => onChange({ ...draft, experiences: updateRow<CVExperienceItem>(draft.experiences, key, { position: event.target.value }) })} /></Field>
          <Field label="Công ty" required><input required className={fieldClass} value={value.company_name} maxLength={255} onChange={(event) => onChange({ ...draft, experiences: updateRow<CVExperienceItem>(draft.experiences, key, { company_name: event.target.value }) })} /></Field>
          <CVDateField label="Bắt đầu" value={value.start_date} invalid={invalidDatePaths.has(`experiences.${index}.start_date`)} onChange={(next) => changeDate(`experiences.${index}.start_date`, () => onChange({ ...draft, experiences: updateRow<CVExperienceItem>(draft.experiences, key, { start_date: next }) }))} />
          <CVDateField label="Kết thúc" value={value.is_current ? { state: 'current' } : value.end_date} disabled={value.is_current} invalid={invalidDatePaths.has(`experiences.${index}.end_date`)} onChange={(next) => changeDate(`experiences.${index}.end_date`, () => onChange({ ...draft, experiences: updateRow<CVExperienceItem>(draft.experiences, key, { end_date: next }) }))} />
          <label className="flex items-center gap-2 text-sm font-medium text-slate-700 sm:col-span-2"><input type="checkbox" checked={value.is_current} onChange={(event) => onChange({ ...draft, experiences: updateRow<CVExperienceItem>(draft.experiences, key, { is_current: event.target.checked, end_date: event.target.checked ? { state: 'current' } : isCVOpenEndedDate(value.end_date) ? null : value.end_date }) })} className="h-4 w-4 rounded border-slate-300 text-[#49BBBD] focus:ring-[#49BBBD]" />Đang làm việc tại đây</label>
          <Field label="Mô tả công việc" className="sm:col-span-2"><textarea className={`${fieldClass} min-h-28 resize-y leading-6`} value={value.description ?? ''} maxLength={10000} onChange={(event) => onChange({ ...draft, experiences: updateRow<CVExperienceItem>(draft.experiences, key, { description: event.target.value }) })} /></Field>
        </div>
      </ItemCard>)}</div>
      <AddButton onClick={() => onChange({ ...draft, experiences: [...draft.experiences, newReviewRow({ company_name: '', position: '', is_current: false })] })}>Thêm kinh nghiệm</AddButton>
    </Section>

    <Section id="cv-review-skills" title="Kỹ năng" description="Giữ mỗi kỹ năng thành một mục riêng để hồ sơ dễ đọc.">
      <div className={draft.skills.length === 0 ? '' : 'grid gap-3 sm:grid-cols-2'}>{draft.skills.length === 0 && <EmptyHint label="kỹ năng" />}{draft.skills.map(({ key, value }, index) => <ItemCard key={key} label={`kỹ năng ${index + 1}`} onRemove={() => onChange({ ...draft, skills: removeRow(draft.skills, key) })}>
        <Field label="Tên kỹ năng" required><input required className={fieldClass} value={value.name} maxLength={100} onChange={(event) => onChange({ ...draft, skills: updateRow<CVSkillItem>(draft.skills, key, { name: event.target.value }) })} /></Field>
      </ItemCard>)}</div>
      <AddButton onClick={() => onChange({ ...draft, skills: [...draft.skills, newReviewRow({ name: '', level: null })] })}>Thêm kỹ năng</AddButton>
    </Section>

    <Section id="cv-review-projects" title="Dự án" description="Kiểm tra vai trò, công nghệ và liên kết của từng dự án.">
      <div className="space-y-3">{draft.projects.length === 0 && <EmptyHint label="dự án" />}{draft.projects.map(({ key, value }, index) => <ItemCard key={key} label={`dự án ${index + 1}`} onRemove={() => onChange({ ...draft, projects: removeRow(draft.projects, key) })}>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Tên dự án" required><input required className={fieldClass} value={value.name} maxLength={255} onChange={(event) => onChange({ ...draft, projects: updateRow<CVProjectItem>(draft.projects, key, { name: event.target.value }) })} /></Field>
          <Field label="Vai trò"><input className={fieldClass} value={value.role ?? ''} maxLength={255} onChange={(event) => onChange({ ...draft, projects: updateRow<CVProjectItem>(draft.projects, key, { role: event.target.value }) })} /></Field>
          <CVDateField label="Bắt đầu" value={value.start_date} invalid={invalidDatePaths.has(`projects.${index}.start_date`)} onChange={(next) => changeDate(`projects.${index}.start_date`, () => onChange({ ...draft, projects: updateRow<CVProjectItem>(draft.projects, key, { start_date: next }) }))} />
          <CVDateField label="Kết thúc" value={value.end_date} invalid={invalidDatePaths.has(`projects.${index}.end_date`)} onChange={(next) => changeDate(`projects.${index}.end_date`, () => onChange({ ...draft, projects: updateRow<CVProjectItem>(draft.projects, key, { end_date: next }) }))} />
          <Field label="Công nghệ" className="sm:col-span-2"><textarea className={`${fieldClass} min-h-20 resize-y leading-6`} value={value.technologies.join('\n')} placeholder="Mỗi công nghệ một dòng" onChange={(event) => onChange({ ...draft, projects: updateRow<CVProjectItem>(draft.projects, key, { technologies: event.target.value.split('\n') }) })} /></Field>
          <Field label="Liên kết dự án" className="sm:col-span-2"><input className={fieldClass} type="url" value={value.project_url ?? ''} placeholder="https://..." onChange={(event) => onChange({ ...draft, projects: updateRow<CVProjectItem>(draft.projects, key, { project_url: event.target.value }) })} /></Field>
          <Field label="Mô tả" className="sm:col-span-2"><textarea className={`${fieldClass} min-h-28 resize-y leading-6`} value={value.description ?? ''} maxLength={10000} onChange={(event) => onChange({ ...draft, projects: updateRow<CVProjectItem>(draft.projects, key, { description: event.target.value }) })} /></Field>
        </div>
      </ItemCard>)}</div>
      <AddButton onClick={() => onChange({ ...draft, projects: [...draft.projects, newReviewRow({ name: '', technologies: [] })] })}>Thêm dự án</AddButton>
    </Section>

    <Section id="cv-review-certificates" title="Chứng chỉ" description="Bổ sung tổ chức cấp và thời hạn nếu cần.">
      <div className="space-y-3">{draft.certificates.length === 0 && <EmptyHint label="chứng chỉ" />}{draft.certificates.map(({ key, value }, index) => <ItemCard key={key} label={`chứng chỉ ${index + 1}`} onRemove={() => onChange({ ...draft, certificates: removeRow(draft.certificates, key) })}>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Tên chứng chỉ" required><input required className={fieldClass} value={value.name} maxLength={255} onChange={(event) => onChange({ ...draft, certificates: updateRow<CVCertificateItem>(draft.certificates, key, { name: event.target.value }) })} /></Field>
          <Field label="Tổ chức cấp"><input className={fieldClass} value={value.organization ?? ''} maxLength={255} onChange={(event) => onChange({ ...draft, certificates: updateRow<CVCertificateItem>(draft.certificates, key, { organization: event.target.value }) })} /></Field>
          <CVDateField label="Ngày cấp" value={value.issue_date} invalid={invalidDatePaths.has(`certificates.${index}.issue_date`)} onChange={(next) => changeDate(`certificates.${index}.issue_date`, () => onChange({ ...draft, certificates: updateRow<CVCertificateItem>(draft.certificates, key, { issue_date: next }) }))} />
          <CVDateField label="Ngày hết hạn" value={value.expiration_date} invalid={invalidDatePaths.has(`certificates.${index}.expiration_date`)} onChange={(next) => changeDate(`certificates.${index}.expiration_date`, () => onChange({ ...draft, certificates: updateRow<CVCertificateItem>(draft.certificates, key, { expiration_date: next }) }))} />
          <Field label="Liên kết xác thực" className="sm:col-span-2"><input className={fieldClass} type="url" value={value.credential_url ?? ''} placeholder="https://..." onChange={(event) => onChange({ ...draft, certificates: updateRow<CVCertificateItem>(draft.certificates, key, { credential_url: event.target.value }) })} /></Field>
        </div>
      </ItemCard>)}</div>
      <AddButton onClick={() => onChange({ ...draft, certificates: [...draft.certificates, newReviewRow({ name: '' })] })}>Thêm chứng chỉ</AddButton>
    </Section>

    <Section id="cv-review-languages" title="Ngoại ngữ" description="Bạn có thể nhập trình độ theo cách quen thuộc.">
      <datalist id="cv-language-levels"><option value="Cơ bản" /><option value="Giao tiếp" /><option value="Chuyên nghiệp" /><option value="Thành thạo" /><option value="Bản ngữ" /></datalist>
      <div className="space-y-3">{draft.languages.length === 0 && <EmptyHint label="ngoại ngữ" />}{draft.languages.map(({ key, value }, index) => <ItemCard key={key} label={`ngoại ngữ ${index + 1}`} onRemove={() => onChange({ ...draft, languages: removeRow(draft.languages, key) })}>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Ngôn ngữ" required><input required className={fieldClass} value={value.name} maxLength={100} onChange={(event) => onChange({ ...draft, languages: updateRow<ReviewLanguageItem>(draft.languages, key, { name: event.target.value }) })} /></Field>
          <Field label="Trình độ"><input className={fieldClass} list="cv-language-levels" pattern="BASIC|CONVERSATIONAL|PROFESSIONAL|FLUENT|NATIVE|Cơ bản|Giao tiếp|Chuyên nghiệp|Thành thạo|Bản ngữ" title="Nhập Cơ bản, Giao tiếp, Chuyên nghiệp, Thành thạo hoặc Bản ngữ" value={value.proficiency ?? ''} placeholder="Ví dụ: Giao tiếp" onChange={(event) => onChange({ ...draft, languages: updateRow<ReviewLanguageItem>(draft.languages, key, { proficiency: event.target.value }) })} /></Field>
        </div>
      </ItemCard>)}</div>
      <AddButton onClick={() => onChange({ ...draft, languages: [...draft.languages, newReviewRow({ name: '', proficiency: null })] })}>Thêm ngoại ngữ</AddButton>
    </Section>

    <section className="rounded-2xl border border-teal-200/80 bg-gradient-to-r from-teal-50/75 via-white to-white p-5 shadow-xs sm:flex sm:items-center sm:justify-between sm:gap-6 sm:p-6">
      <div>
        <h3 className="text-base font-bold text-slate-950">Lưu thông tin đã kiểm tra?</h3>
        <p className="mt-1 max-w-xl text-sm leading-6 text-slate-600">Các chỉnh sửa của bạn sẽ được dùng làm thông tin chính thức cho CV này.</p>
      </div>
      <button type="submit" disabled={submitting} className="mt-4 inline-flex h-11 w-full shrink-0 items-center justify-center rounded-xl bg-[#49BBBD] px-5 text-sm font-bold text-white shadow-xs transition-[background-color,transform] duration-[var(--motion-feedback)] ease-[var(--ease-gjob)] hover:bg-[#3fa8aa] active:bg-[#389799] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#49BBBD] focus-visible:ring-offset-2 disabled:cursor-wait disabled:opacity-60 sm:mt-0 sm:w-auto">
        {submitting ? 'Đang lưu…' : 'Lưu thông tin CV'}
      </button>
    </section>
    {submitError && <p role="alert" className="motion-error rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-800 ring-1 ring-red-100">{submitError}</p>}
  </form>
}
