export interface Email {
  id: string
  from: {
    name: string
    email: string
  }
  to: string[]
  cc?: string[]
  bcc?: string[]
  subject: string
  body: string
  snippet: string
  timestamp: number
  read: boolean
  starred: boolean
  important: boolean
  labels: string[]
  folder: 'inbox' | 'sent' | 'drafts' | 'trash' | 'archive'
  hasAttachments: boolean
  attachments?: Attachment[]
  aiCategory?: string
  aiConfidence?: number
}

export interface Attachment {
  id: string
  name: string
  size: number
  type: string
}

export interface Label {
  id: string
  name: string
  color: string
  isSmart?: boolean
  description?: string
}

export interface EmailSettings {
  displayDensity: 'comfortable' | 'compact' | 'spacious'
  conversationView: boolean
  readingPane: boolean
  emailsPerPage: number
  autoAdvance: 'archive' | 'delete' | 'none'
  signature: string
  undoSendDelay: 5 | 10 | 20 | 30
  vacationResponder: {
    enabled: boolean
    subject: string
    message: string
    startDate?: string
    endDate?: string
  }
  customDomain?: {
    enabled: boolean
    domain: string
    displayName: string
    smtp: {
      host: string
      port: number
      username: string
      password: string
      encryption: 'none' | 'ssl' | 'tls'
      authMethod: 'basic' | 'oauth2' | 'apikey'
      apiKey?: string
      oauth2Token?: string
    }
    imap: {
      host: string
      port: number
      username: string
      password: string
      encryption: 'none' | 'ssl' | 'tls'
    }
  }
}

export type FolderType = 'inbox' | 'starred' | 'sent' | 'drafts' | 'trash' | 'archive' | 'label'

export type FilterConditionType = 'from' | 'to' | 'subject' | 'body' | 'hasAttachment'
export type FilterMatchType = 'contains' | 'equals' | 'startsWith' | 'endsWith' | 'notContains'

export interface FilterCondition {
  id: string
  type: FilterConditionType
  matchType: FilterMatchType
  value: string
}

export interface FilterAction {
  type: 'markAsRead' | 'star' | 'archive' | 'delete' | 'addLabel' | 'markAsImportant' | 'moveToFolder' | 'forward'
  value?: string // labelId for addLabel, folder name for moveToFolder, email address for forward
}

export interface EmailFilter {
  id: string
  name: string
  enabled: boolean
  conditions: FilterCondition[]
  matchAll: boolean
  actions: FilterAction[]
  priority: number // Higher number = higher priority
  createdAt: number
  lastModified: number
}

export interface SmartLabelConfig {
  id: string
  name: string
  description: string
  color: string
  enabled: boolean
  autoApply: boolean
  keywords?: string[]
  createdAt: number
  lastModified: number
}

export interface AICategorization {
  category: string
  confidence: number
  suggestedLabels: string[]
  reasoning?: string
}

export interface ScheduledEmail {
  id: string
  to: string[]
  cc?: string[]
  bcc?: string[]
  subject: string
  body: string
  scheduledFor: number // timestamp
  timezone: string
  createdAt: number
  status: 'pending' | 'sent' | 'cancelled' | 'failed'
  attachments?: Attachment[]
}

export interface SavedSearch {
  id: string
  name: string
  query: string
  filters: {
    dateFrom?: number
    dateTo?: number
    hasAttachments?: boolean
    from?: string
    to?: string
    folder?: string
    isRead?: boolean
    isStarred?: boolean
    query?: string
  }
  createdAt: number
  lastUsed: number
}

export interface SearchFilters {
  dateFrom?: number
  dateTo?: number
  hasAttachments?: boolean
  from?: string
  to?: string
  folder?: string
  isRead?: boolean
  isStarred?: boolean
  query?: string
}
