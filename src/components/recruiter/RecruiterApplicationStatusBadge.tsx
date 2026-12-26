import type { RecruiterApplicationStatus } from '../../types/recruiterApplication'
import { recruiterApplicationStatusLabels } from '../../utils/recruiterApplicationDisplay'

type Props = { status: RecruiterApplicationStatus }

const styles: Record<RecruiterApplicationStatus, string> = {
  SUBMITTED: 'bg-slate-100 text-[#1C1C1C] ring-black/[0.08]',
  REVIEWING: 'bg-amber-50 text-amber-800 ring-amber-200',
  SHORTLISTED: 'bg-[#49BBBD]/12 text-[#2b8789] ring-[#49BBBD]/30',
  REJECTED: 'bg-red-50 text-red-800 ring-red-200',
  HIRED: 'bg-[#49BBBD] text-white ring-[#49BBBD]/25',
  WITHDRAWN: 'bg-slate-100 text-slate-700 ring-slate-200',
}

export default function RecruiterApplicationStatusBadge({ status }: Props) {
  return <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-bold ring-1 ring-inset ${styles[status]}`}>{recruiterApplicationStatusLabels[status]}</span>
}
