import {
  AlertCircle,
  ArrowRight,
  Calendar,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Copy,
  CreditCard,
  Landmark,
  LoaderCircle,
  Package,
  Printer,
  ReceiptText,
  RefreshCw,
  Search,
  ShieldCheck,
  X,
  XCircle,
} from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import { useDataRefreshVersion } from '../../hooks/useDataRefreshVersion'
import { usePaginatedQuery } from '../../hooks/usePaginatedQuery'
import { useRecruiterSubscription } from '../../hooks/useRecruiterSubscription'
import { useToast } from '../../hooks/useToast'
import { subscriptionService } from '../../services/subscriptionService'
import type {
  PaymentOrder,
  PaymentOrderStatus,
  RecruiterPaymentOrderItem,
} from '../../types/subscription'
import { paymentErrorMessage } from '../../utils/apiError'
import { copyPaymentValue, paymentOrderPath } from '../../utils/payment'
import { printPaymentInvoice } from '../../utils/printPaymentInvoice'
import { billingPeriodLabel, formatSubscriptionDate, formatVnd } from '../../utils/subscription'

const PAGE_SIZE = 10

type StatusFilterValue = 'ALL' | PaymentOrderStatus

const STATUS_FILTERS: Array<{ value: StatusFilterValue; label: string }> = [
  { value: 'ALL', label: 'Tất cả' },
  { value: 'PAID', label: 'Đã thanh toán' },
  { value: 'PENDING', label: 'Chờ thanh toán' },
  { value: 'EXPIRED', label: 'Hết hạn' },
  { value: 'CANCELLED', label: 'Đã hủy' },
]

function formatDateTime(value: string | null | undefined): string {
  if (!value) return '—'
  const parsed = new Date(value)
  if (Number.isNaN(parsed.getTime())) return value
  return new Intl.DateTimeFormat('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(parsed)
}

function localDateStartIso(dateValue: string): string | undefined {
  if (!dateValue) return undefined
  const [year, month, day] = dateValue.split('-').map(Number)
  if (!year || !month || !day) return undefined
  return new Date(year, month - 1, day, 0, 0, 0, 0).toISOString()
}

function localDateNextDayIso(dateValue: string): string | undefined {
  if (!dateValue) return undefined
  const [year, month, day] = dateValue.split('-').map(Number)
  if (!year || !month || !day) return undefined
  return new Date(year, month - 1, day + 1, 0, 0, 0, 0).toISOString()
}

function dispositionLabel(disposition: string): string {
  if (disposition === 'APPLIED') return 'Đã khớp & kích hoạt gói'
  if (disposition === 'DUPLICATE') return 'Trùng lặp'
  if (disposition === 'AMOUNT_MISMATCH') return 'Sai số tiền'
  if (disposition === 'ACCOUNT_MISMATCH') return 'Sai tài khoản nhận'
  if (disposition === 'ORDER_EXPIRED') return 'Chuyển sau khi đơn hết hạn'
  if (disposition === 'ORDER_CANCELLED') return 'Chuyển vào đơn đã hủy'
  return disposition
}

function StatusBadge({ status }: { status: PaymentOrderStatus }) {
  if (status === 'PAID') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200/80">
        <CheckCircle2 size={13} aria-hidden="true" />
        Đã thanh toán
      </span>
    )
  }
  if (status === 'PENDING') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800 ring-1 ring-amber-200/80">
        <Clock3 size={13} aria-hidden="true" />
        Chờ thanh toán
      </span>
    )
  }
  if (status === 'EXPIRED') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600 ring-1 ring-slate-200">
        <Clock3 size={13} aria-hidden="true" />
        Hết hạn
      </span>
    )
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600 ring-1 ring-slate-200">
      <XCircle size={13} aria-hidden="true" />
      Đã hủy
    </span>
  )
}

type OrderDetailModalProps = {
  summaryOrder: RecruiterPaymentOrderItem
  onClose: () => void
}

function OrderDetailModal({ summaryOrder, onClose }: OrderDetailModalProps) {
  const { user } = useAuth()
  const toast = useToast()
  const [detail, setDetail] = useState<PaymentOrder | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [copiedKey, setCopiedKey] = useState<string | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    void subscriptionService
      .getPaymentOrder(summaryOrder.id, controller.signal)
      .then((res) => {
        if (!controller.signal.aborted) {
          setDetail(res)
          setError(null)
        }
      })
      .catch((err: unknown) => {
        if (!controller.signal.aborted) {
          setError(paymentErrorMessage(err, 'read'))
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })
    return () => controller.abort()
  }, [summaryOrder.id])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  const copyText = async (key: string, value: string) => {
    try {
      if (!navigator.clipboard?.writeText) throw new Error('Clipboard unavailable')
      await copyPaymentValue(value, (text) => navigator.clipboard.writeText(text))
      setCopiedKey(key)
      toast.success('Đã sao chép')
      window.setTimeout(() => setCopiedKey((cur) => (cur === key ? null : cur)), 1600)
    } catch {
      toast.error('Không thể sao chép tự động.')
    }
  }

  const effectiveStatus = detail?.status ?? summaryOrder.status
  const transactions = detail?.transactions ?? []

  const handlePrintInvoice = () => {
    const ok = printPaymentInvoice({
      summaryOrder,
      detail,
      customerName: user?.full_name,
      customerEmail: user?.email,
    })
    if (!ok) toast.error('Không thể mở hộp thoại in trên trình duyệt này.')
  }

  const modalNode = (
    <div
      className="motion-backdrop fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-[2px]"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="payment-receipt-title"
        className="motion-dialog flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl bg-white shadow-2xl ring-1 ring-slate-200"
      >
        {/* Modal Header */}
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 px-6 py-5">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-slate-400">
              Biên lai &amp; Chi tiết đơn thanh toán
            </p>
            <div className="mt-1.5 flex flex-wrap items-center gap-2.5">
              <h2 id="payment-receipt-title" className="text-xl font-bold text-slate-950">
                {detail?.plan.name ?? summaryOrder.plan_name}
              </h2>
              <StatusBadge status={effectiveStatus} />
            </div>
            <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span>Mã giao dịch:</span>
              <span className="font-mono font-semibold text-slate-800">{summaryOrder.payment_code}</span>
              <button
                type="button"
                onClick={() => void copyText('code', summaryOrder.payment_code)}
                className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[11px] font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900"
              >
                {copiedKey === 'code' ? <Check size={11} /> : <Copy size={11} />}
                {copiedKey === 'code' ? 'Đã chép' : 'Sao chép'}
              </button>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng chi tiết đơn"
            className="cursor-pointer rounded-full p-2 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
          >
            <X size={18} />
          </button>
        </div>

        {/* Modal Body */}
        <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5 text-sm">
          {/* Amount & Plan Breakdown */}
          <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 sm:p-5">
            <div className="flex flex-wrap items-baseline justify-between gap-3 border-b border-slate-200/70 pb-4">
              <div>
                <p className="text-xs font-medium text-slate-500">Tổng số tiền đơn hàng</p>
                <p className="mt-1 text-2xl font-extrabold tracking-tight text-slate-950">
                  {formatVnd(detail?.amount ?? summaryOrder.amount)}
                </p>
              </div>
              {summaryOrder.discount_percent > 0 && (
                <div className="text-right text-xs">
                  <p className="text-slate-400 line-through">
                    {formatVnd(detail?.original_amount ?? summaryOrder.original_amount)}
                  </p>
                  <p className="mt-0.5 font-semibold text-emerald-700">
                    Tiết kiệm {formatVnd(detail?.discount_amount ?? summaryOrder.discount_amount)} (-
                    {summaryOrder.discount_percent}%)
                  </p>
                </div>
              )}
            </div>

            <dl className="mt-4 grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
              <div>
                <dt className="text-slate-400">Gói dịch vụ</dt>
                <dd className="mt-0.5 font-semibold text-slate-900">
                  {summaryOrder.plan_name} ({summaryOrder.plan_code})
                </dd>
              </div>
              <div>
                <dt className="text-slate-400">Chu kỳ &amp; Thời hạn</dt>
                <dd className="mt-0.5 font-semibold text-slate-900">
                  {billingPeriodLabel(summaryOrder.billing_period)} · {summaryOrder.duration_days} ngày
                </dd>
              </div>
              <div>
                <dt className="text-slate-400">Mã đơn hệ thống</dt>
                <dd className="mt-0.5 break-all font-mono text-[11px] font-medium text-slate-700">
                  {summaryOrder.id}
                </dd>
              </div>
              <div>
                <dt className="text-slate-400">Đơn vị tiền tệ</dt>
                <dd className="mt-0.5 font-semibold text-slate-900">{summaryOrder.currency}</dd>
              </div>
            </dl>
          </div>

          {/* Timeline */}
          <div className="rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Mốc thời gian xử lý
            </h3>
            <dl className="mt-3 grid grid-cols-1 gap-3 text-xs sm:grid-cols-3">
              <div>
                <dt className="text-slate-400">Thời điểm tạo đơn</dt>
                <dd className="mt-1 font-semibold text-slate-900">
                  {formatDateTime(detail?.created_at ?? summaryOrder.created_at)}
                </dd>
              </div>
              <div>
                <dt className="text-slate-400">Hạn thanh toán</dt>
                <dd className="mt-1 font-semibold text-slate-900">
                  {formatDateTime(detail?.expires_at ?? summaryOrder.expires_at)}
                </dd>
              </div>
              <div>
                <dt className="text-slate-400">Thanh toán thành công</dt>
                <dd className="mt-1 font-semibold text-emerald-700">
                  {formatDateTime(detail?.paid_at ?? summaryOrder.paid_at)}
                </dd>
              </div>
            </dl>
          </div>

          {/* Bank & SePay Details */}
          {loading ? (
            <div className="flex items-center justify-center gap-2 rounded-2xl border border-slate-200/80 bg-slate-50 py-6 text-xs text-slate-500">
              <LoaderCircle size={15} className="animate-spin" />
              Đang tải thông tin ngân hàng &amp; đối soát SePay...
            </div>
          ) : error ? (
            <div className="flex items-start gap-2 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
              <AlertCircle size={15} className="mt-0.5 shrink-0" />
              <span>Không tải được đầy đủ chi tiết ngân hàng: {error}</span>
            </div>
          ) : detail ? (
            <>
              <div className="rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-5">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-400">
                  <Landmark size={14} />
                  <span>Thông tin tài khoản thụ hưởng (SePay)</span>
                </div>
                <dl className="mt-3 grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
                  <div>
                    <dt className="text-slate-400">Ngân hàng</dt>
                    <dd className="mt-0.5 font-semibold text-slate-900">{detail.bank.bank_name}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-400">Chủ tài khoản</dt>
                    <dd className="mt-0.5 font-semibold text-slate-900">{detail.bank.account_name}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-400">Số tài khoản</dt>
                    <dd className="mt-0.5 font-mono font-semibold text-slate-900">
                      {detail.bank.account_number}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-400">Nội dung chuyển khoản</dt>
                    <dd className="mt-0.5 font-mono font-semibold text-slate-900">
                      {detail.transfer_content}
                    </dd>
                  </div>
                </dl>
              </div>

              {transactions.length > 0 && (
                <div className="rounded-2xl border border-emerald-200/80 bg-emerald-50/50 p-4 sm:p-5">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-800">
                    <ShieldCheck size={14} />
                    <span>Giao dịch ngân hàng đã ghi nhận ({transactions.length})</span>
                  </div>
                  <div className="mt-3 space-y-2.5">
                    {transactions.map((tx) => (
                      <div
                        key={tx.id}
                        className="rounded-xl border border-emerald-200/70 bg-white p-3 text-xs"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-semibold text-slate-900">
                            {formatVnd(tx.amount)} · {tx.provider}
                          </span>
                          <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                            {dispositionLabel(tx.disposition)}
                          </span>
                        </div>
                        <div className="mt-2 grid grid-cols-1 gap-1.5 text-slate-500 sm:grid-cols-2">
                          <p>
                            Mã SePay:{' '}
                            <span className="font-mono font-medium text-slate-800">
                              {tx.provider_transaction_id}
                            </span>
                          </p>
                          <p>
                            Mã tham chiếu:{' '}
                            <span className="font-mono font-medium text-slate-800">
                              {tx.reference_code || '—'}
                            </span>
                          </p>
                          <p className="sm:col-span-2">
                            Thời gian ngân hàng ghi nhận:{' '}
                            <span className="font-medium text-slate-800">
                              {formatDateTime(tx.transaction_date)}
                            </span>
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          ) : null}
        </div>

        {/* Modal Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 bg-slate-50/60 px-6 py-4">
          <div className="text-xs text-slate-500">
            Cần hỗ trợ đối soát? Liên hệ{' '}
            <a href="mailto:hiepbosv2@gmail.com" className="font-medium text-slate-800 hover:underline">
              hiepbosv2@gmail.com
            </a>
          </div>
          <div className="flex items-center gap-2">
            {effectiveStatus === 'PAID' && (
              <button
                type="button"
                disabled={loading}
                onClick={handlePrintInvoice}
                className="btn-press cursor-pointer inline-flex items-center gap-1.5 rounded-xl bg-[#49BBBD] px-4 py-2 text-xs font-semibold text-white shadow-2xs transition-colors hover:bg-[#35A7A9] disabled:cursor-not-allowed disabled:opacity-60"
              >
                <Printer size={14} aria-hidden="true" />
                In hóa đơn
              </button>
            )}
            {(effectiveStatus === 'EXPIRED' || effectiveStatus === 'CANCELLED') && (
              <Link
                to="/recruiter/plans"
                onClick={onClose}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#49BBBD] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#35A7A9]"
              >
                Tạo đơn mới
                <ArrowRight size={13} />
              </Link>
            )}
            <button
              type="button"
              onClick={onClose}
              className="cursor-pointer rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100"
            >
              Đóng
            </button>
          </div>
        </div>
      </section>
    </div>
  )

  return typeof document !== 'undefined' ? createPortal(modalNode, document.body) : modalNode
}

type OrderActionProps = {
  order: RecruiterPaymentOrderItem
  onInspect: (order: RecruiterPaymentOrderItem) => void
}

function OrderAction({ order, onInspect }: OrderActionProps) {
  if (order.status === 'PENDING') {
    return (
      <Link
        to={paymentOrderPath(order.id)}
        className="btn-press inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#49BBBD] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#35A7A9]"
      >
        Tiếp tục thanh toán
        <ArrowRight size={13} aria-hidden="true" />
      </Link>
    )
  }
  return (
    <button
      type="button"
      onClick={() => onInspect(order)}
      className="cursor-pointer inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50 hover:text-slate-950"
    >
      Xem chi tiết
    </button>
  )
}

export default function RecruiterPaymentHistoryPage() {
  const refreshVersion = useDataRefreshVersion()
  const subscription = useRecruiterSubscription()
  const [searchInput, setSearchInput] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [statusFilter, setStatusFilter] = useState<StatusFilterValue>('ALL')
  const [page, setPage] = useState(1)
  const [selectedOrder, setSelectedOrder] = useState<RecruiterPaymentOrderItem | null>(null)

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim())
      setPage(1)
    }, 280)
    return () => window.clearTimeout(timer)
  }, [searchInput])

  const dateFromIso = localDateStartIso(dateFrom)
  const dateToIso = localDateNextDayIso(dateTo)

  const fetcher = useCallback(
    (signal: AbortSignal) =>
      subscriptionService.getRecruiterPaymentOrders(
        {
          search: debouncedSearch || undefined,
          order_status: statusFilter === 'ALL' ? undefined : statusFilter,
          date_from: dateFromIso,
          date_to: dateToIso,
          page,
          page_size: PAGE_SIZE,
        },
        signal,
      ),
    [debouncedSearch, statusFilter, dateFromIso, dateToIso, page],
  )

  const query = usePaginatedQuery({
    queryKey: `recruiter-payment-orders:${debouncedSearch}:${statusFilter}:${dateFrom}:${dateTo}:${page}`,
    refreshKey: refreshVersion,
    fetcher,
  })

  const data = query.data
  const items = data?.items ?? []
  const summary = data?.summary
  const total = data?.total ?? 0
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE))
  const effectivePlan = subscription.data?.effective_plan
  const activeSub = subscription.data?.subscription
  const hasFilters = Boolean(debouncedSearch || statusFilter !== 'ALL' || dateFrom || dateTo)

  const resetFilters = () => {
    setSearchInput('')
    setDebouncedSearch('')
    setDateFrom('')
    setDateTo('')
    setStatusFilter('ALL')
    setPage(1)
  }

  return (
    <main className="min-h-[calc(100vh-68px)] bg-white px-4 py-7 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl space-y-6">
        {/* ── Page Header ── */}
        <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-950 sm:text-[28px]">
              Lịch sử giao dịch
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Theo dõi các đơn nâng cấp gói dịch vụ, trạng thái chuyển khoản SePay và biên lai thanh toán.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                query.refetch()
                subscription.refetch()
              }}
              className="cursor-pointer inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50"
            >
              <RefreshCw size={15} className={query.isFetching ? 'animate-spin' : ''} aria-hidden="true" />
              Làm mới
            </button>
            <Link
              to="/recruiter/plans"
              className="btn-press inline-flex items-center gap-2 rounded-xl bg-[#49BBBD] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#35A7A9]"
            >
              <Package size={15} aria-hidden="true" />
              Xem gói dịch vụ
            </Link>
          </div>
        </header>

        {/* ── Summary KPI Cards ── */}
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-3" aria-label="Tổng quan thanh toán">
          <div className="rounded-2xl bg-[#E3F5FF]/70 p-5 ring-1 ring-slate-200/60">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-600">
              <span>Gói hiện tại</span>
              <Package size={16} className="text-slate-700" aria-hidden="true" />
            </div>
            <p className="mt-3 text-2xl font-extrabold tracking-tight text-slate-950">
              {effectivePlan ? effectivePlan.code : '—'}
            </p>
            <p className="mt-1.5 text-xs text-slate-600">
              {activeSub?.expires_at
                ? `Hiệu lực đến ${formatSubscriptionDate(activeSub.expires_at)}`
                : effectivePlan?.code === 'FREE'
                  ? 'Gói miễn phí mặc định'
                  : 'Đang hoạt động'}
            </p>
          </div>

          <div className="rounded-2xl bg-[#E5ECF6]/75 p-5 ring-1 ring-slate-200/60">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-600">
              <span>Đơn đã thanh toán</span>
              <ReceiptText size={16} className="text-slate-700" aria-hidden="true" />
            </div>
            <div className="mt-3 flex items-baseline gap-2.5">
              <p className="text-2xl font-extrabold tracking-tight text-slate-950">
                {summary ? summary.paid_orders : '—'}
              </p>
              {summary && summary.pending_orders > 0 && (
                <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800">
                  {summary.pending_orders} đang chờ
                </span>
              )}
            </div>
            <p className="mt-1.5 text-xs text-slate-600">
              {summary ? `Tổng ${summary.total_orders} đơn đã tạo` : 'Đang cập nhật thống kê'}
            </p>
          </div>

          <div className="rounded-2xl bg-slate-50 p-5 ring-1 ring-slate-200/80">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-600">
              <span>Tổng chi tiêu</span>
              <CreditCard size={16} className="text-slate-700" aria-hidden="true" />
            </div>
            <p className="mt-3 text-2xl font-extrabold tracking-tight text-slate-950">
              {summary ? formatVnd(summary.total_spent) : '—'}
            </p>
            <p className="mt-1.5 text-xs text-slate-500">
              Tính trên các giao dịch đã thanh toán thành công
            </p>
          </div>
        </section>

        {/* ── Search, Date Range & Status Filter Bar ── */}
        <section className="space-y-3 rounded-2xl border border-slate-200/80 bg-white p-4">
          <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
            <div className="flex flex-1 flex-col gap-2.5 sm:flex-row sm:items-center">
              {/* Search Box */}
              <div className="relative flex-1 sm:max-w-xs">
                <Search
                  size={16}
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Tìm mã giao dịch (GJOB...) hoặc tên gói"
                  aria-label="Tìm kiếm đơn thanh toán"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 outline-none transition-colors focus:border-slate-400 focus:bg-white"
                />
              </div>

              {/* Date Range Filter */}
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative flex items-center rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-600 transition-colors focus-within:border-slate-400 focus-within:bg-white">
                  <Calendar size={14} className="mr-1.5 shrink-0 text-slate-400" aria-hidden="true" />
                  <label htmlFor="payment-date-from" className="mr-1.5 shrink-0 font-medium text-slate-500">
                    Từ
                  </label>
                  <input
                    id="payment-date-from"
                    type="date"
                    value={dateFrom}
                    max={dateTo || undefined}
                    onChange={(e) => {
                      setDateFrom(e.target.value)
                      setPage(1)
                    }}
                    className="bg-transparent text-xs font-medium text-slate-800 outline-none"
                  />
                </div>

                <div className="relative flex items-center rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-600 transition-colors focus-within:border-slate-400 focus-within:bg-white">
                  <Calendar size={14} className="mr-1.5 shrink-0 text-slate-400" aria-hidden="true" />
                  <label htmlFor="payment-date-to" className="mr-1.5 shrink-0 font-medium text-slate-500">
                    Đến
                  </label>
                  <input
                    id="payment-date-to"
                    type="date"
                    value={dateTo}
                    min={dateFrom || undefined}
                    onChange={(e) => {
                      setDateTo(e.target.value)
                      setPage(1)
                    }}
                    className="bg-transparent text-xs font-medium text-slate-800 outline-none"
                  />
                </div>

                {(dateFrom || dateTo) && (
                  <button
                    type="button"
                    onClick={() => {
                      setDateFrom('')
                      setDateTo('')
                      setPage(1)
                    }}
                    className="cursor-pointer inline-flex items-center gap-1 rounded-xl px-2.5 py-2 text-xs font-medium text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900"
                    title="Xóa lọc ngày"
                  >
                    <X size={13} aria-hidden="true" />
                    Xóa ngày
                  </button>
                )}
              </div>
            </div>

            {/* Status Filter Pills */}
            <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Lọc theo trạng thái đơn">
              {STATUS_FILTERS.map((filter) => {
                const active = statusFilter === filter.value
                return (
                  <button
                    key={filter.value}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      setStatusFilter(filter.value)
                      setPage(1)
                    }}
                    className={`cursor-pointer rounded-xl px-3 py-2 text-xs font-semibold transition-colors ${
                      active
                        ? 'bg-[#49BBBD] text-white shadow-xs'
                        : 'bg-slate-100/80 text-slate-600 hover:bg-slate-200/70 hover:text-slate-900'
                    }`}
                  >
                    {filter.label}
                  </button>
                )
              })}
            </div>
          </div>
        </section>

        {/* ── Orders List / States ── */}
        {query.isInitialLoading ? (
          <section className="space-y-3" aria-label="Đang tải lịch sử giao dịch">
            {[1, 2, 3, 4].map((key) => (
              <div key={key} className="h-16 animate-pulse rounded-2xl bg-slate-100" />
            ))}
          </section>
        ) : query.error && !data ? (
          <section
            role="alert"
            className="rounded-2xl border border-red-200 bg-red-50/60 px-6 py-10 text-center"
          >
            <AlertCircle className="mx-auto text-red-600" size={30} />
            <p className="mt-3 text-sm font-medium text-red-900">
              {paymentErrorMessage(query.error, 'read')}
            </p>
            <button
              type="button"
              onClick={() => query.refetch()}
              className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[#49BBBD] px-4 py-2 text-xs font-semibold text-white hover:bg-[#35A7A9]"
            >
              <RefreshCw size={14} />
              Thử lại
            </button>
          </section>
        ) : items.length === 0 ? (
          <section className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/60 px-6 py-14 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-slate-500 shadow-xs ring-1 ring-slate-200/80">
              <ReceiptText size={22} aria-hidden="true" />
            </div>
            <h2 className="mt-4 text-base font-semibold text-slate-900">
              {hasFilters ? 'Không tìm thấy giao dịch phù hợp' : 'Chưa có lịch sử giao dịch nào'}
            </h2>
            <p className="mt-1.5 text-sm text-slate-500">
              {hasFilters
                ? 'Hãy thử thay đổi khoảng thời gian, từ khóa tìm kiếm hoặc trạng thái đơn.'
                : 'Khi bạn đăng ký nâng cấp gói dịch vụ tuyển dụng, các đơn thanh toán sẽ hiển thị tại đây.'}
            </p>
            <div className="mt-5 flex justify-center gap-2.5">
              {hasFilters ? (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="cursor-pointer rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Xóa bộ lọc
                </button>
              ) : (
                <Link
                  to="/recruiter/plans"
                  className="btn-press inline-flex items-center gap-2 rounded-xl bg-[#49BBBD] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#35A7A9]"
                >
                  Khám phá gói dịch vụ
                  <ArrowRight size={15} aria-hidden="true" />
                </Link>
              )}
            </div>
          </section>
        ) : (
          <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white">
            {/* Desktop Table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/70 text-xs font-semibold uppercase tracking-wider text-slate-500">
                    <th className="px-5 py-3.5">Mã giao dịch</th>
                    <th className="px-5 py-3.5">Gói dịch vụ</th>
                    <th className="px-5 py-3.5">Số tiền</th>
                    <th className="px-5 py-3.5">Trạng thái</th>
                    <th className="px-5 py-3.5">Thời gian</th>
                    <th className="px-5 py-3.5 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {items.map((order) => (
                    <tr key={order.id} className="transition-colors hover:bg-slate-50/70">
                      <td className="px-5 py-4 align-middle">
                        <span className="font-mono text-xs font-semibold text-slate-900">
                          {order.payment_code}
                        </span>
                      </td>
                      <td className="px-5 py-4 align-middle">
                        <p className="font-semibold text-slate-900">{order.plan_name}</p>
                        <p className="mt-0.5 text-xs text-slate-500">
                          {order.plan_code} · {billingPeriodLabel(order.billing_period)} ({order.duration_days} ngày)
                        </p>
                      </td>
                      <td className="px-5 py-4 align-middle">
                        <p className="font-semibold text-slate-950">{formatVnd(order.amount)}</p>
                        {order.discount_percent > 0 && (
                          <div className="mt-0.5 flex items-center gap-1.5 text-xs">
                            <span className="text-slate-400 line-through">
                              {formatVnd(order.original_amount)}
                            </span>
                            <span className="rounded-full bg-red-50 px-1.5 py-0.5 text-[10px] font-bold text-red-600">
                              -{order.discount_percent}%
                            </span>
                          </div>
                        )}
                      </td>
                      <td className="px-5 py-4 align-middle">
                        <StatusBadge status={order.status} />
                      </td>
                      <td className="px-5 py-4 align-middle text-xs text-slate-600">
                        {order.paid_at ? (
                          <div>
                            <p className="font-medium text-slate-800">{formatDateTime(order.paid_at)}</p>
                            <p className="mt-0.5 text-slate-400">Thanh toán thành công</p>
                          </div>
                        ) : (
                          <div>
                            <p className="font-medium text-slate-800">{formatDateTime(order.created_at)}</p>
                            <p className="mt-0.5 text-slate-400">
                              {order.status === 'PENDING'
                                ? `Hết hạn ${formatDateTime(order.expires_at)}`
                                : 'Ngày tạo đơn'}
                            </p>
                          </div>
                        )}
                      </td>
                      <td className="px-5 py-4 text-right align-middle">
                        <OrderAction order={order} onInspect={setSelectedOrder} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Cards */}
            <div className="divide-y divide-slate-100 md:hidden">
              {items.map((order) => (
                <div key={order.id} className="space-y-3 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-mono text-xs font-semibold text-slate-500">
                        {order.payment_code}
                      </p>
                      <p className="mt-0.5 font-semibold text-slate-950">{order.plan_name}</p>
                    </div>
                    <StatusBadge status={order.status} />
                  </div>
                  <div className="flex items-end justify-between gap-3 text-sm">
                    <div>
                      <p className="font-bold text-slate-950">{formatVnd(order.amount)}</p>
                      <p className="text-xs text-slate-500">
                        {formatDateTime(order.paid_at ?? order.created_at)}
                      </p>
                    </div>
                    <OrderAction order={order} onInspect={setSelectedOrder} />
                  </div>
                </div>
              ))}
            </div>

            {/* Pagination Footer */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between border-t border-slate-100 px-5 py-3.5 text-xs text-slate-500">
                <span>
                  Trang <strong className="text-slate-800">{page}</strong> / {totalPages} ({total} đơn)
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    <ChevronLeft size={14} />
                    Trước
                  </button>
                  <button
                    type="button"
                    disabled={page >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    Sau
                    <ChevronRight size={14} />
                  </button>
                </div>
              </div>
            )}
          </section>
        )}
      </div>

      {selectedOrder && (
        <OrderDetailModal
          summaryOrder={selectedOrder}
          onClose={() => setSelectedOrder(null)}
        />
      )}
    </main>
  )
}
