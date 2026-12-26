export const candidateRouteModules = {
  home: () => import('../pages/HomePage'),
  jobs: () => import('../pages/jobs/JobListPage'),
  jobDetail: () => import('../pages/jobs/JobDetailPage'),
  company: () => import('../pages/companies/PublicCompanyPage'),
  profile: () => import('../pages/candidate/CandidateProfilePage'),
  profileEdit: () => import('../pages/candidate/CandidateProfileEditPage'),
  cvs: () => import('../pages/candidate/CandidateCVsPage'),
  cvTemplates: () => import('../pages/candidate/CandidateCVTemplatesPage'),
  cvTemplateRecommend: () => import('../pages/candidate/CandidateCVTemplateWizardPage'),
  cvTemplateRecommendResults: () => import('../pages/candidate/CandidateCVTemplateRecommendResultsPage'),
  cvCreate: () => import('../pages/candidate/CandidateCVCreatePage'),
  cvDetail: () => import('../pages/candidate/CandidateCVDetailPage'),
  cvEdit: () => import('../pages/candidate/CandidateCVEditPage'),
  applications: () => import('../pages/candidate/CandidateApplicationsPage'),
  applicationDetail: () => import('../pages/candidate/CandidateApplicationDetailPage'),
  savedHub: () => import('../pages/candidate/SavedHubPage'),
  savedJobs: () => import('../pages/candidate/SavedJobsPage'),
  followedCompanies: () => import('../pages/candidate/FollowedCompaniesPage'),
  recommendations: () => import('../pages/candidate/CandidateJobRecommendationsPage'),
  connect: () => import('../pages/candidate/CandidateConnectPage'),
  settings: () => import('../pages/candidate/CandidateSettingsPage'),
  help: () => import('../pages/help/HelpCenterPage'),
  privacy: () => import('../pages/legal/PrivacyPolicyPage'),
  terms: () => import('../pages/legal/TermsOfServicePage'),
}

type CandidateRouteLoader = () => Promise<unknown>

const candidateRoutePreloaders: Array<[RegExp, CandidateRouteLoader]> = [
  [/^\/$/, candidateRouteModules.home],
  [/^\/jobs\/[^/]+\/?$/, candidateRouteModules.jobDetail],
  [/^\/jobs\/?$/, candidateRouteModules.jobs],
  [/^\/companies\/[^/]+\/?$/, candidateRouteModules.company],
  [/^\/candidate\/profile\/edit\/?$/, candidateRouteModules.profileEdit],
  [/^\/candidate\/profile\/?$/, candidateRouteModules.profile],
  [/^\/candidate\/cvs\/templates(?:\/(?:styles|positions))?\/?$/, candidateRouteModules.cvTemplates],
  [/^\/candidate\/cvs\/ai-recommend\/results\/?$/, candidateRouteModules.cvTemplateRecommendResults],
  [/^\/candidate\/cvs\/ai-recommend\/?$/, candidateRouteModules.cvTemplateRecommend],
  [/^\/candidate\/cvs\/create\/?$/, candidateRouteModules.cvCreate],
  [/^\/candidate\/cvs\/[^/]+\/edit\/?$/, candidateRouteModules.cvEdit],
  [/^\/candidate\/cvs\/[^/]+\/?$/, candidateRouteModules.cvDetail],
  [/^\/candidate\/cvs\/?$/, candidateRouteModules.cvs],
  [/^\/candidate\/applications\/[^/]+\/?$/, candidateRouteModules.applicationDetail],
  [/^\/candidate\/applications\/?$/, candidateRouteModules.applications],
  [/^\/candidate\/saved(?:\?.*)?$/, candidateRouteModules.savedHub],
  [/^\/candidate\/saved-jobs\/?$/, candidateRouteModules.savedHub],
  [/^\/candidate\/followed-companies\/?$/, candidateRouteModules.savedHub],
  [/^\/candidate\/job-recommendations\/?$/, candidateRouteModules.recommendations],
  [/^\/candidate\/connect\/?$/, candidateRouteModules.connect],
  [/^\/candidate\/settings\/?$/, candidateRouteModules.settings],
  [/^\/help(?:\?.*)?$/, candidateRouteModules.help],
  [/^\/privacy\/?$/, candidateRouteModules.privacy],
  [/^\/terms\/?$/, candidateRouteModules.terms],
]

const warmedPaths = new Set<string>()

export function preloadCandidateRoute(pathname: string): void {
  if (warmedPaths.has(pathname)) return
  const route = candidateRoutePreloaders.find(([pattern]) => pattern.test(pathname))
  if (!route) return
  warmedPaths.add(pathname)
  void route[1]().catch(() => warmedPaths.delete(pathname))
}
