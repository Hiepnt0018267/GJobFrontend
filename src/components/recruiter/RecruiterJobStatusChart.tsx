import InteractiveDonutChart, { type DashboardChartNavigate, type DashboardChartItem } from '../dashboard/InteractiveDonutChart'
import type { RecruiterDashboardSummary } from '../../types/recruiter'

export default function RecruiterJobStatusChart({ summary, onNavigate }: {
  summary: RecruiterDashboardSummary
  onNavigate?: DashboardChartNavigate
}) {
  const items: DashboardChartItem[] = [
    { label: 'Đã duyệt', value: summary.approved_jobs, color: '#49BBBD', to: '/recruiter/jobs?status=APPROVED' },
    { label: 'Chờ duyệt', value: summary.pending_jobs, color: '#38BDF8', to: '/recruiter/jobs?status=PENDING' },
    { label: 'Đã đóng', value: summary.closed_jobs, color: '#94A3B8', to: '/recruiter/jobs?status=CLOSED' },
    { label: 'Bị từ chối', value: summary.rejected_jobs, color: '#FDA4AF', to: '/recruiter/jobs?status=REJECTED' },
  ]

  return (
    <InteractiveDonutChart
      items={items}
      total={summary.total_jobs}
      totalLabel="tin tuyển dụng"
      ariaLabel="Phân bổ trạng thái tin tuyển dụng của nhà tuyển dụng"
      onNavigate={onNavigate}
    />
  )
}
