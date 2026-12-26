import type { AdminPaymentOrder, AdminPaymentOrderDetail, AdminPaymentTransaction } from '../types/adminPayment'
import type { BillingPeriod, PaymentOrder, RecruiterPaymentOrderItem } from '../types/subscription'
import { billingPeriodLabel, formatVnd } from './subscription'

type PrintInvoiceParams = {
  summaryOrder: RecruiterPaymentOrderItem
  detail: PaymentOrder | null
  customerName?: string | null
  customerEmail?: string | null
}

function escapeHtml(value: string | number | null | undefined): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function formatDateTime(value: string | null | undefined): string {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return new Intl.DateTimeFormat('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date)
}

export function buildPaymentInvoiceHtml({
  summaryOrder,
  detail,
  customerName,
  customerEmail,
}: PrintInvoiceParams): string {
  const planName = detail?.plan.name ?? summaryOrder.plan_name
  const planCode = detail?.plan.code ?? summaryOrder.plan_code
  const billingPeriod = billingPeriodLabel(detail?.plan.billing_period ?? summaryOrder.billing_period)
  const durationDays = detail?.plan.duration_days ?? summaryOrder.duration_days
  const amountFormatted = formatVnd(detail?.amount ?? summaryOrder.amount)
  const currency = detail?.currency ?? summaryOrder.currency
  const paymentCode = detail?.payment_code ?? summaryOrder.payment_code
  const orderId = detail?.id ?? summaryOrder.id
  const createdAt = formatDateTime(detail?.created_at ?? summaryOrder.created_at)
  const paidAt = formatDateTime(detail?.paid_at ?? summaryOrder.paid_at)
  const printedAt = formatDateTime(new Date().toISOString())
  const transactions = detail?.transactions ?? []

  const bankSection = detail?.bank
    ? `
      <div class="section">
        <div class="section-title">Thông tin chuyển khoản thụ hưởng (SePay)</div>
        <div class="grid-2">
          <div><span class="label">Ngân hàng</span><div class="value">${escapeHtml(detail.bank.bank_name)}</div></div>
          <div><span class="label">Chủ tài khoản</span><div class="value">${escapeHtml(detail.bank.account_name)}</div></div>
          <div><span class="label">Số tài khoản</span><div class="value mono">${escapeHtml(detail.bank.account_number)}</div></div>
          <div><span class="label">Nội dung chuyển khoản</span><div class="value mono">${escapeHtml(detail.transfer_content)}</div></div>
        </div>
      </div>
    `
    : ''

  const txSection =
    transactions.length > 0
      ? `
      <div class="section">
        <div class="section-title">Lịch sử đối soát giao dịch ngân hàng</div>
        <table class="table">
          <thead>
            <tr>
              <th>Mã tham chiếu</th>
              <th>Cổng / Ngân hàng</th>
              <th>Thời gian</th>
              <th class="right">Số tiền nhận</th>
            </tr>
          </thead>
          <tbody>
            ${transactions
              .map(
                (tx) => `
              <tr>
                <td class="mono">${escapeHtml(tx.reference_code || tx.provider_transaction_id)}</td>
                <td>${escapeHtml(tx.provider || 'SePay')}</td>
                <td>${escapeHtml(formatDateTime(tx.transaction_date))}</td>
                <td class="right bold">${escapeHtml(formatVnd(tx.amount))}</td>
              </tr>
            `,
              )
              .join('')}
          </tbody>
        </table>
      </div>
    `
      : ''

  return `<!doctype html>
<html lang="vi">
<head>
  <meta charset="utf-8" />
  <title>Hoa-don-${escapeHtml(paymentCode)}</title>
  <style>
    @page { size: A4; margin: 16mm; }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: 'Segoe UI', Inter, -apple-system, BlinkMacSystemFont, Roboto, sans-serif;
      color: #0f172a;
      background: #ffffff;
      font-size: 13px;
      line-height: 1.5;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    .sheet {
      max-width: 760px;
      margin: 0 auto;
    }
    .accent-bar {
      height: 5px;
      background: linear-gradient(90deg, #49BBBD, #35A7A9);
      border-radius: 999px;
      margin-bottom: 24px;
    }
    .header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 20px;
      padding-bottom: 20px;
      border-bottom: 1px solid #e2e8f0;
    }
    .brand {
      font-size: 22px;
      font-weight: 800;
      letter-spacing: -0.02em;
      color: #0f172a;
    }
    .brand span { color: #2b8789; }
    .brand-sub {
      margin-top: 4px;
      font-size: 12px;
      color: #64748b;
    }
    .doc-meta {
      text-align: right;
    }
    .doc-title {
      font-size: 18px;
      font-weight: 800;
      color: #0f172a;
      letter-spacing: 0.02em;
    }
    .stamp {
      display: inline-block;
      margin-top: 8px;
      padding: 4px 12px;
      border-radius: 999px;
      border: 1.5px solid #10b981;
      background: #ecfdf5;
      color: #047857;
      font-size: 11px;
      font-weight: 700;
      letter-spacing: 0.05em;
      text-transform: uppercase;
    }
    .section {
      margin-top: 22px;
    }
    .section-title {
      font-size: 11px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      color: #64748b;
      margin-bottom: 10px;
    }
    .info-cards {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 16px;
      margin-top: 20px;
    }
    .card {
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 12px;
      padding: 14px 16px;
    }
    .grid-2 {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 12px 20px;
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 12px;
      padding: 14px 16px;
    }
    .row {
      margin-bottom: 8px;
    }
    .row:last-child { margin-bottom: 0; }
    .label {
      display: block;
      font-size: 11px;
      color: #64748b;
    }
    .value {
      font-weight: 600;
      color: #0f172a;
      word-break: break-word;
    }
    .mono {
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      font-size: 12px;
    }
    .table {
      width: 100%;
      border-collapse: collapse;
      border: 1px solid #e2e8f0;
      border-radius: 10px;
      overflow: hidden;
    }
    .table th {
      background: #f1f5f9;
      color: #475569;
      font-size: 11px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      text-align: left;
      padding: 10px 12px;
      border-bottom: 1px solid #e2e8f0;
    }
    .table td {
      padding: 12px;
      border-bottom: 1px solid #f1f5f9;
      vertical-align: top;
    }
    .table tr:last-child td { border-bottom: none; }
    .right { text-align: right; }
    .bold { font-weight: 700; }
    .sub {
      display: block;
      margin-top: 2px;
      font-size: 11px;
      color: #64748b;
    }
    .total-box {
      margin-top: 14px;
      display: flex;
      justify-content: flex-end;
    }
    .total-inner {
      min-width: 280px;
      background: #f0fdfa;
      border: 1px solid #99f6e4;
      border-radius: 12px;
      padding: 12px 16px;
      display: flex;
      justify-content: space-between;
      align-items: baseline;
      gap: 16px;
    }
    .total-label {
      font-size: 12px;
      font-weight: 600;
      color: #0f766e;
    }
    .total-amount {
      font-size: 20px;
      font-weight: 800;
      color: #0f172a;
    }
    .footer {
      margin-top: 32px;
      padding-top: 16px;
      border-top: 1px dashed #cbd5e1;
      display: flex;
      justify-content: space-between;
      gap: 16px;
      font-size: 11px;
      color: #64748b;
    }
  </style>
</head>
<body>
  <div class="sheet">
    <div class="accent-bar"></div>
    <div class="header">
      <div>
        <div class="brand">G<span>Job</span></div>
        <div class="brand-sub">Nền tảng tuyển dụng &amp; kết nối việc làm GJob</div>
        <div class="brand-sub">Website: https://gjob.nthspace.click · Hỗ trợ: hiepbosv2@gmail.com</div>
      </div>
      <div class="doc-meta">
        <div class="doc-title">BIÊN LAI THANH TOÁN</div>
        <div class="stamp">Đã thanh toán</div>
      </div>
    </div>

    <div class="info-cards">
      <div class="card">
        <div class="section-title">Khách hàng (Nhà tuyển dụng)</div>
        <div class="row">
          <span class="label">Họ và tên</span>
          <div class="value">${escapeHtml(customerName || 'Tài khoản Nhà tuyển dụng')}</div>
        </div>
        <div class="row">
          <span class="label">Email đăng nhập</span>
          <div class="value">${escapeHtml(customerEmail || '—')}</div>
        </div>
      </div>

      <div class="card">
        <div class="section-title">Thông tin chứng từ</div>
        <div class="row">
          <span class="label">Mã giao dịch</span>
          <div class="value mono">${escapeHtml(paymentCode)}</div>
        </div>
        <div class="row">
          <span class="label">Mã đơn hệ thống</span>
          <div class="value mono">${escapeHtml(orderId)}</div>
        </div>
        <div class="row">
          <span class="label">Ngày tạo đơn · Thanh toán lúc</span>
          <div class="value">${escapeHtml(createdAt)} · ${escapeHtml(paidAt)}</div>
        </div>
      </div>
    </div>

    <div class="section">
      <div class="section-title">Chi tiết dịch vụ</div>
      <table class="table">
        <thead>
          <tr>
            <th style="width: 48px;">STT</th>
            <th>Nội dung dịch vụ</th>
            <th class="right" style="width: 72px;">SL</th>
            <th class="right" style="width: 140px;">Thành tiền (${escapeHtml(currency)})</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>1</td>
            <td>
              <span class="bold">Gói dịch vụ ${escapeHtml(planName)}</span>
              <span class="sub">Mã gói: ${escapeHtml(planCode)} · Chu kỳ ${escapeHtml(billingPeriod)} (${escapeHtml(durationDays)} ngày)</span>
            </td>
            <td class="right">1</td>
            <td class="right bold">${escapeHtml(amountFormatted)}</td>
          </tr>
        </tbody>
      </table>

      <div class="total-box">
        <div class="total-inner">
          <span class="total-label">Tổng thanh toán</span>
          <span class="total-amount">${escapeHtml(amountFormatted)}</span>
        </div>
      </div>
    </div>

    ${bankSection}
    ${txSection}

    <div class="footer">
      <div>Biên lai điện tử được xuất tự động từ hệ thống GJob, có giá trị đối soát giao dịch dịch vụ.</div>
      <div style="white-space: nowrap;">Xuất lúc: ${escapeHtml(printedAt)}</div>
    </div>
  </div>
</body>
</html>`
}

function printHtmlInHiddenIframe(html: string): boolean {
  if (typeof document === 'undefined' || typeof window === 'undefined') return false

  const iframe = document.createElement('iframe')
  iframe.setAttribute('aria-hidden', 'true')
  iframe.style.position = 'fixed'
  iframe.style.right = '0'
  iframe.style.bottom = '0'
  iframe.style.width = '0'
  iframe.style.height = '0'
  iframe.style.border = '0'
  document.body.appendChild(iframe)

  const cleanup = () => {
    window.setTimeout(() => {
      if (iframe.parentNode) iframe.parentNode.removeChild(iframe)
    }, 1000)
  }

  const iframeWindow = iframe.contentWindow
  const iframeDocument = iframeWindow?.document
  if (!iframeWindow || !iframeDocument) {
    cleanup()
    return false
  }

  iframeDocument.open()
  iframeDocument.write(html)
  iframeDocument.close()

  iframeWindow.onafterprint = cleanup
  window.setTimeout(() => {
    iframeWindow.focus()
    iframeWindow.print()
  }, 150)

  return true
}

export function printPaymentInvoice(params: PrintInvoiceParams): boolean {
  return printHtmlInHiddenIframe(buildPaymentInvoiceHtml(params))
}

export function buildAdminPaymentInvoiceHtml(params: {
  order: AdminPaymentOrder | AdminPaymentOrderDetail
  transactions?: AdminPaymentTransaction[]
}): string {
  const { order } = params
  const detailOrder = 'duration_days' in order ? order : null
  const planName = order.plan_name
  const planCode = order.plan_code
  const periodText = detailOrder
    ? `${billingPeriodLabel(detailOrder.billing_period as BillingPeriod)} (${detailOrder.duration_days} ngày)`
    : null
  const amountFormatted = formatVnd(order.amount)
  const originalFormatted = formatVnd(order.original_amount)
  const discountFormatted = formatVnd(order.discount_amount)
  const hasDiscount = order.discount_percent > 0
  const currency = order.currency
  const paymentCode = order.payment_code
  const orderId = order.id
  const createdAt = formatDateTime(order.created_at)
  const paidAt = formatDateTime(order.paid_at)
  const printedAt = formatDateTime(new Date().toISOString())
  const txList = params.transactions ?? (detailOrder ? detailOrder.transactions : [])

  const txSection =
    txList.length > 0
      ? `
      <div class="section">
        <div class="section-title">Lịch sử đối soát giao dịch ngân hàng (SePay)</div>
        <table class="table">
          <thead>
            <tr>
              <th>Mã SePay / Tham chiếu</th>
              <th>Tài khoản nhận</th>
              <th>Nội dung chuyển khoản</th>
              <th>Thời gian</th>
              <th class="right">Số tiền nhận</th>
            </tr>
          </thead>
          <tbody>
            ${txList
              .map(
                (tx) => `
              <tr>
                <td class="mono">${escapeHtml(tx.provider_transaction_id)}${tx.reference_code ? `<span class="sub">${escapeHtml(tx.reference_code)}</span>` : ''}</td>
                <td class="mono">${escapeHtml(tx.destination_account || '—')}</td>
                <td>${escapeHtml(tx.content || '—')}</td>
                <td>${escapeHtml(formatDateTime(tx.transaction_date))}</td>
                <td class="right bold">${escapeHtml(formatVnd(tx.amount))}</td>
              </tr>
            `,
              )
              .join('')}
          </tbody>
        </table>
      </div>
    `
      : ''

  return `<!doctype html>
<html lang="vi">
<head>
  <meta charset="utf-8" />
  <title>Hoa-don-${escapeHtml(paymentCode)}</title>
  <style>
    @page { size: A4; margin: 16mm; }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: 'Segoe UI', Inter, -apple-system, BlinkMacSystemFont, Roboto, sans-serif;
      color: #0f172a;
      background: #ffffff;
      font-size: 13px;
      line-height: 1.5;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    .sheet { max-width: 760px; margin: 0 auto; }
    .accent-bar {
      height: 5px;
      background: #1C1C1C;
      border-radius: 999px;
      margin-bottom: 24px;
    }
    .header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 20px;
      padding-bottom: 20px;
      border-bottom: 1px solid #e2e8f0;
    }
    .brand {
      font-size: 22px;
      font-weight: 800;
      letter-spacing: -0.02em;
      color: #1C1C1C;
    }
    .brand-sub { margin-top: 4px; font-size: 12px; color: #64748b; }
    .doc-meta { text-align: right; }
    .doc-title { font-size: 18px; font-weight: 800; color: #0f172a; letter-spacing: 0.02em; }
    .stamp {
      display: inline-block;
      margin-top: 8px;
      padding: 4px 12px;
      border-radius: 999px;
      border: 1.5px solid #10b981;
      background: #ecfdf5;
      color: #047857;
      font-size: 11px;
      font-weight: 700;
      letter-spacing: 0.05em;
      text-transform: uppercase;
    }
    .section { margin-top: 22px; }
    .section-title {
      font-size: 11px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      color: #64748b;
      margin-bottom: 10px;
    }
    .info-cards {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 16px;
      margin-top: 20px;
    }
    .card {
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 12px;
      padding: 14px 16px;
    }
    .row { margin-bottom: 8px; }
    .row:last-child { margin-bottom: 0; }
    .label { display: block; font-size: 11px; color: #64748b; }
    .value { font-weight: 600; color: #0f172a; word-break: break-word; }
    .mono { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 12px; }
    .table {
      width: 100%;
      border-collapse: collapse;
      border: 1px solid #e2e8f0;
      border-radius: 10px;
      overflow: hidden;
    }
    .table th {
      background: #f1f5f9;
      color: #475569;
      font-size: 11px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      text-align: left;
      padding: 10px 12px;
      border-bottom: 1px solid #e2e8f0;
    }
    .table td { padding: 12px; border-bottom: 1px solid #f1f5f9; vertical-align: top; }
    .table tr:last-child td { border-bottom: none; }
    .right { text-align: right; }
    .bold { font-weight: 700; }
    .sub { display: block; margin-top: 2px; font-size: 11px; color: #64748b; }
    .total-box { margin-top: 14px; display: flex; justify-content: flex-end; }
    .total-inner {
      min-width: 280px;
      background: #f8fafc;
      border: 1px solid #cbd5e1;
      border-radius: 12px;
      padding: 12px 16px;
    }
    .total-line {
      display: flex;
      justify-content: space-between;
      align-items: baseline;
      gap: 16px;
      font-size: 12px;
      color: #475569;
      margin-bottom: 6px;
    }
    .total-final {
      display: flex;
      justify-content: space-between;
      align-items: baseline;
      gap: 16px;
    }
    .total-label { font-size: 12px; font-weight: 700; color: #1C1C1C; }
    .total-amount { font-size: 20px; font-weight: 800; color: #0f172a; }
    .footer {
      margin-top: 32px;
      padding-top: 16px;
      border-top: 1px dashed #cbd5e1;
      display: flex;
      justify-content: space-between;
      gap: 16px;
      font-size: 11px;
      color: #64748b;
    }
  </style>
</head>
<body>
  <div class="sheet">
    <div class="accent-bar"></div>
    <div class="header">
      <div>
        <div class="brand">GJob</div>
        <div class="brand-sub">Nền tảng tuyển dụng &amp; kết nối việc làm GJob — Hệ thống Quản trị đối soát</div>
        <div class="brand-sub">Website: https://gjob.nthspace.click · Hỗ trợ: hiepbosv2@gmail.com</div>
      </div>
      <div class="doc-meta">
        <div class="doc-title">HÓA ĐƠN / BIÊN LAI DỊCH VỤ</div>
        <div class="stamp">Đã thanh toán</div>
      </div>
    </div>

    <div class="info-cards">
      <div class="card">
        <div class="section-title">Khách hàng (Nhà tuyển dụng)</div>
        <div class="row">
          <span class="label">Họ và tên</span>
          <div class="value">${escapeHtml(order.recruiter.full_name)}</div>
        </div>
        <div class="row">
          <span class="label">Email đăng nhập</span>
          <div class="value">${escapeHtml(order.recruiter.email)}</div>
        </div>
      </div>

      <div class="card">
        <div class="section-title">Thông tin chứng từ</div>
        <div class="row">
          <span class="label">Mã giao dịch đơn hàng</span>
          <div class="value mono">${escapeHtml(paymentCode)}</div>
        </div>
        <div class="row">
          <span class="label">Mã đơn hệ thống</span>
          <div class="value mono">${escapeHtml(orderId)}</div>
        </div>
        <div class="row">
          <span class="label">Ngày tạo đơn · Thanh toán lúc</span>
          <div class="value">${escapeHtml(createdAt)} · ${escapeHtml(paidAt)}</div>
        </div>
      </div>
    </div>

    <div class="section">
      <div class="section-title">Chi tiết dịch vụ</div>
      <table class="table">
        <thead>
          <tr>
            <th style="width: 48px;">STT</th>
            <th>Nội dung dịch vụ</th>
            <th class="right" style="width: 72px;">SL</th>
            <th class="right" style="width: 140px;">Thành tiền (${escapeHtml(currency)})</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>1</td>
            <td>
              <span class="bold">Gói dịch vụ ${escapeHtml(planName)}</span>
              <span class="sub">Mã gói: ${escapeHtml(planCode)}${periodText ? ` · Chu kỳ ${escapeHtml(periodText)}` : ''}</span>
            </td>
            <td class="right">1</td>
            <td class="right bold">${escapeHtml(hasDiscount ? originalFormatted : amountFormatted)}</td>
          </tr>
        </tbody>
      </table>

      <div class="total-box">
        <div class="total-inner">
          ${
            hasDiscount
              ? `
            <div class="total-line"><span>Giá gốc</span><span>${escapeHtml(originalFormatted)}</span></div>
            <div class="total-line"><span>Khuyến mãi (-${escapeHtml(order.discount_percent)}%)</span><span>-${escapeHtml(discountFormatted)}</span></div>
          `
              : ''
          }
          <div class="total-final">
            <span class="total-label">Tổng thanh toán</span>
            <span class="total-amount">${escapeHtml(amountFormatted)}</span>
          </div>
        </div>
      </div>
    </div>

    ${txSection}

    <div class="footer">
      <div>Chứng từ đối soát điện tử được xuất từ hệ thống Quản trị GJob.</div>
      <div style="white-space: nowrap;">Xuất lúc: ${escapeHtml(printedAt)}</div>
    </div>
  </div>
</body>
</html>`
}

export function printAdminPaymentInvoice(params: {
  order: AdminPaymentOrder | AdminPaymentOrderDetail
  transactions?: AdminPaymentTransaction[]
}): boolean {
  return printHtmlInHiddenIframe(buildAdminPaymentInvoiceHtml(params))
}
