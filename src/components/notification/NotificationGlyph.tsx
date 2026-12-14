import {
  BellRing,
  CircleAlert,
  FileCheck2,
  FileClock,
  FileX2,
  MessageSquare,
  UserRoundCheck,
} from 'lucide-react'
import { notificationVisualCategory } from '../../utils/notification'

const categoryStyles = {
  neutral: 'bg-slate-100 text-slate-600',
  application: 'bg-[#49BBBD]/12 text-[#49BBBD]',
  status: 'bg-[#49BBBD]/12 text-[#49BBBD]',
  withdrawn: 'bg-amber-50 text-amber-700',
  approved: 'bg-[#49BBBD]/12 text-[#49BBBD]',
  rejected: 'bg-rose-50 text-rose-700',
  feedback: 'bg-indigo-50 text-indigo-700',
  connect: 'bg-[#49BBBD]/12 text-[#49BBBD]',
} as const

const neutralWorkspaceCategoryStyles = {
  ...categoryStyles,
  application: 'bg-slate-100 text-slate-700',
  status: 'bg-slate-100 text-slate-700',
  approved: 'bg-slate-100 text-slate-700',
  feedback: 'bg-slate-100 text-slate-700',
  connect: 'bg-slate-100 text-slate-800',
} as const

export type NotificationTone = 'teal' | 'neutral'

export default function NotificationGlyph({ type, compact = false, tone = 'teal' }: { type: string; compact?: boolean; tone?: NotificationTone }) {
  const category = notificationVisualCategory(type)
  const styles = tone === 'neutral' ? neutralWorkspaceCategoryStyles : categoryStyles
  const Icon = category === 'application'
    ? UserRoundCheck
    : category === 'status'
      ? FileClock
      : category === 'withdrawn'
        ? FileX2
        : category === 'approved'
          ? FileCheck2
          : category === 'rejected'
            ? CircleAlert
            : category === 'feedback' || category === 'connect'
              ? MessageSquare
              : BellRing

  return (
    <span
      data-notification-category={category}
      className={`flex shrink-0 items-center justify-center rounded-xl ${styles[category]} ${compact ? 'h-9 w-9' : 'h-11 w-11'}`}
      aria-hidden="true"
    >
      <Icon size={compact ? 17 : 20} strokeWidth={2} />
    </span>
  )
}
