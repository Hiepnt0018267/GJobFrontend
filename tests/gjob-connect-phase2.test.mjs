import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { after, before, test } from 'node:test'
import { createServer } from 'vite'

const appSource = readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8')
const candModulesSource = readFileSync(new URL('../src/config/candidateRouteModules.ts', import.meta.url), 'utf8')
const wsModulesSource = readFileSync(new URL('../src/config/workspaceRouteModules.ts', import.meta.url), 'utf8')
const headerSource = readFileSync(new URL('../src/components/layout/Header.tsx', import.meta.url), 'utf8')
const recruiterNavSource = readFileSync(new URL('../src/config/recruiterNavigation.ts', import.meta.url), 'utf8')
const recruiterSidebarSource = readFileSync(new URL('../src/components/recruiter/layout/RecruiterSidebar.tsx', import.meta.url), 'utf8')
const recruiterTopbarSource = readFileSync(new URL('../src/components/recruiter/layout/RecruiterTopbar.tsx', import.meta.url), 'utf8')
const talentDetailSource = readFileSync(new URL('../src/pages/recruiter/RecruiterTalentDetailPage.tsx', import.meta.url), 'utf8')
const outreachModalSource = readFileSync(new URL('../src/components/recruiter/RecruiterConnectOutreachModal.tsx', import.meta.url), 'utf8')
const recAppDetailSource = readFileSync(new URL('../src/pages/recruiter/RecruiterApplicationDetailPage.tsx', import.meta.url), 'utf8')
const candAppDetailSource = readFileSync(new URL('../src/pages/candidate/CandidateApplicationDetailPage.tsx', import.meta.url), 'utf8')
const connectPageSource = readFileSync(new URL('../src/pages/connect/GJobConnectPage.tsx', import.meta.url), 'utf8')
const connectMenuSource = readFileSync(new URL('../src/components/connect/ConnectMenuButton.tsx', import.meta.url), 'utf8')
const recConnectPageSource = readFileSync(new URL('../src/pages/recruiter/RecruiterConnectPage.tsx', import.meta.url), 'utf8')

let server
let connectEvents
let connectServiceModule
let notificationSound

before(async () => {
  server = await createServer({
    server: { middlewareMode: true, hmr: false },
    appType: 'custom',
    logLevel: 'error',
  })
  connectEvents = await server.ssrLoadModule('/src/utils/connectEvents.ts')
  connectServiceModule = await server.ssrLoadModule('/src/services/connectService.ts')
  notificationSound = await server.ssrLoadModule('/src/utils/notificationSound.ts')
})

after(async () => {
  await server?.close()
})

test('Phase 2 Connect routes are standalone, route-split, and strictly role-gated', () => {
  assert.ok(candModulesSource.includes("connect: () => import('../pages/candidate/CandidateConnectPage')"))
  assert.ok(wsModulesSource.includes("recruiterConnect: () => import('../pages/recruiter/RecruiterConnectPage')"))
  assert.ok(appSource.includes('lazy(candidateRouteModules.connect)'))
  assert.ok(appSource.includes('lazy(workspaceRouteModules.recruiterConnect)'))
  assert.ok(appSource.includes('path="/candidate/connect"'))
  assert.ok(appSource.includes('path="/recruiter/connect"'))
})

test('Phase 2 3-column GJob Connect preserves strict aesthetic isolation and real-time WS', () => {
  assert.ok(connectPageSource.includes('h-screen flex-col overflow-hidden'))
  assert.ok(connectPageSource.includes('lg:grid-cols-[320px_minmax(0,1fr)_310px]'))
  assert.ok(connectPageSource.includes('Đồng ý kết nối'))
  assert.ok(connectPageSource.includes('Từ chối'))
  assert.ok(connectPageSource.includes('Tin tuyển dụng đã ứng tuyển'))
  assert.ok(connectPageSource.includes('Hồ sơ ứng viên & CV'))
  assert.ok(connectPageSource.includes('new WebSocket(wsUrl)'))
  assert.ok(connectPageSource.includes('Nhận thông báo'))
  assert.ok(connectPageSource.includes('Âm thanh thông báo'))
  assert.ok(connectPageSource.includes('Gửi hình ảnh'))
  assert.ok(connectPageSource.includes('Gửi tệp &amp; tài liệu'))
  assert.ok(connectPageSource.includes('ConnectMessageAttachmentView'))
  assert.ok(connectPageSource.includes('connectService.sendAttachment'))
  assert.ok(connectPageSource.includes('MAX_PENDING_ATTACHMENTS'))
  assert.ok(connectPageSource.includes('stageAttachmentFiles'))
  assert.match(connectPageSource, /ref=\{imageInputRef\}[\s\S]*?multiple/)
  assert.match(connectPageSource, /ref=\{docInputRef\}[\s\S]*?multiple/)
  assert.ok(connectPageSource.includes("event: 'connect.typing'"))
  assert.ok(connectPageSource.includes('Cuộn xuống tin nhắn mới nhất'))
  assert.ok(connectPageSource.includes('LucyMascot'))
  assert.ok(connectPageSource.includes('grayscale'))
  assert.equal(recConnectPageSource.includes('LucyMascot'), false)
  assert.equal(outreachModalSource.includes('LucyMascot'), false)
})

test('Phase 2 entry points and unread badges are wired across Candidate and Recruiter flows', () => {
  assert.ok(headerSource.includes('<ConnectMenuButton'))
  assert.ok(headerSource.includes('useConnectUnreadCount'))
  assert.ok(recruiterNavSource.includes("to: '/recruiter/connect'"))
  assert.ok(recruiterSidebarSource.includes('useConnectUnreadCount'))
  assert.match(recruiterSidebarSource, /if \(isConnectItem\)[\s\S]*?target="_blank"/)
  assert.ok(recruiterTopbarSource.includes('<ConnectMenuButton'))
  assert.match(connectMenuSource, /onMouseEnter=\{openFromHover\}/)
  assert.match(connectMenuSource, /onMouseLeave=\{scheduleHoverClose\}/)
  assert.match(connectMenuSource, /border-slate-200\/80/)
  assert.match(connectMenuSource, /target="_blank"/)
  assert.ok(talentDetailSource.includes('RecruiterConnectOutreachModal'))
  assert.match(talentDetailSource, /connectService[\s\S]*?\.getOutreachStatus/)
  assert.ok(outreachModalSource.includes('connectService.createOutreach'))
  assert.ok(outreachModalSource.includes('openConnectTabAsync'))
  assert.ok(recAppDetailSource.includes('connectService.openFromApplication'))
  assert.ok(recAppDetailSource.includes('openConnectTabAsync'))
  assert.ok(candAppDetailSource.includes('connectService.openFromApplication'))
  assert.ok(candAppDetailSource.includes('openConnectTabAsync'))
})

test('Phase 2 Connect helpers format badges, statuses, salary, chat sound, and WebSocket URLs accurately', () => {
  assert.equal(connectEvents.formatConnectBadgeCount(0, 0, 'CANDIDATE'), null)
  assert.equal(connectEvents.formatConnectBadgeCount(0, 2, 'CANDIDATE'), '2')
  assert.equal(connectEvents.formatConnectBadgeCount(0, 2, 'RECRUITER'), null)
  assert.equal(connectEvents.formatConnectBadgeCount(5, 1, 'RECRUITER'), '5')
  assert.equal(connectEvents.formatConnectBadgeCount(120, 0, 'CANDIDATE'), '99+')
  assert.doesNotThrow(() => notificationSound.playConnectMessageSound())

  assert.deepEqual(connectEvents.conversationStatusLabel({ status: 'PENDING' }, 'CANDIDATE'), {
    label: 'Lời mời mới',
    tone: 'pending',
  })
  assert.deepEqual(connectEvents.conversationStatusLabel({ status: 'PENDING' }, 'RECRUITER'), {
    label: 'Chờ phản hồi',
    tone: 'pending',
  })
  assert.deepEqual(connectEvents.conversationStatusLabel({ status: 'DECLINED' }, 'RECRUITER'), {
    label: 'Đã từ chối',
    tone: 'declined',
  })

  const wsUrl = connectServiceModule.buildConnectWebSocketUrl('sample.jwt.token')
  assert.ok(wsUrl.startsWith('ws://') || wsUrl.startsWith('wss://'))
  assert.ok(wsUrl.includes('/api/v1/connect/ws?token=sample.jwt.token'))
})
