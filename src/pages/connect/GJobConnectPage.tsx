import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  ArrowDown,
  ArrowLeft,
  Bell,
  Briefcase,
  Building2,
  Check,
  CheckCheck,
  Clock,
  ExternalLink,
  FileText,
  Image as ImageIcon,
  Info,
  LoaderCircle,
  Lock,
  MapPin,
  MessageSquare,
  Paperclip,
  Plus,
  Search,
  Send,
  Settings,
  ShieldCheck,
  UserSearch,
  Volume2,
  X,
} from 'lucide-react'
import GJobLogo from '../../components/brand/GJobLogo'
import { LucyMascot } from '../../components/brand/LucyMascot'
import CandidateApplicationStatusBadge from '../../components/candidate/CandidateApplicationStatusBadge'
import ConnectMessageAttachmentView from '../../components/connect/ConnectMessageAttachmentView'
import { useAuth } from '../../hooks/useAuth'
import { useToast } from '../../hooks/useToast'
import { resolveApiAssetUrl } from '../../services/api'
import { applicationService } from '../../services/applicationService'
import { buildConnectWebSocketUrl, connectService } from '../../services/connectService'
import type { CandidateApplicationListItem } from '../../types/application'
import type {
  ConnectConversationItem,
  ConnectInboxFilter,
  ConnectMessageResponse,
  ConnectWsEvent,
} from '../../types/connect'
import { formatFileSize } from '../../types/cv'
import { getApiErrorMessage } from '../../utils/apiError'
import {
  conversationStatusLabel,
  formatConnectJobSalary,
  formatConnectMessageTime,
  formatConnectRelativeTime,
  getInitials,
  notifyConnectUpdated,
  RECRUITER_CHAT_QUICK_REPLIES,
} from '../../utils/connectEvents'
import {
  enableNotificationSound,
  playConnectMessageSound,
  previewConnectMessageSound,
} from '../../utils/notificationSound'
import { safeImageUrl } from '../../utils/publicUrl'

type ConnectRole = 'CANDIDATE' | 'RECRUITER'

type Props = {
  role: ConnectRole
  emptyStateIllustration?: ReactNode
}

type MobilePane = 'list' | 'chat' | 'info'

type PendingAttachment = {
  id: string
  file: File
  previewUrl: string | null
}

const NOTIFY_STORAGE_KEY = 'gjob.connect.notify-enabled'
const SOUND_STORAGE_KEY = 'gjob.connect.sound-enabled'
const MAX_PENDING_ATTACHMENTS = 10
const MAX_ATTACHMENT_SIZE_BYTES = 10 * 1024 * 1024

let pendingAttachmentSeq = 0
function createPendingAttachmentId(): string {
  pendingAttachmentSeq += 1
  return `att-${Date.now()}-${pendingAttachmentSeq}`
}

function readStoredToggle(key: string, defaultValue = true): boolean {
  if (typeof window === 'undefined') return defaultValue
  try {
    const raw = window.localStorage.getItem(key)
    if (raw === null) return defaultValue
    return raw === '1'
  } catch {
    return defaultValue
  }
}

export default function GJobConnectPage({ role, emptyStateIllustration }: Props) {
  const { user } = useAuth()
  const toast = useToast()
  const [searchParams, setSearchParams] = useSearchParams()
  const isCandidate = role === 'CANDIDATE'

  const [inboxFilter, setInboxFilter] = useState<ConnectInboxFilter>('all')
  const [searchInput, setSearchInput] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [conversations, setConversations] = useState<ConnectConversationItem[]>([])
  const [unreadTotal, setUnreadTotal] = useState(0)
  const [pendingCount, setPendingCount] = useState(0)
  const [listLoading, setListLoading] = useState(true)

  const [activeConversationId, setActiveConversationId] = useState<string | null>(
    () => searchParams.get('conversation'),
  )
  const [activeConversationDetail, setActiveConversationDetail] =
    useState<ConnectConversationItem | null>(null)
  const [messages, setMessages] = useState<ConnectMessageResponse[]>([])
  const [messagesLoading, setMessagesLoading] = useState(false)

  const [composerText, setComposerText] = useState('')
  const [pendingFiles, setPendingFiles] = useState<PendingAttachment[]>([])
  const [sendProgress, setSendProgress] = useState<{ current: number; total: number } | null>(null)
  const [attachMenuOpen, setAttachMenuOpen] = useState(false)
  const [lightboxImage, setLightboxImage] = useState<{ src: string; filename: string } | null>(null)
  const [sending, setSending] = useState(false)
  const [responding, setResponding] = useState<'ACCEPT' | 'DECLINE' | null>(null)
  const [wsConnected, setWsConnected] = useState(false)
  const [mobilePane, setMobilePane] = useState<MobilePane>(() =>
    searchParams.get('conversation') ? 'chat' : 'list',
  )
  const attachMenuRef = useRef<HTMLDivElement>(null)
  const imageInputRef = useRef<HTMLInputElement>(null)
  const docInputRef = useRef<HTMLInputElement>(null)
  const pendingFilesRef = useRef<PendingAttachment[]>([])

  // Settings popover (TopCV Connect style: Nhận thông báo & Âm thanh thông báo)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [notifyEnabled, setNotifyEnabled] = useState<boolean>(() =>
    readStoredToggle(NOTIFY_STORAGE_KEY, true),
  )
  const [soundEnabled, setSoundEnabled] = useState<boolean>(() =>
    readStoredToggle(SOUND_STORAGE_KEY, true),
  )
  const [testingSound, setTestingSound] = useState(false)
  const settingsRef = useRef<HTMLDivElement>(null)
  const notifyEnabledRef = useRef(notifyEnabled)
  const soundEnabledRef = useRef(soundEnabled)

  // Candidate right-column applied jobs
  const [appliedJobs, setAppliedJobs] = useState<CandidateApplicationListItem[]>([])
  const [appliedJobsLoading, setAppliedJobsLoading] = useState(false)
  const [openingAppId, setOpeningAppId] = useState<string | null>(null)

  const messagesEndRef = useRef<HTMLDivElement>(null)
  const timelineRef = useRef<HTMLDivElement>(null)
  const composerRef = useRef<HTMLTextAreaElement>(null)
  const wsRef = useRef<WebSocket | null>(null)
  const activeConversationIdRef = useRef<string | null>(activeConversationId)
  const isNearBottomRef = useRef(true)
  const lastTypingSentAtRef = useRef(0)
  const typingIdleTimerRef = useRef<number | null>(null)
  const counterpartTypingTimerRef = useRef<number | null>(null)

  const [showScrollToBottom, setShowScrollToBottom] = useState(false)
  const [hasNewMessageBelow, setHasNewMessageBelow] = useState(false)
  const [counterpartTyping, setCounterpartTyping] = useState(false)

  useEffect(() => {
    notifyEnabledRef.current = notifyEnabled
  }, [notifyEnabled])

  useEffect(() => {
    soundEnabledRef.current = soundEnabled
  }, [soundEnabled])

  useEffect(() => {
    const previousTitle = document.title
    document.title = 'GJob Connect — Tin nhắn'
    return () => {
      document.title = previousTitle
    }
  }, [])

  useEffect(() => {
    if (!settingsOpen) return
    const handlePointerDown = (event: MouseEvent) => {
      if (settingsRef.current && !settingsRef.current.contains(event.target as Node)) {
        setSettingsOpen(false)
      }
    }
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setSettingsOpen(false)
    }
    document.addEventListener('mousedown', handlePointerDown)
    document.addEventListener('keydown', handleEscape)
    return () => {
      document.removeEventListener('mousedown', handlePointerDown)
      document.removeEventListener('keydown', handleEscape)
    }
  }, [settingsOpen])

  useEffect(() => {
    if (!attachMenuOpen) return
    const handlePointerDown = (event: MouseEvent) => {
      if (attachMenuRef.current && !attachMenuRef.current.contains(event.target as Node)) {
        setAttachMenuOpen(false)
      }
    }
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setAttachMenuOpen(false)
    }
    document.addEventListener('mousedown', handlePointerDown)
    document.addEventListener('keydown', handleEscape)
    return () => {
      document.removeEventListener('mousedown', handlePointerDown)
      document.removeEventListener('keydown', handleEscape)
    }
  }, [attachMenuOpen])

  useEffect(() => {
    if (!lightboxImage) return
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setLightboxImage(null)
    }
    document.addEventListener('keydown', handleEscape)
    return () => document.removeEventListener('keydown', handleEscape)
  }, [lightboxImage])

  useEffect(() => {
    pendingFilesRef.current = pendingFiles
  }, [pendingFiles])

  useEffect(() => {
    return () => {
      for (const item of pendingFilesRef.current) {
        if (item.previewUrl) URL.revokeObjectURL(item.previewUrl)
      }
    }
  }, [])

  const toggleNotify = () => {
    setNotifyEnabled((prev) => {
      const next = !prev
      try {
        window.localStorage.setItem(NOTIFY_STORAGE_KEY, next ? '1' : '0')
      } catch {
        // ignore storage quota errors
      }
      return next
    })
  }

  const handlePreviewSound = async () => {
    setTestingSound(true)
    const ok = await previewConnectMessageSound()
    window.setTimeout(() => setTestingSound(false), 500)
    if (!ok) {
      toast.info('Trình duyệt đang chặn phát âm thanh ở tab này. Hãy kiểm tra biểu tượng loa trên tab trình duyệt.')
    }
  }

  const toggleSound = () => {
    setSoundEnabled((prev) => {
      const next = !prev
      try {
        window.localStorage.setItem(SOUND_STORAGE_KEY, next ? '1' : '0')
      } catch {
        // ignore storage quota errors
      }
      if (next) {
        void enableNotificationSound()
      }
      return next
    })
  }

  // Unlock Web Audio on first user interaction when sound is enabled
  useEffect(() => {
    if (!soundEnabled) return
    const unlock = () => {
      void enableNotificationSound()
    }
    window.addEventListener('pointerdown', unlock, { once: true })
    return () => window.removeEventListener('pointerdown', unlock)
  }, [soundEnabled])

  useEffect(() => {
    activeConversationIdRef.current = activeConversationId
  }, [activeConversationId])

  // Sync URL query param ?conversation= when navigated via notification or button
  const queryConversationId = searchParams.get('conversation')
  useEffect(() => {
    if (!queryConversationId || queryConversationId === activeConversationIdRef.current) return
    const timer = window.setTimeout(() => {
      setActiveConversationId(queryConversationId)
      setMobilePane('chat')
    }, 0)
    return () => window.clearTimeout(timer)
  }, [queryConversationId])

  // Debounce search input
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim())
    }, 250)
    return () => window.clearTimeout(timer)
  }, [searchInput])

  const loadConversations = useCallback(
    async (options?: { silent?: boolean; signal?: AbortSignal }) => {
      if (!options?.silent) setListLoading(true)
      try {
        const res = await connectService.listConversations(
          { filter: inboxFilter, search: debouncedSearch || undefined },
          options?.signal,
        )
        setConversations(res.items)
        setUnreadTotal(res.unread_total)
        setPendingCount(res.pending_count)
      } catch (err) {
        if (options?.signal?.aborted) return
        if (!options?.silent) {
          toast.error(getApiErrorMessage(err, 'Không thể tải danh sách cuộc trò chuyện.'))
        }
      } finally {
        if (!options?.silent) setListLoading(false)
      }
    },
    [debouncedSearch, inboxFilter, toast],
  )

  useEffect(() => {
    const controller = new AbortController()
    const timer = window.setTimeout(() => {
      void loadConversations({ signal: controller.signal })
    }, 0)
    return () => {
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [loadConversations])

  // Load candidate's recent applied jobs for the right panel (TopCV Connect style)
  useEffect(() => {
    if (!isCandidate) return
    const controller = new AbortController()
    const timer = window.setTimeout(async () => {
      setAppliedJobsLoading(true)
      try {
        const res = await applicationService.getApplications(
          { page: 1, page_size: 8 },
          controller.signal,
        )
        setAppliedJobs(res.items)
      } catch {
        // Non-critical sidebar panel
      } finally {
        if (!controller.signal.aborted) setAppliedJobsLoading(false)
      }
    }, 0)
    return () => {
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [isCandidate])

  const markConversationRead = useCallback(async (conversationId: string) => {
    try {
      const res = await connectService.markRead(conversationId)
      if (res.marked_count > 0) {
        setConversations((prev) =>
          prev.map((c) => (c.id === conversationId ? { ...c, unread_count: 0 } : c)),
        )
        setUnreadTotal((prev) => Math.max(0, prev - res.marked_count))
        notifyConnectUpdated()
      }
    } catch {
      // Ignore transient mark-read failures
    }
  }, [])

  const loadMessages = useCallback(
    async (conversationId: string, options?: { silent?: boolean; signal?: AbortSignal }) => {
      if (!options?.silent) setMessagesLoading(true)
      try {
        const res = await connectService.listMessages(conversationId, 120, options?.signal)
        if (activeConversationIdRef.current !== conversationId) return
        setActiveConversationDetail(res.conversation)
        setMessages(res.items)
        if (res.conversation.unread_count > 0) {
          void markConversationRead(conversationId)
        }
      } catch (err) {
        if (options?.signal?.aborted) return
        if (!options?.silent) {
          toast.error(getApiErrorMessage(err, 'Không thể tải tin nhắn cuộc trò chuyện.'))
        }
      } finally {
        if (!options?.silent) setMessagesLoading(false)
      }
    },
    [markConversationRead, toast],
  )

  useEffect(() => {
    if (!activeConversationId) {
      const timer = window.setTimeout(() => {
        setActiveConversationDetail(null)
        setMessages([])
      }, 0)
      return () => window.clearTimeout(timer)
    }
    const controller = new AbortController()
    const timer = window.setTimeout(() => {
      void loadMessages(activeConversationId, { signal: controller.signal })
    }, 0)
    return () => {
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [activeConversationId, loadMessages])

  const scrollToBottom = useCallback((behavior: ScrollBehavior = 'smooth') => {
    const el = timelineRef.current
    if (el) {
      el.scrollTo({ top: el.scrollHeight, behavior })
    }
    isNearBottomRef.current = true
    setShowScrollToBottom(false)
    setHasNewMessageBelow(false)
  }, [])

  const sendTypingSignal = useCallback((conversationId: string, isTyping: boolean) => {
    const socket = wsRef.current
    if (!socket || socket.readyState !== WebSocket.OPEN) return
    try {
      socket.send(
        JSON.stringify({
          event: 'connect.typing',
          conversation_id: conversationId,
          is_typing: isTyping,
        }),
      )
    } catch {
      // Ignore transient WS send error
    }
  }, [])

  const stopOwnTyping = useCallback(
    (conversationId?: string | null) => {
      if (typingIdleTimerRef.current !== null) {
        window.clearTimeout(typingIdleTimerRef.current)
        typingIdleTimerRef.current = null
      }
      if (conversationId && lastTypingSentAtRef.current > 0) {
        lastTypingSentAtRef.current = 0
        sendTypingSignal(conversationId, false)
      }
    },
    [sendTypingSignal],
  )

  const handleTimelineScroll = () => {
    const el = timelineRef.current
    if (!el) return
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight
    const nearBottom = distanceFromBottom <= 180
    isNearBottomRef.current = nearBottom
    setShowScrollToBottom(!nearBottom)
    if (nearBottom) {
      setHasNewMessageBelow(false)
    }
  }

  useEffect(() => {
    return () => {
      if (typingIdleTimerRef.current !== null) window.clearTimeout(typingIdleTimerRef.current)
      if (counterpartTypingTimerRef.current !== null) {
        window.clearTimeout(counterpartTypingTimerRef.current)
      }
    }
  }, [])

  // Reset scroll & typing indicators cleanly when switching conversations
  useEffect(() => {
    isNearBottomRef.current = true
    const timer = window.setTimeout(() => {
      setShowScrollToBottom(false)
      setHasNewMessageBelow(false)
      setCounterpartTyping(false)
    }, 0)
    return () => window.clearTimeout(timer)
  }, [activeConversationId])

  // Auto-grow composer textarea smoothly up to ~6 lines (160px) like Zalo / Messenger
  useEffect(() => {
    const el = composerRef.current
    if (!el) return
    el.style.height = 'auto'
    const maxHeight = 160
    const nextHeight = Math.min(el.scrollHeight, maxHeight)
    el.style.height = `${Math.max(42, nextHeight)}px`
    el.style.overflowY = el.scrollHeight > maxHeight ? 'auto' : 'hidden'
  }, [composerText, activeConversationId])

  // Auto-scroll ONLY the message timeline container (never scrollIntoView, which can shift overflow-hidden ancestors)
  useEffect(() => {
    if (messagesLoading) return
    if (isNearBottomRef.current && timelineRef.current) {
      timelineRef.current.scrollTo({
        top: timelineRef.current.scrollHeight,
        behavior: 'smooth',
      })
    }
  }, [messages.length, activeConversationId, messagesLoading, counterpartTyping])

  // Real-time WebSocket connection with fresh token, silent refresh recovery, and backoff
  useEffect(() => {
    if (!user?.id) return
    let closed = false
    let socket: WebSocket | null = null
    let pingTimer: number | null = null
    let reconnectTimer: number | null = null
    let retryAttempt = 0

    const scheduleReconnect = (openedOnce: boolean) => {
      if (closed) return
      retryAttempt = openedOnce ? 1 : Math.min(retryAttempt + 1, 5)
      const delayMs = Math.min(3_000 * 2 ** (retryAttempt - 1), 30_000)

      reconnectTimer = window.setTimeout(async () => {
        if (closed) return
        if (!openedOnce) {
          // Handshake rejected (e.g. access token expired while idle) -> trigger Axios silent refresh
          try {
            await connectService.getUnreadCount()
          } catch {
            // If refresh failed / user logged out, tokenStorage will be cleared and connectWs will stop
          }
        }
        connectWs()
      }, delayMs)
    }

    const connectWs = () => {
      if (closed) return
      const wsUrl = buildConnectWebSocketUrl()
      if (!wsUrl) {
        setWsConnected(false)
        return
      }

      let openedOnce = false
      try {
        socket = new WebSocket(wsUrl)
      } catch {
        setWsConnected(false)
        scheduleReconnect(false)
        return
      }

      socket.onopen = () => {
        if (closed) return
        wsRef.current = socket
        openedOnce = true
        retryAttempt = 0
        setWsConnected(true)
        pingTimer = window.setInterval(() => {
          if (socket && socket.readyState === WebSocket.OPEN) {
            socket.send('ping')
          }
        }, 25_000)
      }

      socket.onmessage = (event) => {
        if (closed) return
        try {
          const payload = JSON.parse(String(event.data)) as ConnectWsEvent
          if (payload.event === 'connect.ready' || payload.event === 'pong') return

          const currentId = activeConversationIdRef.current

          if (payload.event === 'connect.message_created') {
            const isIncoming = payload.message.sender_id !== user.id
            if (currentId && payload.conversation_id === currentId) {
              if (isIncoming) {
                setCounterpartTyping(false)
                if (counterpartTypingTimerRef.current !== null) {
                  window.clearTimeout(counterpartTypingTimerRef.current)
                  counterpartTypingTimerRef.current = null
                }
                if (!isNearBottomRef.current) {
                  setHasNewMessageBelow(true)
                }
              }
              setMessages((prev) =>
                prev.some((m) => m.id === payload.message.id) ? prev : [...prev, payload.message],
              )
              if (isIncoming) {
                void markConversationRead(currentId)
              }
            }
            if (isIncoming) {
              if (soundEnabledRef.current) playConnectMessageSound()
              if (notifyEnabledRef.current && payload.conversation_id !== currentId) {
                toast.info(`Tin nhắn mới từ ${payload.message.sender_name}`)
              }
            }
            void loadConversations({ silent: true })
            notifyConnectUpdated()
            return
          }

          if (payload.event === 'connect.typing') {
            if (
              currentId &&
              payload.conversation_id === currentId &&
              payload.sender_id !== user.id
            ) {
              if (counterpartTypingTimerRef.current !== null) {
                window.clearTimeout(counterpartTypingTimerRef.current)
                counterpartTypingTimerRef.current = null
              }
              if (payload.is_typing) {
                setCounterpartTyping(true)
                counterpartTypingTimerRef.current = window.setTimeout(() => {
                  counterpartTypingTimerRef.current = null
                  setCounterpartTyping(false)
                }, 4_200)
              } else {
                setCounterpartTyping(false)
              }
            }
            return
          }

          if (payload.event === 'connect.messages_read') {
            if (
              currentId &&
              payload.conversation_id === currentId &&
              payload.reader_id !== user.id &&
              payload.read_at
            ) {
              const readAt = payload.read_at
              setMessages((prev) =>
                prev.map((m) =>
                  m.sender_id === user.id && !m.read_at ? { ...m, read_at: readAt } : m,
                ),
              )
            }
            return
          }

          if (payload.event === 'connect.invite_created') {
            if (payload.message.sender_id !== user.id) {
              if (soundEnabledRef.current) playConnectMessageSound()
              if (notifyEnabledRef.current) {
                toast.info(`Lời mời kết nối mới từ ${payload.message.sender_name}`)
              }
            }
            void loadConversations({ silent: true })
            notifyConnectUpdated()
            return
          }

          if (
            payload.event === 'connect.invite_responded' ||
            payload.event === 'connect.conversation_opened'
          ) {
            void loadConversations({ silent: true })
            if (currentId && payload.conversation_id === currentId) {
              void loadMessages(currentId, { silent: true })
            }
            notifyConnectUpdated()
          }
        } catch {
          // Ignore malformed frame
        }
      }

      socket.onclose = () => {
        if (wsRef.current === socket) wsRef.current = null
        setWsConnected(false)
        setCounterpartTyping(false)
        if (pingTimer !== null) {
          window.clearInterval(pingTimer)
          pingTimer = null
        }
        if (!closed) {
          scheduleReconnect(openedOnce)
        }
      }

      socket.onerror = () => {
        socket?.close()
      }
    }

    connectWs()

    return () => {
      closed = true
      wsRef.current = null
      if (pingTimer !== null) window.clearInterval(pingTimer)
      if (reconnectTimer !== null) window.clearTimeout(reconnectTimer)
      if (socket && socket.readyState <= WebSocket.OPEN) {
        socket.close()
      }
    }
  }, [loadConversations, loadMessages, markConversationRead, toast, user?.id])

  const activeConversation = useMemo(() => {
    if (!activeConversationId) return null
    if (activeConversationDetail && activeConversationDetail.id === activeConversationId) {
      return activeConversationDetail
    }
    return conversations.find((c) => c.id === activeConversationId) ?? null
  }, [activeConversationDetail, activeConversationId, conversations])

  const selectConversation = (conversationId: string) => {
    if (activeConversationId && activeConversationId !== conversationId) {
      stopOwnTyping(activeConversationId)
      clearPendingFiles()
    }
    setActiveConversationId(conversationId)
    setMobilePane('chat')
    const nextParams = new URLSearchParams(searchParams)
    nextParams.set('conversation', conversationId)
    setSearchParams(nextParams, { replace: true })
  }

  const handleRespondInvite = async (action: 'ACCEPT' | 'DECLINE') => {
    if (!activeConversation || responding) return
    setResponding(action)
    try {
      const updated = await connectService.respondToInvite(activeConversation.id, action)
      setActiveConversationDetail(updated)
      setConversations((prev) => prev.map((c) => (c.id === updated.id ? updated : c)))
      setPendingCount((prev) => Math.max(0, prev - 1))
      notifyConnectUpdated()
      toast.success(
        action === 'ACCEPT'
          ? 'Đã đồng ý kết nối! Bạn có thể bắt đầu trao đổi ngay.'
          : 'Đã từ chối lời mời kết nối.',
      )
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Không thể xử lý lời mời kết nối.'))
    } finally {
      setResponding(null)
    }
  }

  const clearPendingFiles = () => {
    setPendingFiles((prev) => {
      for (const item of prev) {
        if (item.previewUrl) URL.revokeObjectURL(item.previewUrl)
      }
      return []
    })
    if (imageInputRef.current) imageInputRef.current.value = ''
    if (docInputRef.current) docInputRef.current.value = ''
  }

  const removePendingFile = (id: string) => {
    setPendingFiles((prev) => {
      const target = prev.find((item) => item.id === id)
      if (target?.previewUrl) URL.revokeObjectURL(target.previewUrl)
      return prev.filter((item) => item.id !== id)
    })
  }

  const stageAttachmentFiles = (fileList: FileList | File[] | null | undefined) => {
    const incoming = fileList ? Array.from(fileList) : []
    if (imageInputRef.current) imageInputRef.current.value = ''
    if (docInputRef.current) docInputRef.current.value = ''
    setAttachMenuOpen(false)
    if (incoming.length === 0) return

    const remainingSlots = MAX_PENDING_ATTACHMENTS - pendingFilesRef.current.length
    if (remainingSlots <= 0) {
      toast.error(`Bạn chỉ có thể đính kèm tối đa ${MAX_PENDING_ATTACHMENTS} ảnh/tệp mỗi lần gửi.`)
      return
    }

    const accepted: PendingAttachment[] = []
    let emptyCount = 0
    let oversizedCount = 0
    let overflowCount = 0

    for (const file of incoming) {
      if (file.size <= 0) {
        emptyCount += 1
        continue
      }
      if (file.size > MAX_ATTACHMENT_SIZE_BYTES) {
        oversizedCount += 1
        continue
      }
      if (accepted.length >= remainingSlots) {
        overflowCount += 1
        continue
      }
      accepted.push({
        id: createPendingAttachmentId(),
        file,
        previewUrl: file.type.startsWith('image/') ? URL.createObjectURL(file) : null,
      })
    }

    if (accepted.length > 0) {
      setPendingFiles((prev) => [...prev, ...accepted])
    }
    if (emptyCount > 0) {
      toast.error(
        emptyCount === 1
          ? 'Có 1 tệp bị rỗng và đã được bỏ qua.'
          : `Có ${emptyCount} tệp bị rỗng và đã được bỏ qua.`,
      )
    }
    if (oversizedCount > 0) {
      toast.error(
        oversizedCount === 1
          ? 'Có 1 tệp vượt quá giới hạn tối đa 10 MB.'
          : `Có ${oversizedCount} tệp vượt quá giới hạn tối đa 10 MB.`,
      )
    }
    if (overflowCount > 0) {
      toast.info(
        `Chỉ chọn tối đa ${MAX_PENDING_ATTACHMENTS} ảnh/tệp mỗi lần. Đã bỏ qua ${overflowCount} tệp dư.`,
      )
    }
  }

  const handleComposerChange = (nextValue: string) => {
    setComposerText(nextValue)
    if (!activeConversation || activeConversation.status !== 'ACCEPTED') return

    if (!nextValue.trim()) {
      stopOwnTyping(activeConversation.id)
      return
    }

    const now = Date.now()
    if (now - lastTypingSentAtRef.current >= 2_000) {
      lastTypingSentAtRef.current = now
      sendTypingSignal(activeConversation.id, true)
    }
    if (typingIdleTimerRef.current !== null) {
      window.clearTimeout(typingIdleTimerRef.current)
    }
    typingIdleTimerRef.current = window.setTimeout(() => {
      stopOwnTyping(activeConversation.id)
    }, 2_800)
  }

  const applySentMessageToState = (conversationId: string, created: ConnectMessageResponse) => {
    setMessages((prev) => (prev.some((m) => m.id === created.id) ? prev : [...prev, created]))
    const previewText =
      created.content.trim() ||
      (created.attachment
        ? `[${created.attachment.is_image ? 'Hình ảnh' : 'Tệp đính kèm'}] ${created.attachment.filename}`
        : '')
    setConversations((prev) => {
      const updated = prev.map((c) =>
        c.id === conversationId
          ? {
              ...c,
              last_message_preview: previewText.slice(0, 200),
              last_message_at: created.created_at,
              last_message_sender_id: created.sender_id,
            }
          : c,
      )
      return updated.sort((a, b) => {
        const tA = new Date(a.last_message_at ?? a.created_at).getTime()
        const tB = new Date(b.last_message_at ?? b.created_at).getTime()
        return tB - tA
      })
    })
  }

  const handleSendMessage = async (event?: React.FormEvent) => {
    event?.preventDefault()
    if (!activeConversation || sending) return
    const trimmed = composerText.trim()
    const batch = [...pendingFiles]
    if (!trimmed && batch.length === 0) return

    const conversationId = activeConversation.id
    stopOwnTyping(conversationId)
    isNearBottomRef.current = true
    setSending(true)

    let sentAny = false
    let failedFileName: string | null = null

    try {
      if (batch.length === 0) {
        const created = await connectService.sendMessage(conversationId, trimmed)
        sentAny = true
        setComposerText('')
        applySentMessageToState(conversationId, created)
      } else {
        for (let idx = 0; idx < batch.length; idx += 1) {
          const item = batch[idx]
          const isLast = idx === batch.length - 1
          failedFileName = item.file.name
          if (batch.length > 1) {
            setSendProgress({ current: idx + 1, total: batch.length })
          }
          const created = await connectService.sendAttachment(
            conversationId,
            item.file,
            isLast ? trimmed : '',
          )
          sentAny = true
          applySentMessageToState(conversationId, created)
          removePendingFile(item.id)
          if (isLast) {
            setComposerText('')
          }
        }
        failedFileName = null
      }
    } catch (err) {
      const apiErr = getApiErrorMessage(err, 'Không thể gửi tin nhắn.')
      if (failedFileName && batch.length > 1) {
        toast.error(`Lỗi khi gửi "${failedFileName}": ${apiErr}`)
      } else {
        toast.error(apiErr)
      }
    } finally {
      if (sentAny) {
        notifyConnectUpdated()
      }
      setSendProgress(null)
      setSending(false)
    }
  }

  const handleOpenFromAppliedJob = async (applicationId: string) => {
    if (openingAppId) return
    setOpeningAppId(applicationId)
    try {
      const conv = await connectService.openFromApplication(applicationId)
      setActiveConversationDetail(conv)
      await loadConversations({ silent: true })
      selectConversation(conv.id)
      notifyConnectUpdated()
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Không thể mở trò chuyện cho đơn ứng tuyển này.'))
    } finally {
      setOpeningAppId(null)
    }
  }

  const currentUserId = user?.id ?? null
  const latestOwnReadMessageId = useMemo(() => {
    if (!currentUserId) return null
    for (let i = messages.length - 1; i >= 0; i -= 1) {
      const msg = messages[i]
      if (msg.sender_id === currentUserId && msg.read_at) {
        return msg.id
      }
    }
    return null
  }, [messages, currentUserId])

  // Role-specific theme tokens (strict Candidate Teal vs Recruiter Monochrome)
  const theme = isCandidate
    ? {
        accentBg: 'bg-[#49BBBD]',
        accentHover: 'hover:bg-[#3aa5a7]',
        accentText: 'text-[#49BBBD]',
        accentSoftBg: 'bg-[#49BBBD]/10',
        accentSoftText: 'text-[#2b8789]',
        activeItemBg: 'bg-[#49BBBD]/[0.08] border-[#49BBBD]/35',
        bubbleOwn: 'bg-[#49BBBD] text-white',
        toggleOn: 'bg-[#49BBBD]',
        ringFocus: 'focus:border-[#49BBBD] focus:ring-[#49BBBD]/20',
        sloganPrefix: 'Kết nối trực tiếp cùng nhà tuyển dụng.',
        sloganHighlight: 'Chủ động hơn, cơ hội rộng mở hơn',
        palette: 'brand' as const,
      }
    : {
        accentBg: 'bg-[#1C1C1C]',
        accentHover: 'hover:bg-black',
        accentText: 'text-[#1C1C1C]',
        accentSoftBg: 'bg-slate-100',
        accentSoftText: 'text-[#1C1C1C]',
        activeItemBg: 'bg-slate-100/90 border-slate-300',
        bubbleOwn: 'bg-[#1C1C1C] text-white',
        toggleOn: 'bg-[#1C1C1C]',
        ringFocus: 'focus:border-[#1C1C1C] focus:ring-slate-900/10',
        sloganPrefix: 'Kết nối trực tiếp cùng ứng viên tiềm năng.',
        sloganHighlight: 'Nhanh hơn, chính xác hơn',
        palette: 'monochrome' as const,
      }

  const renderCounterpartAvatar = (
    conv: ConnectConversationItem,
    sizeClass = 'h-10 w-10',
    shapeClass = 'rounded-xl',
    textSizeClass = 'text-xs',
  ) => {
    if (isCandidate) {
      const logoUrl = safeImageUrl(resolveApiAssetUrl(conv.recruiter.company_logo_url))
      if (logoUrl) {
        return (
          <img
            src={logoUrl}
            alt={conv.recruiter.company_name}
            className={`${sizeClass} shrink-0 ${shapeClass} border border-slate-200 bg-white object-contain p-0.5`}
          />
        )
      }
      return (
        <div
          className={`${sizeClass} flex shrink-0 items-center justify-center ${shapeClass} bg-[#49BBBD]/12 ${textSizeClass} font-bold text-[#2b8789]`}
        >
          {getInitials(conv.recruiter.company_name)}
        </div>
      )
    }

    // Recruiter side: NEVER render candidate avatar_url (private endpoint / TopCV clean monogram)
    return (
      <div
        className={`${sizeClass} flex shrink-0 items-center justify-center ${shapeClass} bg-slate-900 ${textSizeClass} font-bold text-white`}
      >
        {getInitials(conv.candidate.full_name)}
      </div>
    )
  }

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-white text-slate-900">
      {/* Main 3-Column TopCV Connect Layout (aligned 64px headers across all 3 columns) */}
      <div className="flex min-h-0 flex-1 overflow-hidden lg:grid lg:grid-cols-[320px_minmax(0,1fr)_310px] xl:grid-cols-[340px_minmax(0,1fr)_320px]">
        {/* LEFT COLUMN: Brand Header + Settings + Search + Inbox List */}
        <aside
          aria-label="Danh sách cuộc trò chuyện"
          className={`${
            mobilePane === 'list' ? 'flex' : 'hidden'
          } h-full min-h-0 w-full flex-col overflow-hidden border-r border-slate-200/80 bg-white lg:flex`}
        >
          {/* Left Column Header */}
          <div className="flex h-16 shrink-0 items-center justify-between border-b border-slate-200/80 px-4">
            <div className="flex items-center gap-2">
              <GJobLogo palette={theme.palette} variant="mark" className="h-7 w-7" />
              <div className="flex items-center gap-1.5">
                <span className="text-[17px] font-bold tracking-tight text-slate-950">
                  GJob <span className="font-normal text-slate-600">Connect</span>
                </span>
                <span
                  className={`rounded-md px-1.5 py-0.5 text-[10px] font-semibold ${theme.accentSoftBg} ${theme.accentSoftText}`}
                >
                  {isCandidate ? 'Ứng viên' : 'NTD'}
                </span>
              </div>
            </div>

            {/* Settings Gear Popover */}
            <div ref={settingsRef} className="relative">
              <button
                type="button"
                onClick={() => setSettingsOpen((prev) => !prev)}
                aria-expanded={settingsOpen}
                aria-label="Cài đặt thông báo"
                title="Cài đặt"
                className={`flex h-9 w-9 items-center justify-center rounded-full transition-colors ${
                  settingsOpen
                    ? 'bg-slate-200/80 text-slate-950'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70 hover:text-slate-900'
                }`}
              >
                <Settings size={17} aria-hidden="true" />
              </button>

              {settingsOpen && (
                <div
                  role="dialog"
                  aria-label="Cài đặt GJob Connect"
                  className="motion-dropdown absolute right-0 top-11 z-40 w-64 rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-xl shadow-slate-900/10"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5 text-sm text-slate-700">
                        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-slate-600">
                          <Bell size={15} aria-hidden="true" />
                        </span>
                        <span className="font-medium">Nhận thông báo</span>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={notifyEnabled}
                        aria-label="Bật hoặc tắt nhận thông báo"
                        onClick={toggleNotify}
                        className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${
                          notifyEnabled ? theme.toggleOn : 'bg-slate-300'
                        }`}
                      >
                        <span
                          className={`inline-block h-4 w-4 rounded-full bg-white shadow-xs transition-transform ${
                            notifyEnabled ? 'translate-x-4.5' : 'translate-x-0.5'
                          }`}
                        />
                      </button>
                    </div>

                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5 text-sm text-slate-700">
                        <button
                          type="button"
                          onClick={() => {
                            void handlePreviewSound()
                          }}
                          title="Nghe thử âm thanh tin nhắn"
                          aria-label="Nghe thử âm thanh tin nhắn"
                          className={`flex h-8 w-8 items-center justify-center rounded-full transition-all active:scale-95 ${
                            testingSound
                              ? `${theme.accentBg} text-white scale-105`
                              : 'bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900'
                          }`}
                        >
                          <Volume2 size={15} aria-hidden="true" />
                        </button>
                        <div className="leading-tight">
                          <span className="block font-medium">Âm thanh thông báo</span>
                          <button
                            type="button"
                            onClick={() => {
                              void handlePreviewSound()
                            }}
                            className="text-[11px] font-medium text-slate-500 underline-offset-2 hover:text-slate-900 hover:underline"
                          >
                            {testingSound ? 'Đang phát...' : 'Bấm để nghe thử'}
                          </button>
                        </div>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={soundEnabled}
                        aria-label="Bật hoặc tắt âm thanh thông báo"
                        onClick={toggleSound}
                        className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${
                          soundEnabled ? theme.toggleOn : 'bg-slate-300'
                        }`}
                      >
                        <span
                          className={`inline-block h-4 w-4 rounded-full bg-white shadow-xs transition-transform ${
                            soundEnabled ? 'translate-x-4.5' : 'translate-x-0.5'
                          }`}
                        />
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Search & Filters */}
          <div className="space-y-2.5 px-3.5 pb-2.5 pt-3">
            <div className="relative">
              <Search
                size={15}
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder={
                  isCandidate
                    ? 'Tên công ty, tên nhà tuyển dụng,...'
                    : 'Tên ứng viên, vị trí, tin nhắn...'
                }
                className={`w-full rounded-full border border-slate-200/80 bg-slate-100/75 py-2 pl-9.5 pr-4 text-xs text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 ${theme.ringFocus}`}
              />
            </div>

            <div className="flex items-center gap-1.5" role="tablist" aria-label="Lọc hộp thư">
              {(
                [
                  { key: 'all', label: 'Tất cả', count: null },
                  { key: 'pending', label: 'Chờ phản hồi', count: pendingCount },
                  { key: 'unread', label: 'Chưa đọc', count: unreadTotal },
                ] as const
              ).map((tab) => {
                const active = inboxFilter === tab.key
                return (
                  <button
                    key={tab.key}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setInboxFilter(tab.key)}
                    className={`inline-flex flex-1 items-center justify-center gap-1 rounded-full px-2.5 py-1.5 text-[11px] font-semibold transition-colors ${
                      active
                        ? `${theme.accentBg} text-white`
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70'
                    }`}
                  >
                    <span className="truncate">{tab.label}</span>
                    {tab.count !== null && tab.count > 0 && (
                      <span
                        className={`rounded-full px-1.5 text-[10px] font-bold ${
                          active ? 'bg-white/20 text-white' : 'bg-white text-slate-700'
                        }`}
                      >
                        {tab.count > 99 ? '99+' : tab.count}
                      </span>
                    )}
                  </button>
                )
              })}
            </div>
          </div>

          {/* Conversation List */}
          <div className="flex-1 overflow-y-auto px-2 pb-3">
            {listLoading ? (
              <div className="space-y-2 p-2">
                {[1, 2, 3, 4].map((n) => (
                  <div key={n} className="h-16 animate-pulse rounded-xl bg-slate-100" />
                ))}
              </div>
            ) : conversations.length === 0 ? (
              <div className="flex flex-col items-center justify-center px-4 py-12 text-center">
                <p className="text-xs font-medium text-slate-400">
                  {debouncedSearch || inboxFilter !== 'all'
                    ? 'Không tìm thấy cuộc trò chuyện phù hợp.'
                    : 'Chưa có cuộc trò chuyện nào.'}
                </p>
              </div>
            ) : (
              <div className="space-y-1">
                {conversations.map((conv) => {
                  const selected = conv.id === activeConversationId
                  const statusInfo = conversationStatusLabel(conv, role)
                  return (
                    <button
                      key={conv.id}
                      type="button"
                      onClick={() => selectConversation(conv.id)}
                      className={`flex w-full items-start gap-3 rounded-xl border p-2.5 text-left transition-colors ${
                        selected
                          ? theme.activeItemBg
                          : 'border-transparent hover:bg-slate-50'
                      }`}
                    >
                      {renderCounterpartAvatar(conv)}
                      <div className="min-w-0 flex-1">
                        <div className="flex items-baseline justify-between gap-2">
                          <p className="truncate text-xs font-bold text-slate-950">
                            {conv.counterpart_name}
                          </p>
                          <span className="shrink-0 text-[10px] text-slate-400">
                            {formatConnectRelativeTime(conv.last_message_at ?? conv.created_at)}
                          </span>
                        </div>
                        {conv.counterpart_subtitle && (
                          <p className="truncate text-[11px] font-medium text-slate-500">
                            {conv.counterpart_subtitle}
                          </p>
                        )}
                        <div className="mt-1 flex items-center justify-between gap-2">
                          <p
                            className={`truncate text-[11px] ${
                              conv.unread_count > 0
                                ? 'font-semibold text-slate-900'
                                : 'text-slate-500'
                            }`}
                          >
                            {conv.last_message_preview || 'Bắt đầu cuộc trò chuyện mới'}
                          </p>
                          {conv.unread_count > 0 && (
                            <span
                              className={`inline-flex h-4.5 min-w-[18px] shrink-0 items-center justify-center rounded-full px-1.5 text-[10px] font-bold text-white ${theme.accentBg}`}
                            >
                              {conv.unread_count > 99 ? '99+' : conv.unread_count}
                            </span>
                          )}
                        </div>
                        {conv.status !== 'ACCEPTED' && (
                          <div className="mt-1.5">
                            <span
                              className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                                statusInfo.tone === 'pending'
                                  ? 'bg-amber-50 text-amber-800 ring-1 ring-amber-200'
                                  : 'bg-slate-100 text-slate-600'
                              }`}
                            >
                              {statusInfo.label}
                            </span>
                          </div>
                        )}
                      </div>
                    </button>
                  )
                })}
              </div>
            )}
          </div>
        </aside>

        {/* CENTER COLUMN: Slogan / Active Thread Header + Chat Canvas */}
        <main
          aria-label="Khung trò chuyện"
          className={`${
            mobilePane === 'chat' ? 'flex' : 'hidden'
          } h-full min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-white lg:flex`}
        >
          {!activeConversation ? (
            <>
              {/* Center Top Slogan Header (TopCV Connect style) */}
              <div className="flex h-16 shrink-0 items-center justify-between gap-3 border-b border-slate-200/80 bg-white px-5">
                <p className="truncate text-sm font-bold text-slate-900">
                  {theme.sloganPrefix}{' '}
                  <span className={theme.accentText}>{theme.sloganHighlight}</span>
                </p>
                <div className="flex shrink-0 items-center gap-2">
                  <span
                    className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-600"
                    title={wsConnected ? 'Kết nối thời gian thực đang hoạt động' : 'Đang đồng bộ lại'}
                  >
                    <span
                      className={`h-2 w-2 rounded-full ${wsConnected ? 'bg-emerald-500' : 'bg-amber-400'}`}
                    />
                    <span className="hidden sm:inline">
                      {wsConnected ? 'Trực tuyến' : 'Đang kết nối...'}
                    </span>
                  </span>
                </div>
              </div>

              {/* Clean Airy Empty State with muted monochrome Lucy illustration */}
              <div className="flex flex-1 flex-col items-center justify-center bg-white px-6 text-center">
                {emptyStateIllustration ? (
                  emptyStateIllustration
                ) : (
                  <div className="relative flex items-center justify-center py-2">
                    <span
                      aria-hidden="true"
                      className="absolute h-32 w-40 rounded-[46%_54%_52%_48%/54%_44%_56%_46%] bg-slate-100/90"
                    />
                    <span
                      aria-hidden="true"
                      className="absolute -right-4 top-3 h-2.5 w-2.5 rounded-full bg-slate-100"
                    />
                    <span
                      aria-hidden="true"
                      className="absolute -left-5 bottom-4 h-3 w-3 rounded-full bg-slate-100"
                    />
                    <LucyMascot
                      variant="sparkle"
                      size="xl"
                      decorative={false}
                      alt="Linh vật Lucy của GJob Connect"
                      className="relative z-10 grayscale opacity-55 brightness-110 contrast-90 !drop-shadow-none"
                    />
                  </div>
                )}
                <p className="mt-4 text-sm font-normal text-slate-400">
                  {conversations.length > 0
                    ? 'Chọn một cuộc trò chuyện để bắt đầu...'
                    : 'Bạn không có cuộc trò chuyện nào...'}
                </p>
              </div>
            </>
          ) : (
            <>
              {/* Active Thread Header (64px aligned) */}
              <div className="flex h-16 shrink-0 items-center justify-between gap-3 border-b border-slate-200/80 bg-white px-4 sm:px-5">
                <div className="flex min-w-0 items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setMobilePane('list')}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 lg:hidden"
                    aria-label="Quay lại danh sách"
                  >
                    <ArrowLeft size={18} />
                  </button>
                  {renderCounterpartAvatar(activeConversation, 'h-10 w-10')}
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h2 className="truncate text-sm font-bold text-slate-950">
                        {activeConversation.counterpart_name}
                      </h2>
                      <span
                        className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                          activeConversation.status === 'PENDING'
                            ? 'bg-amber-50 text-amber-800 ring-1 ring-amber-200'
                            : activeConversation.status === 'DECLINED'
                              ? 'bg-slate-100 text-slate-600'
                              : isCandidate
                                ? 'bg-[#49BBBD]/12 text-[#2b8789]'
                                : 'bg-slate-100 text-slate-800'
                        }`}
                      >
                        {conversationStatusLabel(activeConversation, role).label}
                      </span>
                    </div>
                    {activeConversation.counterpart_subtitle && (
                      <p className="truncate text-xs text-slate-500">
                        {activeConversation.counterpart_subtitle}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span
                    className="hidden items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-600 sm:inline-flex"
                    title={wsConnected ? 'Kết nối thời gian thực đang hoạt động' : 'Đang đồng bộ lại'}
                  >
                    <span
                      className={`h-2 w-2 rounded-full ${wsConnected ? 'bg-emerald-500' : 'bg-amber-400'}`}
                    />
                    {wsConnected ? 'Trực tuyến' : 'Đang kết nối...'}
                  </span>
                  <button
                    type="button"
                    onClick={() => setMobilePane('info')}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 lg:hidden"
                  >
                    <Info size={14} />
                    Chi tiết
                  </button>
                </div>
              </div>

              {/* Message Timeline + Floating Scroll-to-Bottom Button */}
              <div className="relative flex min-h-0 flex-1 flex-col bg-slate-50/60">
                <div
                  ref={timelineRef}
                  onScroll={handleTimelineScroll}
                  className="min-h-0 flex-1 overflow-y-auto px-3.5 py-4 sm:px-4"
                >
                {messagesLoading ? (
                  <div className="flex h-full items-center justify-center text-slate-400">
                    <LoaderCircle size={24} className="animate-spin" />
                  </div>
                ) : messages.length === 0 ? (
                  <div className="mx-auto max-w-sm rounded-2xl border border-dashed border-slate-200 bg-white px-5 py-8 text-center">
                    <p className="text-sm font-semibold text-slate-800">
                      Bắt đầu cuộc trò chuyện
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-slate-500">
                      Gửi lời chào đầu tiên để trao đổi chi tiết về cơ hội công việc và lịch phỏng vấn.
                    </p>
                  </div>
                ) : (
                  <div className="w-full">
                    {activeConversation.source_type === 'TALENT_OUTREACH' && (
                      <div className="mb-4 flex justify-center">
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1 text-[11px] font-medium text-slate-500">
                          <ShieldCheck size={13} aria-hidden="true" />
                          Lời mời kết nối từ kho CV công khai GJob
                        </span>
                      </div>
                    )}

                    {messages.map((msg, idx) => {
                      const own = msg.sender_id === user?.id
                      const showReadReceipt = own && msg.id === latestOwnReadMessageId
                      const prev = idx > 0 ? messages[idx - 1] : null
                      const next = idx < messages.length - 1 ? messages[idx + 1] : null
                      const withinGroupWindow = (a: ConnectMessageResponse, b: ConnectMessageResponse) =>
                        a.sender_id === b.sender_id &&
                        Math.abs(new Date(b.created_at).getTime() - new Date(a.created_at).getTime()) <=
                          5 * 60 * 1000
                      const isFirstInGroup = !prev || !withinGroupWindow(prev, msg)
                      const isLastInGroup = !next || !withinGroupWindow(msg, next)
                      const showMeta = isLastInGroup || showReadReceipt

                      const ownCorners =
                        isFirstInGroup && isLastInGroup
                          ? 'rounded-2xl rounded-br-md'
                          : isFirstInGroup
                            ? 'rounded-2xl rounded-br-md'
                            : isLastInGroup
                              ? 'rounded-2xl rounded-tr-md rounded-br-md'
                              : 'rounded-2xl rounded-r-md'
                      const otherCorners =
                        isFirstInGroup && isLastInGroup
                          ? 'rounded-2xl rounded-tl-md'
                          : isFirstInGroup
                            ? 'rounded-2xl rounded-tl-md rounded-bl-md'
                            : isLastInGroup
                              ? 'rounded-2xl rounded-tl-md'
                              : 'rounded-2xl rounded-l-md'

                      return (
                        <div
                          key={msg.id}
                          className={`motion-message-enter flex flex-col ${own ? 'items-end' : 'items-start'} ${
                            idx === 0 ? '' : isFirstInGroup ? 'mt-4' : 'mt-1.5'
                          }`}
                        >
                          {!own && isFirstInGroup && (
                            <span className="mb-1 pl-[50px] text-xs font-medium text-slate-500">
                              {msg.sender_name}
                            </span>
                          )}

                          <div
                            className={`flex max-w-[84%] items-start gap-2.5 sm:max-w-[70%] ${
                              own ? 'justify-end' : 'justify-start'
                            }`}
                          >
                            {!own && (
                              <div className="w-10 shrink-0">
                                {isFirstInGroup &&
                                  renderCounterpartAvatar(
                                    activeConversation,
                                    'h-10 w-10',
                                    'rounded-full',
                                    'text-xs',
                                  )}
                              </div>
                            )}

                            <div
                              title={formatConnectMessageTime(msg.created_at)}
                              className={`min-w-0 space-y-2 text-[14.5px] leading-relaxed shadow-xs ${
                                msg.attachment && !msg.content.trim() && msg.attachment.is_image
                                  ? 'p-1.5'
                                  : 'px-4 py-2.5'
                              } ${
                                own
                                  ? `${theme.bubbleOwn} ${ownCorners}`
                                  : `${otherCorners} border border-slate-200/80 bg-white text-slate-800`
                              }`}
                            >
                              {msg.attachment && (
                                <ConnectMessageAttachmentView
                                  conversationId={msg.conversation_id}
                                  messageId={msg.id}
                                  attachment={msg.attachment}
                                  own={own}
                                  onPreviewImage={(src, filename) =>
                                    setLightboxImage({ src, filename })
                                  }
                                />
                              )}
                              {msg.content.trim() && (
                                <p className="whitespace-pre-wrap break-words">{msg.content}</p>
                              )}
                            </div>
                          </div>

                          {showMeta && (
                            <div
                              className={`mt-1.5 flex items-center gap-1.5 text-[11px] text-slate-400 ${
                                own ? 'px-1' : 'pl-[50px]'
                              }`}
                            >
                              <time dateTime={msg.created_at}>
                                {formatConnectMessageTime(msg.created_at)}
                              </time>
                              {showReadReceipt && (
                                <span className="inline-flex items-center gap-0.5 font-medium text-slate-500">
                                  <CheckCheck size={12} aria-hidden="true" />
                                  Đã xem
                                </span>
                              )}
                            </div>
                          )}
                        </div>
                      )
                    })}

                    {counterpartTyping && (
                      <div
                        role="status"
                        aria-live="polite"
                        className="motion-message-enter mt-4 flex items-start gap-2.5"
                      >
                        <div className="w-10 shrink-0">
                          {renderCounterpartAvatar(
                            activeConversation,
                            'h-10 w-10',
                            'rounded-full',
                            'text-xs',
                          )}
                        </div>
                        <div className="inline-flex items-center gap-1.5 rounded-2xl rounded-tl-md border border-slate-200/80 bg-white px-4 py-3 shadow-xs">
                          <span className="sr-only">
                            {activeConversation.counterpart_name} đang soạn tin nhắn
                          </span>
                          <span
                            className="h-2 w-2 animate-bounce rounded-full bg-slate-400"
                            style={{ animationDelay: '0ms', animationDuration: '900ms' }}
                            aria-hidden="true"
                          />
                          <span
                            className="h-2 w-2 animate-bounce rounded-full bg-slate-400"
                            style={{ animationDelay: '150ms', animationDuration: '900ms' }}
                            aria-hidden="true"
                          />
                          <span
                            className="h-2 w-2 animate-bounce rounded-full bg-slate-400"
                            style={{ animationDelay: '300ms', animationDuration: '900ms' }}
                            aria-hidden="true"
                          />
                        </div>
                      </div>
                    )}

                    <div ref={messagesEndRef} />
                  </div>
                )}
                </div>

                {(showScrollToBottom || hasNewMessageBelow) && (
                  <div className="pointer-events-none absolute bottom-4 left-1/2 z-20 -translate-x-1/2">
                    <button
                      type="button"
                      onClick={() => scrollToBottom('smooth')}
                      aria-label={
                        hasNewMessageBelow
                          ? 'Có tin nhắn mới, cuộn xuống cuối'
                          : 'Cuộn xuống tin nhắn mới nhất'
                      }
                      className={`motion-popover-up pointer-events-auto inline-flex items-center justify-center gap-1.5 rounded-full shadow-lg transition-[transform,background-color,color] duration-150 hover:scale-105 active:scale-95 ${
                        hasNewMessageBelow
                          ? `${theme.accentBg} ${theme.accentHover} px-3.5 py-2 text-xs font-bold text-white`
                          : 'h-10 w-10 border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:text-slate-950'
                      }`}
                    >
                      {hasNewMessageBelow && <span>Tin mới</span>}
                      <ArrowDown size={17} aria-hidden="true" />
                    </button>
                  </div>
                )}
              </div>

              {/* Bottom State Banner OR Composer */}
              <div className="shrink-0 border-t border-slate-200/80 bg-white px-3.5 py-3 sm:px-4">
                {activeConversation.status === 'PENDING' && isCandidate ? (
                  <div className="mx-auto max-w-3xl rounded-2xl border border-[#49BBBD]/30 bg-[#49BBBD]/[0.06] p-4">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <div>
                        <p className="text-sm font-bold text-slate-950">
                          {activeConversation.recruiter.company_name} muốn kết nối với bạn
                        </p>
                        <p className="mt-0.5 text-xs leading-relaxed text-slate-600">
                          Đồng ý kết nối để trao đổi trực tiếp trên GJob Connect. Nếu bạn từ chối, nhà tuyển dụng sẽ không thể gửi thêm tin nhắn.
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <button
                          type="button"
                          disabled={responding !== null}
                          onClick={() => void handleRespondInvite('DECLINE')}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-60"
                        >
                          <X size={14} aria-hidden="true" />
                          {responding === 'DECLINE' ? 'Đang xử lý...' : 'Từ chối'}
                        </button>
                        <button
                          type="button"
                          disabled={responding !== null}
                          onClick={() => void handleRespondInvite('ACCEPT')}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-[#49BBBD] px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-[#3aa5a7] disabled:opacity-60"
                        >
                          <Check size={14} aria-hidden="true" />
                          {responding === 'ACCEPT' ? 'Đang kết nối...' : 'Đồng ý kết nối'}
                        </button>
                      </div>
                    </div>
                  </div>
                ) : activeConversation.status === 'PENDING' && !isCandidate ? (
                  <div className="mx-auto flex max-w-3xl items-center gap-2.5 rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3 text-xs text-amber-900">
                    <Clock size={16} className="shrink-0 text-amber-700" aria-hidden="true" />
                    <span>
                      Đã gửi lời mời kết nối. Để tránh làm phiền ứng viên, bạn có thể nhắn tin tiếp ngay khi ứng viên bấm <strong>Đồng ý kết nối</strong>.
                    </span>
                  </div>
                ) : activeConversation.status === 'DECLINED' ? (
                  <div className="mx-auto flex max-w-3xl items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-100 px-4 py-3 text-xs text-slate-600">
                    <Lock size={15} className="shrink-0 text-slate-500" aria-hidden="true" />
                    <span>
                      Lời mời kết nối này đã bị từ chối. Cuộc trò chuyện đã đóng và không thể gửi thêm tin nhắn.
                    </span>
                  </div>
                ) : (
                  <div className="w-full space-y-2.5">
                    {!isCandidate && (
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-[11px] font-medium text-slate-400">Mẫu nhanh:</span>
                        {RECRUITER_CHAT_QUICK_REPLIES.map((tpl) => (
                          <button
                            key={tpl.label}
                            type="button"
                            onClick={() => setComposerText(tpl.text)}
                            className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-100"
                          >
                            {tpl.label}
                          </button>
                        ))}
                      </div>
                    )}

                    {pendingFiles.length > 0 && (
                      <div className="rounded-xl border border-slate-200 bg-slate-50/90 px-3 py-2">
                        <div className="mb-2 flex items-center justify-between gap-2">
                          <span className="text-[11px] font-semibold text-slate-600">
                            Đã chọn {pendingFiles.length}/{MAX_PENDING_ATTACHMENTS} tệp
                          </span>
                          <div className="flex items-center gap-2">
                            {pendingFiles.length < MAX_PENDING_ATTACHMENTS && (
                              <button
                                type="button"
                                disabled={sending}
                                onClick={() => setAttachMenuOpen(true)}
                                className={`text-[11px] font-semibold transition-colors disabled:opacity-50 ${theme.accentText} hover:underline`}
                              >
                                + Thêm tệp
                              </button>
                            )}
                            <button
                              type="button"
                              disabled={sending}
                              onClick={clearPendingFiles}
                              className="text-[11px] font-medium text-slate-500 transition-colors hover:text-rose-600 disabled:opacity-50"
                            >
                              Xóa tất cả
                            </button>
                          </div>
                        </div>

                        <div className="flex max-h-36 flex-wrap gap-2 overflow-y-auto pt-1 pr-1">
                          {pendingFiles.map((item) =>
                            item.previewUrl ? (
                              <div
                                key={item.id}
                                title={`${item.file.name} (${formatFileSize(item.file.size)})`}
                                className="group relative h-16 w-16 shrink-0"
                              >
                                <img
                                  src={item.previewUrl}
                                  alt={item.file.name}
                                  className="h-full w-full rounded-lg border border-slate-200 bg-white object-cover"
                                />
                                <button
                                  type="button"
                                  disabled={sending}
                                  onClick={() => removePendingFile(item.id)}
                                  className="absolute -right-1.5 -top-1.5 inline-flex h-5 w-5 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-500 shadow-sm transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50"
                                  aria-label={`Xóa ${item.file.name}`}
                                >
                                  <X size={11} aria-hidden="true" />
                                </button>
                              </div>
                            ) : (
                              <div
                                key={item.id}
                                className="flex max-w-[220px] items-center gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 shadow-2xs"
                              >
                                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-slate-100 text-slate-600">
                                  <FileText size={15} aria-hidden="true" />
                                </span>
                                <div className="min-w-0 flex-1">
                                  <p className="truncate text-xs font-semibold text-slate-800">
                                    {item.file.name}
                                  </p>
                                  <p className="text-[10px] text-slate-500">
                                    {formatFileSize(item.file.size)}
                                  </p>
                                </div>
                                <button
                                  type="button"
                                  disabled={sending}
                                  onClick={() => removePendingFile(item.id)}
                                  className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50"
                                  aria-label={`Xóa ${item.file.name}`}
                                >
                                  <X size={13} aria-hidden="true" />
                                </button>
                              </div>
                            ),
                          )}
                        </div>
                      </div>
                    )}

                    <form onSubmit={handleSendMessage} className="flex items-end gap-2">
                      {/* + Attachment Trigger & Upward Popover */}
                      <div ref={attachMenuRef} className="relative shrink-0">
                        <button
                          type="button"
                          disabled={sending}
                          onClick={() => setAttachMenuOpen((prev) => !prev)}
                          aria-expanded={attachMenuOpen}
                          aria-label="Đính kèm hình ảnh hoặc tài liệu"
                          title="Gửi ảnh, tệp hoặc tài liệu"
                          className={`flex h-[42px] w-[42px] items-center justify-center rounded-full border transition-colors disabled:opacity-50 ${
                            attachMenuOpen
                              ? `${theme.accentBg} border-transparent text-white`
                              : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-slate-300 hover:bg-slate-100 hover:text-slate-900'
                          }`}
                        >
                          <Plus
                            size={19}
                            className={`transition-transform duration-150 ${attachMenuOpen ? 'rotate-45' : ''}`}
                            aria-hidden="true"
                          />
                        </button>

                        {attachMenuOpen && (
                          <div
                            role="menu"
                            aria-label="Chọn loại tệp đính kèm"
                            className="motion-dropdown-up absolute bottom-13 left-0 z-40 w-60 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xl shadow-slate-900/10"
                          >
                            <button
                              type="button"
                              role="menuitem"
                              onClick={() => imageInputRef.current?.click()}
                              className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors hover:bg-slate-50"
                            >
                              <span
                                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${theme.accentSoftBg} ${theme.accentSoftText}`}
                              >
                                <ImageIcon size={17} aria-hidden="true" />
                              </span>
                              <span className="min-w-0">
                                <span className="block text-xs font-bold text-slate-900">
                                  Gửi hình ảnh
                                </span>
                                <span className="block text-[11px] text-slate-500">
                                  JPG, PNG, WebP, GIF · chọn nhiều ảnh (tối đa {MAX_PENDING_ATTACHMENTS})
                                </span>
                              </span>
                            </button>

                            <button
                              type="button"
                              role="menuitem"
                              onClick={() => docInputRef.current?.click()}
                              className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors hover:bg-slate-50"
                            >
                              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
                                <Paperclip size={17} aria-hidden="true" />
                              </span>
                              <span className="min-w-0">
                                <span className="block text-xs font-bold text-slate-900">
                                  Gửi tệp &amp; tài liệu
                                </span>
                                <span className="block text-[11px] text-slate-500">
                                  PDF, Word, Excel, PPT, TXT, ZIP · tối đa {MAX_PENDING_ATTACHMENTS} tệp
                                </span>
                              </span>
                            </button>
                          </div>
                        )}

                        <input
                          ref={imageInputRef}
                          type="file"
                          multiple
                          accept="image/jpeg,image/png,image/webp,image/gif"
                          className="hidden"
                          onChange={(e) => stageAttachmentFiles(e.target.files)}
                        />
                        <input
                          ref={docInputRef}
                          type="file"
                          multiple
                          accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.csv,.zip"
                          className="hidden"
                          onChange={(e) => stageAttachmentFiles(e.target.files)}
                        />
                      </div>

                      <textarea
                        ref={composerRef}
                        rows={1}
                        value={composerText}
                        onChange={(e) => handleComposerChange(e.target.value)}
                        onPaste={(e) => {
                          const pastedFiles = Array.from(e.clipboardData.files)
                          if (pastedFiles.length > 0) {
                            e.preventDefault()
                            stageAttachmentFiles(pastedFiles)
                          }
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' && !e.shiftKey) {
                            e.preventDefault()
                            void handleSendMessage()
                          }
                        }}
                        placeholder={
                          pendingFiles.length > 0
                            ? 'Thêm chú thích kèm theo (không bắt buộc)...'
                            : 'Nhập tin nhắn... (Enter để gửi, Shift + Enter để xuống dòng)'
                        }
                        className={`min-h-[42px] max-h-40 flex-1 resize-none overflow-hidden rounded-[22px] border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm leading-5 text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 ${theme.ringFocus}`}
                      />
                      <button
                        type="submit"
                        disabled={sending || (!composerText.trim() && pendingFiles.length === 0)}
                        className={`inline-flex h-[42px] shrink-0 items-center justify-center gap-1.5 rounded-full px-4 text-sm font-semibold text-white transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${theme.accentBg} ${theme.accentHover}`}
                        aria-label="Gửi tin nhắn"
                      >
                        {sending ? (
                          <LoaderCircle size={16} className="animate-spin" />
                        ) : (
                          <Send size={15} aria-hidden="true" />
                        )}
                        <span className="hidden sm:inline">
                          {sending && sendProgress
                            ? `${sendProgress.current}/${sendProgress.total}`
                            : 'Gửi'}
                        </span>
                      </button>
                    </form>
                  </div>
                )}
              </div>
            </>
          )}
        </main>

        {/* RIGHT COLUMN: Aligned 64px Header + Contextual Job / Candidate Info */}
        <aside
          aria-label={isCandidate ? 'Tin tuyển dụng đã ứng tuyển' : 'Hồ sơ ứng viên và CV'}
          className={`${
            mobilePane === 'info' ? 'flex' : 'hidden'
          } h-full min-h-0 w-full flex-col overflow-hidden border-l border-slate-200/80 bg-white lg:flex`}
        >
          <div className="flex h-16 shrink-0 items-center justify-between border-b border-slate-200/80 px-4">
            <h3 className="text-xs font-bold uppercase tracking-wide text-slate-900">
              {isCandidate ? 'Tin tuyển dụng đã ứng tuyển' : 'Hồ sơ ứng viên & CV'}
            </h3>
            <button
              type="button"
              onClick={() => setMobilePane('chat')}
              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 lg:hidden"
              aria-label="Đóng bảng thông tin"
            >
              <X size={16} />
            </button>
          </div>

          <div className="flex-1 space-y-4 overflow-y-auto p-4">
            {isCandidate ? (
              <>
                {activeConversation?.job && (
                  <section className="rounded-2xl border border-[#49BBBD]/25 bg-[#49BBBD]/[0.04] p-3.5">
                    <p className="text-[11px] font-bold uppercase tracking-wide text-[#2b8789]">
                      Tin đang trao đổi
                    </p>
                    <Link
                      to={`/jobs/${activeConversation.job.id}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-1.5 block text-sm font-bold text-slate-950 hover:text-[#49BBBD]"
                    >
                      {activeConversation.job.title}
                    </Link>
                    <p className="mt-0.5 text-xs font-medium text-slate-600">
                      {activeConversation.job.company_name}
                    </p>
                    <div className="mt-2.5 space-y-1 text-xs text-slate-600">
                      <p className="font-semibold text-[#2b8789]">
                        {formatConnectJobSalary(activeConversation.job)}
                      </p>
                      {activeConversation.job.location && (
                        <p className="flex items-center gap-1.5">
                          <MapPin size={12} className="shrink-0 text-slate-400" />
                          <span>{activeConversation.job.location}</span>
                        </p>
                      )}
                    </div>
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <Link
                        to={`/jobs/${activeConversation.job.id}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#2b8789] hover:underline"
                      >
                        Xem tin tuyển dụng
                        <ExternalLink size={12} />
                      </Link>
                      {activeConversation.application && (
                        <Link
                          to={`/candidate/applications/${activeConversation.application.id}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:underline"
                        >
                          Xem đơn ứng tuyển
                        </Link>
                      )}
                    </div>
                  </section>
                )}

                <section>
                  {appliedJobsLoading ? (
                    <div className="space-y-2.5">
                      {[1, 2, 3].map((n) => (
                        <div key={n} className="h-20 animate-pulse rounded-xl bg-slate-100" />
                      ))}
                    </div>
                  ) : appliedJobs.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-slate-200 p-4 text-center">
                      <Briefcase size={18} className="mx-auto text-slate-400" />
                      <p className="mt-2 text-xs font-medium text-slate-600">
                        Bạn chưa ứng tuyển tin nào
                      </p>
                      <Link
                        to="/jobs"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-2 inline-block text-xs font-semibold text-[#49BBBD] hover:underline"
                      >
                        Khám phá việc làm
                      </Link>
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      {appliedJobs.map((app) => (
                        <div
                          key={app.id}
                          className="rounded-xl border border-slate-200/80 bg-white p-3 transition-colors hover:border-slate-300"
                        >
                          <Link
                            to={`/jobs/${app.job_id}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="line-clamp-2 text-xs font-bold text-slate-950 hover:text-[#49BBBD]"
                          >
                            {app.job.title}
                          </Link>
                          <p className="mt-0.5 truncate text-[11px] text-slate-500">
                            {app.job.company_name}
                          </p>
                          <div className="mt-2 flex items-center justify-between gap-2">
                            <CandidateApplicationStatusBadge status={app.status} />
                            <button
                              type="button"
                              disabled={openingAppId === app.id}
                              onClick={() => void handleOpenFromAppliedJob(app.id)}
                              className="inline-flex items-center gap-1 rounded-lg bg-[#49BBBD]/10 px-2.5 py-1 text-[11px] font-semibold text-[#2b8789] transition-colors hover:bg-[#49BBBD]/20 disabled:opacity-60"
                            >
                              <MessageSquare size={11} />
                              {openingAppId === app.id ? 'Đang mở...' : 'Nhắn tin'}
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              </>
            ) : activeConversation ? (
              <>
                <section className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
                  <div className="flex items-center gap-3">
                    {renderCounterpartAvatar(activeConversation, 'h-11 w-11')}
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-slate-950">
                        {activeConversation.candidate.full_name}
                      </p>
                      {activeConversation.candidate.headline && (
                        <p className="truncate text-xs text-slate-600">
                          {activeConversation.candidate.headline}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="mt-3 space-y-1.5 text-xs text-slate-600">
                    {activeConversation.candidate.location && (
                      <p className="flex items-center gap-1.5">
                        <MapPin size={13} className="shrink-0 text-slate-400" />
                        <span>{activeConversation.candidate.location}</span>
                      </p>
                    )}
                    {activeConversation.candidate.public_cv_title && (
                      <p className="flex items-center gap-1.5">
                        <FileText size={13} className="shrink-0 text-slate-400" />
                        <span className="truncate">
                          {activeConversation.candidate.public_cv_title}
                        </span>
                      </p>
                    )}
                  </div>

                  {activeConversation.candidate.skills.length > 0 && (
                    <div className="mt-3">
                      <p className="text-[11px] font-bold uppercase tracking-wide text-slate-500">
                        Kỹ năng nổi bật
                      </p>
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        {activeConversation.candidate.skills.slice(0, 8).map((skill) => (
                          <span
                            key={skill}
                            className="rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-[11px] font-medium text-slate-700"
                          >
                            {skill}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="mt-4 space-y-2">
                    {activeConversation.application && (
                      <Link
                        to={`/recruiter/applications/${activeConversation.application.id}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#1C1C1C] px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-black"
                      >
                        Xem đơn ứng tuyển & CV
                        <ExternalLink size={12} />
                      </Link>
                    )}
                    {activeConversation.candidate.is_public && (
                      <Link
                        to={`/recruiter/talents/${activeConversation.candidate.candidate_id}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`flex w-full items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition-colors ${
                          activeConversation.application
                            ? 'border border-slate-300 bg-white text-slate-800 hover:bg-slate-50'
                            : 'bg-[#1C1C1C] text-white hover:bg-black'
                        }`}
                      >
                        Xem chi tiết CV công khai
                        <ExternalLink size={12} />
                      </Link>
                    )}
                  </div>
                </section>

                {activeConversation.job && (
                  <section className="rounded-2xl border border-slate-200 bg-white p-4">
                    <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-slate-500">
                      <Building2 size={13} />
                      Tin tuyển dụng đính kèm
                    </div>
                    <Link
                      to={`/recruiter/jobs/${activeConversation.job.id}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-1.5 block text-sm font-bold text-slate-950 hover:underline"
                    >
                      {activeConversation.job.title}
                    </Link>
                    <p className="mt-1 text-xs font-semibold text-slate-700">
                      {formatConnectJobSalary(activeConversation.job)}
                    </p>
                    {activeConversation.job.location && (
                      <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500">
                        <MapPin size={12} />
                        {activeConversation.job.location}
                      </p>
                    )}
                  </section>
                )}

                <div className="rounded-xl border border-slate-200/80 bg-slate-50 p-3 text-[11px] leading-relaxed text-slate-500">
                  <strong className="text-slate-700">Bảo vệ quyền riêng tư:</strong> GJob chỉ hiển thị thông tin chuyên môn từ CV công khai. Hai bên có thể chủ động trao đổi lịch phỏng vấn trực tiếp tại đây.
                </div>
              </>
            ) : (
              <div className="rounded-2xl border border-dashed border-slate-200 p-4 text-center">
                <UserSearch size={20} className="mx-auto text-slate-400" />
                <p className="mt-2 text-xs font-semibold text-slate-800">
                  Thông tin ứng viên & CV
                </p>
                <p className="mt-1 text-[11px] leading-relaxed text-slate-500">
                  Chọn một cuộc trò chuyện để xem tóm tắt CV, kỹ năng và tin tuyển dụng liên quan của ứng viên.
                </p>
                <Link
                  to="/recruiter/talents"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-[#1C1C1C] px-3 py-1.5 text-xs font-semibold text-white hover:bg-black"
                >
                  Tìm CV ứng viên
                </Link>
              </div>
            )}
          </div>
        </aside>
      </div>

      {/* Image Lightbox Modal */}
      {lightboxImage && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Xem ảnh ${lightboxImage.filename}`}
          className="motion-backdrop fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-xs"
          onClick={() => setLightboxImage(null)}
        >
          <button
            type="button"
            onClick={() => setLightboxImage(null)}
            aria-label="Đóng xem ảnh"
            className="absolute right-4 top-4 inline-flex h-10 w-10 items-center justify-center rounded-full bg-white/15 text-white transition-colors hover:bg-white/25"
          >
            <X size={20} />
          </button>
          <div
            className="motion-dialog flex max-h-[90vh] max-w-[92vw] flex-col items-center gap-3"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={lightboxImage.src}
              alt={lightboxImage.filename}
              className="max-h-[82vh] max-w-full rounded-2xl object-contain shadow-2xl"
            />
            <p className="text-xs font-medium text-white/85">{lightboxImage.filename}</p>
          </div>
        </div>
      )}
    </div>
  )
}
