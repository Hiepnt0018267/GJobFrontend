import api, { tokenStorage } from './api'
import type {
  ConnectConversationItem,
  ConnectConversationListResponse,
  ConnectInboxFilter,
  ConnectMarkReadResponse,
  ConnectMessageListResponse,
  ConnectMessageResponse,
  ConnectOutreachRequest,
  ConnectOutreachStatusResponse,
  ConnectRespondAction,
  ConnectUnreadCountResponse,
} from '../types/connect'

export function buildConnectWebSocketUrl(accessToken?: string | null): string | null {
  const token = accessToken ?? tokenStorage.get()
  if (!token) return null

  const rawBase = api.defaults.baseURL ?? 'http://localhost:8000'
  let httpBase = rawBase.replace(/\/+$/, '')
  if (httpBase.startsWith('/') && typeof window !== 'undefined') {
    httpBase = `${window.location.origin}${httpBase}`
  }

  const wsBase = httpBase.replace(/^https:/i, 'wss:').replace(/^http:/i, 'ws:')
  return `${wsBase}/api/v1/connect/ws?token=${encodeURIComponent(token)}`
}

export const connectService = {
  getUnreadCount: async (signal?: AbortSignal): Promise<ConnectUnreadCountResponse> => {
    const res = await api.get<ConnectUnreadCountResponse>('/api/v1/connect/unread-count', {
      signal,
    })
    return res.data
  },

  listConversations: async (
    params?: { filter?: ConnectInboxFilter; search?: string },
    signal?: AbortSignal,
  ): Promise<ConnectConversationListResponse> => {
    const res = await api.get<ConnectConversationListResponse>('/api/v1/connect/conversations', {
      params: {
        filter: params?.filter ?? 'all',
        ...(params?.search?.trim() ? { search: params.search.trim() } : {}),
      },
      signal,
    })
    return res.data
  },

  getOutreachStatus: async (
    candidateId: string,
    signal?: AbortSignal,
  ): Promise<ConnectOutreachStatusResponse> => {
    const res = await api.get<ConnectOutreachStatusResponse>(
      `/api/v1/connect/outreach-status/${encodeURIComponent(candidateId)}`,
      { signal },
    )
    return res.data
  },

  createOutreach: async (payload: ConnectOutreachRequest): Promise<ConnectConversationItem> => {
    const res = await api.post<ConnectConversationItem>('/api/v1/connect/outreach', payload)
    return res.data
  },

  openFromApplication: async (applicationId: string): Promise<ConnectConversationItem> => {
    const res = await api.post<ConnectConversationItem>(
      `/api/v1/connect/from-application/${encodeURIComponent(applicationId)}`,
    )
    return res.data
  },

  listMessages: async (
    conversationId: string,
    limit = 100,
    signal?: AbortSignal,
  ): Promise<ConnectMessageListResponse> => {
    const res = await api.get<ConnectMessageListResponse>(
      `/api/v1/connect/conversations/${encodeURIComponent(conversationId)}/messages`,
      { params: { limit }, signal },
    )
    return res.data
  },

  respondToInvite: async (
    conversationId: string,
    action: ConnectRespondAction,
  ): Promise<ConnectConversationItem> => {
    const res = await api.post<ConnectConversationItem>(
      `/api/v1/connect/conversations/${encodeURIComponent(conversationId)}/respond`,
      { action },
    )
    return res.data
  },

  sendMessage: async (
    conversationId: string,
    content: string,
  ): Promise<ConnectMessageResponse> => {
    const res = await api.post<ConnectMessageResponse>(
      `/api/v1/connect/conversations/${encodeURIComponent(conversationId)}/messages`,
      { content },
      { gjobSkipDataRefresh: true },
    )
    return res.data
  },

  sendAttachment: async (
    conversationId: string,
    file: File,
    content?: string,
  ): Promise<ConnectMessageResponse> => {
    const formData = new FormData()
    formData.append('file', file)
    if (content && content.trim()) {
      formData.append('content', content.trim())
    }
    const res = await api.post<ConnectMessageResponse>(
      `/api/v1/connect/conversations/${encodeURIComponent(conversationId)}/attachments`,
      formData,
      {
        gjobSkipDataRefresh: true,
        timeout: 60_000,
      },
    )
    return res.data
  },

  fetchAttachmentBlob: async (
    conversationId: string,
    messageId: string,
    download = false,
    signal?: AbortSignal,
  ): Promise<Blob> => {
    const res = await api.get<Blob>(
      `/api/v1/connect/conversations/${encodeURIComponent(conversationId)}/messages/${encodeURIComponent(messageId)}/attachment`,
      {
        params: download ? { download: true } : undefined,
        responseType: 'blob',
        signal,
        timeout: 60_000,
      },
    )
    return res.data
  },

  markRead: async (conversationId: string): Promise<ConnectMarkReadResponse> => {
    const res = await api.post<ConnectMarkReadResponse>(
      `/api/v1/connect/conversations/${encodeURIComponent(conversationId)}/read`,
      {},
      { gjobSkipDataRefresh: true },
    )
    return res.data
  },
}
