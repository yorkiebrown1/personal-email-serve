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
}

export interface EmailSettings {
  displayDensity: 'comfortable' | 'compact' | 'spacious'
  conversationView: boolean
  readingPane: boolean
  emailsPerPage: number
  autoAdvance: 'archive' | 'delete' | 'none'
  signature: string
  vacationResponder: {
    enabled: boolean
    subject: string
    message: string
    startDate?: string
    endDate?: string
  }
}

export type FolderType = 'inbox' | 'starred' | 'sent' | 'drafts' | 'trash' | 'archive' | 'label'
