export type ConnectSourceType = 'TALENT_OUTREACH' | 'APPLICATION'

export type ConnectConversationStatus = 'PENDING' | 'ACCEPTED' | 'DECLINED'

export type ConnectInboxFilter = 'all' | 'pending' | 'unread'

export type ConnectRespondAction = 'ACCEPT' | 'DECLINE'

export interface ConnectJobContext {
  id: string
  title: string
  company_name: string
  location: string | null
  salary_min: number | null
  salary_max: number | null
  salary_fixed: number | null
  salary_type: 'RANGE' | 'FIXED' | 'NEGOTIABLE' | null
  salary_currency: string
  status: string
}

export interface ConnectApplicationContext {
  id: string
  status: string
  created_at: string
}

export interface ConnectRecruiterContext {
  recruiter_id: string
  full_name: string
  company_id: string | null
  company_name: string
  company_logo_url: string | null
}

export interface ConnectCandidateContext {
  candidate_id: string
  full_name: string
  headline: string | null
  location: string | null
  skills: string[]
  public_cv_id: string | null
  public_cv_title: string | null
  is_public: boolean
}

export interface ConnectConversationItem {
  id: string
  source_type: ConnectSourceType
  status: ConnectConversationStatus
  recruiter_id: string
  candidate_id: string
  counterpart_name: string
  counterpart_subtitle: string | null
  counterpart_logo_url: string | null
  recruiter: ConnectRecruiterContext
  candidate: ConnectCandidateContext
  job: ConnectJobContext | null
  application: ConnectApplicationContext | null
  last_message_preview: string | null
  last_message_at: string | null
  last_message_sender_id: string | null
  unread_count: number
  responded_at: string | null
  created_at: string
  updated_at: string
}

export interface ConnectConversationListResponse {
  items: ConnectConversationItem[]
  total: number
  unread_total: number
  pending_count: number
}

export interface ConnectMessageAttachment {
  filename: string
  mime_type: string
  size: number
  is_image: boolean
}

export interface ConnectMessageResponse {
  id: string
  conversation_id: string
  sender_id: string
  sender_role: 'CANDIDATE' | 'RECRUITER' | 'ADMIN'
  sender_name: string
  content: string
  attachment?: ConnectMessageAttachment | null
  read_at: string | null
  created_at: string
}

export interface ConnectMessageListResponse {
  conversation: ConnectConversationItem
  items: ConnectMessageResponse[]
  has_more: boolean
}

export interface ConnectUnreadCountResponse {
  unread_count: number
  pending_count: number
}

export interface ConnectOutreachStatusResponse {
  exists: boolean
  conversation_id: string | null
  status: ConnectConversationStatus | null
}

export interface ConnectMarkReadResponse {
  conversation_id: string
  marked_count: number
  read_at: string | null
}

export interface ConnectOutreachRequest {
  candidate_id: string
  initial_message: string
  job_id?: string | null
}

export type ConnectWsEvent =
  | { event: 'connect.ready'; user_id: string }
  | { event: 'pong' }
  | {
      event: 'connect.invite_created'
      conversation_id: string
      status: ConnectConversationStatus
      message: ConnectMessageResponse
    }
  | {
      event: 'connect.conversation_opened'
      conversation_id: string
      status: ConnectConversationStatus
    }
  | {
      event: 'connect.invite_responded'
      conversation_id: string
      status: ConnectConversationStatus
    }
  | {
      event: 'connect.message_created'
      conversation_id: string
      message: ConnectMessageResponse
    }
  | {
      event: 'connect.messages_read'
      conversation_id: string
      reader_id: string
      read_at: string | null
    }
  | {
      event: 'connect.typing'
      conversation_id: string
      sender_id: string
      is_typing: boolean
    }
