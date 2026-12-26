import assert from 'node:assert/strict'
import test from 'node:test'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { createServer } from 'vite'

let server
let recruiterNavigation
let service
let api
let HistoryPage
let DataRefreshProvider

test.before(async () => {
  server = await createServer({
    server: { middlewareMode: true, hmr: false },
    appType: 'custom',
    logLevel: 'error',
  })
  recruiterNavigation = await server.ssrLoadModule('/src/config/recruiterNavigation.ts')
  service = (await server.ssrLoadModule('/src/services/subscriptionService.ts')).subscriptionService
  api = (await server.ssrLoadModule('/src/services/api.ts')).default
  HistoryPage = (await server.ssrLoadModule('/src/pages/recruiter/RecruiterPaymentHistoryPage.tsx')).default
  DataRefreshProvider = (await server.ssrLoadModule('/src/contexts/DataRefreshContext.tsx')).DataRefreshProvider
})

test.after(async () => {
  await server.close()
})

test('recruiter sidebar exposes Lịch sử giao dịch under Doanh nghiệp and preserves payment detail meta', () => {
  const companyGroup = recruiterNavigation.recruiterNavigationGroups.find((g) => g.label === 'Doanh nghiệp')
  assert.ok(companyGroup, 'Doanh nghiệp group exists')
  const historyItem = companyGroup.items.find((item) => item.to === '/recruiter/payments')
  assert.ok(historyItem, 'Lịch sử giao dịch sidebar item exists')
  assert.equal(historyItem.label, 'Lịch sử giao dịch')
  assert.equal(historyItem.isActive('/recruiter/payments'), true)
  assert.equal(historyItem.isActive('/recruiter/payments/order-1'), true)

  assert.deepEqual(recruiterNavigation.getRecruiterPageMeta('/recruiter/payments'), {
    title: 'Lịch sử giao dịch',
    context: 'Doanh nghiệp',
  })
  assert.deepEqual(recruiterNavigation.getRecruiterPageMeta('/recruiter/payments/order-1'), {
    title: 'Thanh toán dịch vụ',
    context: 'Nhà tuyển dụng',
  })
})

test('subscriptionService.getRecruiterPaymentOrders calls exact recruiter payment orders endpoint', async () => {
  const calls = []
  const originalGet = api.get
  api.get = async (url, config) => {
    calls.push({ url, config })
    return {
      data: {
        items: [],
        summary: { total_orders: 0, paid_orders: 0, pending_orders: 0, total_spent: '0' },
        total: 0,
        page: 1,
        page_size: 10,
      },
    }
  }
  try {
    const result = await service.getRecruiterPaymentOrders({ order_status: 'PAID', page: 2, page_size: 10 })
    assert.equal(result.total, 0)
    assert.deepEqual(calls[0].url, '/api/v1/recruiter/payment-orders')
    assert.deepEqual(calls[0].config.params, { order_status: 'PAID', page: 2, page_size: 10 })
  } finally {
    api.get = originalGet
  }
})

test('RecruiterPaymentHistoryPage renders initial SSR shell cleanly', () => {
  const html = renderToStaticMarkup(
    React.createElement(
      MemoryRouter,
      { initialEntries: ['/recruiter/payments'] },
      React.createElement(
        DataRefreshProvider,
        null,
        React.createElement(HistoryPage),
      ),
    ),
  )
  assert.match(html, /Lịch sử giao dịch/)
  assert.match(html, /Xem gói dịch vụ/)
  assert.match(html, /Tổng chi tiêu/)
  assert.match(html, /payment-date-from/)
  assert.match(html, /payment-date-to/)
})
