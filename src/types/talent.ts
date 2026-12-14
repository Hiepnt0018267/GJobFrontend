import type { CVDateValue, CVSourceType } from './cv'
import type { JobLevel, WorkMode } from './job'

export type PublicCVSummary = {
  id: string
  title: string
  source_type: CVSourceType
  original_filename: string | null
  updated_at: string
  skills_preview: string[]
}

export type CandidatePublicProfile = {
  is_public: boolean
  headline: string | null
  industry_group_id: string | null
  industry_group_name: string | null
  job_level: JobLevel | null
  experience_years: number | null
  desired_location: string | null
  work_mode: WorkMode | null
  skills: string[]
  summary: string | null
  public_cv_id: string | null
  public_cv: PublicCVSummary | null
  published_at: string | null
  updated_at: string | null
}

export type CandidatePublicProfileUpdateRequest = {
  is_public: boolean
  public_cv_id: string | null
  headline?: string | null
  industry_group_id?: string | null
  job_level?: JobLevel | null
  experience_years?: number | null
  desired_location?: string | null
  work_mode?: WorkMode | null
  skills?: string[]
  summary?: string | null
}

export type TalentSortBy = 'updated_desc' | 'experience_desc'
export type TalentExperienceBand =
  | 'NO_EXPERIENCE'
  | 'UNDER_1_YEAR'
  | 'ONE_TO_THREE_YEARS'
  | 'THREE_TO_FIVE_YEARS'
  | 'OVER_FIVE_YEARS'

export type RecruiterTalentExperiencePreview = {
  position: string
  company_name: string | null
  period: string | null
}

export type RecruiterTalentEducationPreview = {
  school_name: string
  degree: string | null
  field_of_study: string | null
}

export type RecruiterTalentListItem = {
  candidate_id: string
  full_name: string
  avatar_url: string | null
  headline: string | null
  location: string | null
  experience_months: number | null
  experience_duration_label: string | null
  experience_total_count: number
  experience_highlights: RecruiterTalentExperiencePreview[]
  education_highlights: RecruiterTalentEducationPreview[]
  career_objective: string | null
  skills: string[]
  public_cv_id: string
  public_cv_title: string
  public_cv_source_type: CVSourceType
  published_at: string | null
  updated_at: string
}

export type RecruiterTalentListResponse = {
  items: RecruiterTalentListItem[]
  page: number
  page_size: number
  total: number
  total_pages: number
}

export type RecruiterPublicCVEducation = {
  school_name?: string
  degree?: string | null
  field_of_study?: string | null
  start_date?: CVDateValue | null
  end_date?: CVDateValue | null
  is_current?: boolean
  description?: string | null
}

export type RecruiterPublicCVExperience = {
  company_name?: string
  position?: string
  start_date?: CVDateValue | null
  end_date?: CVDateValue | null
  is_current?: boolean
  description?: string | null
}

export type RecruiterPublicCVSkill = {
  name?: string
  level?: string | null
}

export type RecruiterPublicCVProject = {
  name?: string
  role?: string | null
  start_date?: CVDateValue | null
  end_date?: CVDateValue | null
  description?: string | null
  technologies?: string[]
  project_url?: string | null
}

export type RecruiterPublicCVCertificate = {
  name?: string
  organization?: string | null
  issue_date?: CVDateValue | null
  expiration_date?: CVDateValue | null
  credential_url?: string | null
}

export type RecruiterPublicCVLanguage = {
  name?: string
  proficiency?: string | null
}

export type RecruiterPublicCVDetail = {
  id: string
  title: string
  source_type: CVSourceType
  original_filename: string | null
  mime_type: string | null
  file_size: number | null
  uploaded_at: string | null
  has_uploaded_file: boolean
  career_objective: string | null
  linkedin_url: string | null
  github_url: string | null
  portfolio_url: string | null
  educations: RecruiterPublicCVEducation[]
  experiences: RecruiterPublicCVExperience[]
  skills: RecruiterPublicCVSkill[]
  projects: RecruiterPublicCVProject[]
  certificates: RecruiterPublicCVCertificate[]
  languages: RecruiterPublicCVLanguage[]
  updated_at: string
}

export type RecruiterTalentDetail = RecruiterTalentListItem & {
  public_cv: RecruiterPublicCVDetail
}

export type RecruiterTalentSearchParams = {
  search?: string
  experience_band?: TalentExperienceBand
  skills?: string[]
  location?: string
  education?: string
  language_or_cert?: string
  company?: string
  exclude_keywords?: string[]
  sort_by?: TalentSortBy
  page?: number
  page_size?: number
}
