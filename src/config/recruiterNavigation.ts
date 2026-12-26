import { BriefcaseBusiness, Building2, LayoutDashboard, MessageSquare, ReceiptText, UserSearch, UsersRound, type LucideIcon } from 'lucide-react'

export type RecruiterNavigationItem = {
  label: string
  to: string
  icon: LucideIcon
  isActive: (pathname: string) => boolean
}

export type RecruiterNavigationGroup = {
  label: string
  items: RecruiterNavigationItem[]
}

const exact = (path: string) => (pathname: string) => pathname === path
const within = (path: string) => (pathname: string) => pathname === path || pathname.startsWith(`${path}/`)
const isRecruiterApplications = (pathname: string) => pathname === '/recruiter/applications' || pathname.startsWith('/recruiter/applications/') || /^\/recruiter\/jobs\/[^/]+\/applications(?:\/|$)/.test(pathname)
const isRecruiterJobs = (pathname: string) => within('/recruiter/jobs')(pathname) && !isRecruiterApplications(pathname)

export const recruiterNavigationGroups: RecruiterNavigationGroup[] = [
  { label: 'Tổng quan', items: [{ label: 'Tổng quan', to: '/recruiter', icon: LayoutDashboard, isActive: exact('/recruiter') }] },
  {
    label: 'Tuyển dụng',
    items: [
      { label: 'Tin tuyển dụng', to: '/recruiter/jobs', icon: BriefcaseBusiness, isActive: isRecruiterJobs },
      { label: 'Ứng viên', to: '/recruiter/applications', icon: UsersRound, isActive: isRecruiterApplications },
      { label: 'Tìm ứng viên', to: '/recruiter/talents', icon: UserSearch, isActive: within('/recruiter/talents') },
      { label: 'Tin nhắn', to: '/recruiter/connect', icon: MessageSquare, isActive: within('/recruiter/connect') },
    ],
  },
  {
    label: 'Doanh nghiệp',
    items: [
      { label: 'Hồ sơ công ty', to: '/recruiter/profile', icon: Building2, isActive: within('/recruiter/profile') },
      { label: 'Lịch sử giao dịch', to: '/recruiter/payments', icon: ReceiptText, isActive: within('/recruiter/payments') },
    ],
  },
]

export type RecruiterPageMeta = { title: string; context: string }

const pageMeta: Array<{ matches: (pathname: string) => boolean; meta: RecruiterPageMeta }> = [
  { matches: within('/recruiter/settings'), meta: { title: 'Cài đặt', context: 'Tài khoản' } },
  { matches: exact('/recruiter/payments'), meta: { title: 'Lịch sử giao dịch', context: 'Doanh nghiệp' } },
  { matches: within('/recruiter/payments'), meta: { title: 'Thanh toán dịch vụ', context: 'Nhà tuyển dụng' } },
  { matches: within('/recruiter/plans'), meta: { title: 'Quản lý dịch vụ', context: 'Nhà tuyển dụng' } },
  { matches: exact('/recruiter'), meta: { title: 'Tổng quan', context: 'Khu vực nhà tuyển dụng' } },
  { matches: exact('/recruiter/notifications'), meta: { title: 'Thông báo', context: 'Khu vực nhà tuyển dụng' } },
  { matches: exact('/recruiter/jobs/create'), meta: { title: 'Đăng tin tuyển dụng', context: 'Tuyển dụng' } },
  { matches: (pathname) => /^\/recruiter\/jobs\/[^/]+\/edit$/.test(pathname), meta: { title: 'Chỉnh sửa tin tuyển dụng', context: 'Tuyển dụng' } },
  { matches: exact('/recruiter/jobs'), meta: { title: 'Tin tuyển dụng', context: 'Tuyển dụng' } },
  { matches: isRecruiterApplications, meta: { title: 'Ứng viên', context: 'Tuyển dụng' } },
  { matches: exact('/recruiter/talents'), meta: { title: 'Tìm ứng viên', context: 'Tuyển dụng' } },
  { matches: within('/recruiter/talents'), meta: { title: 'Hồ sơ ứng viên công khai', context: 'Tuyển dụng' } },
  { matches: within('/recruiter/connect'), meta: { title: 'GJob Connect', context: 'Tuyển dụng' } },
  { matches: within('/recruiter/jobs'), meta: { title: 'Chi tiết tin tuyển dụng', context: 'Tuyển dụng' } },
  { matches: exact('/recruiter/profile/edit'), meta: { title: 'Cập nhật hồ sơ công ty', context: 'Doanh nghiệp' } },
  { matches: within('/recruiter/profile'), meta: { title: 'Hồ sơ công ty', context: 'Doanh nghiệp' } },
]

export function getRecruiterPageMeta(pathname: string): RecruiterPageMeta {
  return pageMeta.find(({ matches }) => matches(pathname))?.meta ?? { title: 'Khu vực nhà tuyển dụng', context: 'GJob' }
}
