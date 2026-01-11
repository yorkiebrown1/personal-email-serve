import { useState, useMemo, useEffect } from 'react'
import { useKV } from '@github/spark/hooks'
import { Toaster } from '@/components/ui/sonner'
import { EmailSidebar } from '@/components/EmailSidebar'
import { EmailListView } from '@/components/EmailListView'
import { EmailReader } from '@/components/EmailReader'
import { ComposeDialog } from '@/components/ComposeDialog'
import { SettingsDialog } from '@/components/SettingsDialog'
import { LabelManager } from '@/components/LabelManager'
import { FilterManager } from '@/components/FilterManager'
import { SampleEmailGenerator } from '@/components/SampleEmailGenerator'
import { SmartLabelManager } from '@/components/SmartLabelManager'
import { MailServerDialog } from '@/components/MailServerDialog'
import { Email, Label, EmailSettings, EmailFilter, SmartLabelConfig } from '@/lib/types'
import { searchEmails, filterEmailsByFolder, getUnreadCount } from '@/lib/email-utils'
import { processEmailWithFilters } from '@/lib/filter-utils'
import { getDefaultSmartLabels } from '@/lib/ai-categorization'
import { useAuth } from '@/contexts/AuthContext'

function App() {
  const { logout } = useAuth()
  const [emails, setEmails] = useKV<Email[]>('emails', [])
  const [labels, setLabels] = useKV<Label[]>('labels', [])
  const [filters, setFilters] = useKV<EmailFilter[]>('filters', [])
  const [smartLabels, setSmartLabels] = useKV<SmartLabelConfig[]>('smartLabels', getDefaultSmartLabels())
  const [settings, setSettings] = useKV<EmailSettings>('settings', {
    displayDensity: 'comfortable',
    conversationView: true,
    readingPane: false,
    emailsPerPage: 50,
    autoAdvance: 'archive',
    signature: '',
    undoSendDelay: 10,
    vacationResponder: {
      enabled: false,
      subject: '',
      message: ''
    },
    customDomain: {
      enabled: false,
      domain: '',
      displayName: '',
      smtp: {
        host: '',
        port: 587,
        username: '',
        password: '',
        encryption: 'tls',
        authMethod: 'basic'
      },
      imap: {
        host: '',
        port: 993,
        username: '',
        password: '',
        encryption: 'ssl'
      }
    }
  })

  const [currentFolder, setCurrentFolder] = useState('inbox')
  const [currentLabelId, setCurrentLabelId] = useState<string>()
  const [selectedEmailId, setSelectedEmailId] = useState<string>()
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [searchQuery, setSearchQuery] = useState('')
  const [composeOpen, setComposeOpen] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [labelManagerOpen, setLabelManagerOpen] = useState(false)
  const [filterManagerOpen, setFilterManagerOpen] = useState(false)
  const [sampleGeneratorOpen, setSampleGeneratorOpen] = useState(false)
  const [smartLabelManagerOpen, setSmartLabelManagerOpen] = useState(false)
  const [mailServerOpen, setMailServerOpen] = useState(false)

  useEffect(() => {
    if (smartLabels && labels) {
      const smartLabelNames = smartLabels.map(sl => sl.name)
      const existingSmartLabelNames = labels.filter(l => l.isSmart).map(l => l.name)
      
      const missingSmartLabels = smartLabels.filter(sl => !existingSmartLabelNames.includes(sl.name))
      
      if (missingSmartLabels.length > 0) {
        const newLabels: Label[] = missingSmartLabels.map(sl => ({
          id: `label-smart-${sl.id}`,
          name: sl.name,
          color: sl.color,
          isSmart: true,
          description: sl.description
        }))
        
        setLabels((current) => [...(current || []), ...newLabels])
      }
    }
  }, [smartLabels, labels, setLabels])

  const filteredEmails = useMemo(() => {
    if (!emails) return []
    let result = filterEmailsByFolder(emails, currentFolder, currentLabelId)
    if (searchQuery) {
      result = searchEmails(result, searchQuery)
    }
    return result.sort((a, b) => b.timestamp - a.timestamp)
  }, [emails, currentFolder, currentLabelId, searchQuery])

  const selectedEmail = useMemo(() => {
    if (!emails) return undefined
    return emails.find((e) => e.id === selectedEmailId)
  }, [emails, selectedEmailId])

  const unreadCounts = useMemo(() => {
    if (!emails || !labels) return {}
    const counts: Record<string, number> = {
      inbox: getUnreadCount(emails, 'inbox'),
      starred: getUnreadCount(emails, 'starred'),
      drafts: getUnreadCount(emails, 'drafts')
    }
    labels.forEach((label) => {
      counts[`label-${label.id}`] = getUnreadCount(emails, 'label', label.id)
    })
    return counts
  }, [emails, labels])

  const handleFolderChange = (folder: string, labelId?: string) => {
    setCurrentFolder(folder)
    setCurrentLabelId(labelId)
    setSelectedEmailId(undefined)
    setSelectedIds([])
    setSearchQuery('')
  }

  const handleOpenEmail = (id: string) => {
    setSelectedEmailId(id)
    setEmails((current) =>
      (current || []).map((email) =>
        email.id === id ? { ...email, read: true } : email
      )
    )
  }

  const handleStarToggle = (id: string) => {
    setEmails((current) =>
      (current || []).map((email) =>
        email.id === id ? { ...email, starred: !email.starred } : email
      )
    )
  }

  const handleSelectEmail = (id: string) => {
    setSelectedIds((current) =>
      current.includes(id)
        ? current.filter((i) => i !== id)
        : [...current, id]
    )
  }

  const handleSelectAll = (checked: boolean) => {
    setSelectedIds(checked ? filteredEmails.map((e) => e.id) : [])
  }

  const handleBulkAction = (action: 'archive' | 'delete' | 'markRead' | 'markUnread' | 'label') => {
    setEmails((current) =>
      (current || []).map((email) => {
        if (!selectedIds.includes(email.id)) return email

        switch (action) {
          case 'archive':
            return { ...email, folder: 'archive' as const }
          case 'delete':
            return { ...email, folder: 'trash' as const }
          case 'markRead':
            return { ...email, read: true }
          case 'markUnread':
            return { ...email, read: false }
          default:
            return email
        }
      })
    )
    setSelectedIds([])
  }

  const handleMarkAllAsRead = () => {
    setEmails((current) =>
      (current || []).map((email) => {
        if (filteredEmails.find(e => e.id === email.id)) {
          return { ...email, read: true }
        }
        return email
      })
    )
  }

  const handleRefresh = () => {
    setSearchQuery('')
    setSelectedIds([])
    setSelectedEmailId(undefined)
  }

  const handleSendEmail = (emailData: {
    to: string[]
    cc: string[]
    bcc: string[]
    subject: string
    body: string
  }) => {
    let newEmail: Email = {
      id: `email-${Date.now()}`,
      from: {
        name: 'Me',
        email: 'me@mailforge.app'
      },
      to: emailData.to,
      cc: emailData.cc,
      bcc: emailData.bcc,
      subject: emailData.subject,
      body: emailData.body.replace(/\n/g, '<br>'),
      snippet: emailData.body.substring(0, 100),
      timestamp: Date.now(),
      read: true,
      starred: false,
      important: false,
      labels: [],
      folder: 'sent',
      hasAttachments: false
    }

    newEmail = processEmailWithFilters(newEmail, filters || [])

    setEmails((current) => [newEmail, ...(current || [])])
  }

  const handleCreateLabel = (name: string, color: string) => {
    const newLabel: Label = {
      id: `label-${Date.now()}`,
      name,
      color
    }
    setLabels((current) => [...(current || []), newLabel])
  }

  const handleDeleteLabel = (id: string) => {
    setLabels((current) => (current || []).filter((l) => l.id !== id))
    setEmails((current) =>
      (current || []).map((email) => ({
        ...email,
        labels: (email.labels || []).filter((labelId) => labelId !== id)
      }))
    )
  }

  const handleEmailAction = (action: 'archive' | 'delete') => {
    if (!selectedEmailId) return

    setEmails((current) =>
      (current || []).map((email) =>
        email.id === selectedEmailId
          ? { ...email, folder: action === 'archive' ? 'archive' : 'trash' }
          : email
      )
    )
    setSelectedEmailId(undefined)
  }

  const handleCreateFilter = (filterData: Omit<EmailFilter, 'id' | 'createdAt' | 'lastModified'>) => {
    const newFilter: EmailFilter = {
      ...filterData,
      id: `filter-${Date.now()}`,
      createdAt: Date.now(),
      lastModified: Date.now(),
    }
    setFilters((current) => [...(current || []), newFilter])
  }

  const handleUpdateFilter = (id: string, updates: Partial<EmailFilter>) => {
    setFilters((current) =>
      (current || []).map((filter) =>
        filter.id === id
          ? { ...filter, ...updates, lastModified: Date.now() }
          : filter
      )
    )
  }

  const handleDeleteFilter = (id: string) => {
    setFilters((current) => (current || []).filter((f) => f.id !== id))
  }

  const handleToggleFilter = (id: string, enabled: boolean) => {
    setFilters((current) =>
      (current || []).map((filter) =>
        filter.id === id ? { ...filter, enabled, lastModified: Date.now() } : filter
      )
    )
  }

  const handleGenerateSampleEmails = (sampleEmails: Email[]) => {
    const processedEmails = sampleEmails.map(email => 
      processEmailWithFilters(email, filters || [])
    )
    setEmails((current) => [...processedEmails, ...(current || [])])
  }

  const handleImportEmails = (importedEmails: Email[]) => {
    const processedEmails = importedEmails.map(email => 
      processEmailWithFilters(email, filters || [])
    )
    setEmails((current) => [...processedEmails, ...(current || [])])
  }

  const handleUpdateSmartLabel = (id: string, updates: Partial<SmartLabelConfig>) => {
    setSmartLabels((current) =>
      (current || []).map((label) =>
        label.id === id ? { ...label, ...updates } : label
      )
    )
  }

  const handleDeleteSmartLabel = (id: string) => {
    setSmartLabels((current) => (current || []).filter((l) => l.id !== id))
    const smartLabel = smartLabels?.find(sl => sl.id === id)
    if (smartLabel) {
      const actualLabel = labels?.find(l => l.name === smartLabel.name && l.isSmart)
      if (actualLabel) {
        setLabels((current) => (current || []).filter((l) => l.id !== actualLabel.id))
      }
    }
  }

  const handleCreateSmartLabel = (labelData: Omit<SmartLabelConfig, 'id' | 'createdAt' | 'lastModified'>) => {
    const newSmartLabel: SmartLabelConfig = {
      ...labelData,
      id: `smart-label-${Date.now()}`,
      createdAt: Date.now(),
      lastModified: Date.now()
    }
    setSmartLabels((current) => [...(current || []), newSmartLabel])
    
    const newLabel: Label = {
      id: `label-smart-${Date.now()}`,
      name: labelData.name,
      color: labelData.color,
      isSmart: true,
      description: labelData.description
    }
    setLabels((current) => [...(current || []), newLabel])
  }

  const folderName = currentFolder === 'label' && currentLabelId
    ? (labels || []).find((l) => l.id === currentLabelId)?.name || 'Label'
    : currentFolder

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      <EmailSidebar
        currentFolder={currentFolder}
        currentLabelId={currentLabelId}
        onFolderChange={handleFolderChange}
        onComposeClick={() => setComposeOpen(true)}
        onSettingsClick={() => setSettingsOpen(true)}
        labels={labels || []}
        unreadCounts={unreadCounts}
        onCreateLabel={() => setLabelManagerOpen(true)}
        onManageFilters={() => setFilterManagerOpen(true)}
        onGenerateSamples={() => setSampleGeneratorOpen(true)}
        onManageSmartLabels={() => setSmartLabelManagerOpen(true)}
        onMailServerClick={() => setMailServerOpen(true)}
        onLogout={logout}
      />

      <div className="flex-1">
        {selectedEmail ? (
          <EmailReader
            email={selectedEmail}
            labels={labels || []}
            onBack={() => setSelectedEmailId(undefined)}
            onReply={() => {
              setComposeOpen(true)
            }}
            onForward={() => setComposeOpen(true)}
            onArchive={() => handleEmailAction('archive')}
            onDelete={() => handleEmailAction('delete')}
            onStarToggle={() => handleStarToggle(selectedEmail.id)}
          />
        ) : (
          <EmailListView
            emails={filteredEmails}
            selectedIds={selectedIds}
            onSelectEmail={handleSelectEmail}
            onSelectAll={handleSelectAll}
            onOpenEmail={handleOpenEmail}
            onStarToggle={handleStarToggle}
            onBulkAction={handleBulkAction}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            folderName={folderName}
            labels={labels || []}
            onRefresh={handleRefresh}
            onMarkAllAsRead={handleMarkAllAsRead}
          />
        )}
      </div>

      <ComposeDialog
        open={composeOpen}
        onClose={() => setComposeOpen(false)}
        onSend={handleSendEmail}
        undoSendDelay={settings?.undoSendDelay || 10}
        settings={settings}
      />

      <SettingsDialog
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        settings={settings || {
          displayDensity: 'comfortable',
          conversationView: true,
          readingPane: false,
          emailsPerPage: 50,
          autoAdvance: 'archive',
          signature: '',
          undoSendDelay: 10,
          vacationResponder: {
            enabled: false,
            subject: '',
            message: ''
          },
          customDomain: {
            enabled: false,
            domain: '',
            displayName: '',
            smtp: {
              host: '',
              port: 587,
              username: '',
              password: '',
              encryption: 'tls',
              authMethod: 'basic'
            },
            imap: {
              host: '',
              port: 993,
              username: '',
              password: '',
              encryption: 'ssl'
            }
          }
        }}
        onSettingsChange={setSettings}
        emails={emails || []}
        labels={labels || []}
        onImportEmails={handleImportEmails}
      />

      <LabelManager
        open={labelManagerOpen}
        onClose={() => setLabelManagerOpen(false)}
        labels={labels || []}
        onCreateLabel={handleCreateLabel}
        onDeleteLabel={handleDeleteLabel}
      />

      <FilterManager
        open={filterManagerOpen}
        onClose={() => setFilterManagerOpen(false)}
        filters={filters || []}
        labels={labels || []}
        onCreateFilter={handleCreateFilter}
        onUpdateFilter={handleUpdateFilter}
        onDeleteFilter={handleDeleteFilter}
        onToggleFilter={handleToggleFilter}
      />

      <SampleEmailGenerator
        open={sampleGeneratorOpen}
        onClose={() => setSampleGeneratorOpen(false)}
        onGenerateEmails={handleGenerateSampleEmails}
      />

      <SmartLabelManager
        open={smartLabelManagerOpen}
        onClose={() => setSmartLabelManagerOpen(false)}
        smartLabels={smartLabels || []}
        onUpdateSmartLabel={handleUpdateSmartLabel}
        onDeleteSmartLabel={handleDeleteSmartLabel}
        onCreateSmartLabel={handleCreateSmartLabel}
        emails={emails || []}
        labels={labels || []}
        onUpdateEmails={setEmails}
      />

      <MailServerDialog
        open={mailServerOpen}
        onClose={() => setMailServerOpen(false)}
        settings={settings || {
          displayDensity: 'comfortable',
          conversationView: true,
          readingPane: false,
          emailsPerPage: 50,
          autoAdvance: 'archive',
          signature: '',
          undoSendDelay: 10,
          vacationResponder: {
            enabled: false,
            subject: '',
            message: ''
          },
          customDomain: {
            enabled: false,
            domain: '',
            displayName: '',
            smtp: {
              host: '',
              port: 587,
              username: '',
              password: '',
              encryption: 'tls',
              authMethod: 'basic'
            },
            imap: {
              host: '',
              port: 993,
              username: '',
              password: '',
              encryption: 'ssl'
            }
          }
        }}
      />

      <Toaster />
    </div>
  )
}

export default App