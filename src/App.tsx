import { useState, useMemo } from 'react'
import { useQueryClient } from '@tanstack/react-query'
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
import { getDefaultSmartLabels } from '@/lib/ai-categorization'
import { useAuth } from '@/contexts/AuthContext'
import {
  useEmails,
  useLabels,
  useFilters,
  useSettings,
  useUpdateEmail,
  useSendEmail,
  useBulkUpdateEmails,
  useCreateLabel,
  useDeleteLabel,
  useCreateFilter,
  useUpdateFilter,
  useDeleteFilter,
  useToggleFilter,
  useUpdateSettings,
  useUploadAttachments,
  adaptApiEmail,
  adaptApiLabel,
  adaptApiFilter,
  adaptApiSettings,
  queryKeys,
} from '@/hooks/useApi'

function App() {
  const { logout } = useAuth()
  const queryClient = useQueryClient()

  // UI state — must be declared before React Query hooks that use them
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

  // SmartLabels have no backend API — keep them in local state
  const [smartLabels, setSmartLabels] = useState<SmartLabelConfig[]>(getDefaultSmartLabels())

  // Fetch data from API using React Query
  const { data: emailsData } = useEmails({ folder: currentFolder !== 'label' ? currentFolder : undefined })
  const { data: apiLabels = [] } = useLabels()
  const { data: apiFilters = [] } = useFilters()
  const { data: apiSettings } = useSettings()

  // Adapt API types to local types used by components
  const emails: Email[] = useMemo(() => (emailsData?.data ?? []).map(adaptApiEmail), [emailsData])
  const labels: Label[] = useMemo(() => apiLabels.map(adaptApiLabel), [apiLabels])
  const filters: EmailFilter[] = useMemo(() => apiFilters.map(adaptApiFilter), [apiFilters])
  const settings: EmailSettings | undefined = useMemo(
    () => (apiSettings ? adaptApiSettings(apiSettings) : undefined),
    [apiSettings]
  )

  // Mutations
  const updateEmailMutation = useUpdateEmail()
  const sendEmailMutation = useSendEmail()
  const uploadAttachmentsMutation = useUploadAttachments()
  const bulkUpdateEmailsMutation = useBulkUpdateEmails()
  const createLabelMutation = useCreateLabel()
  const deleteLabelMutation = useDeleteLabel()
  const createFilterMutation = useCreateFilter()
  const updateFilterMutation = useUpdateFilter()
  const deleteFilterMutation = useDeleteFilter()
  const toggleFilterMutation = useToggleFilter()
  const updateSettingsMutation = useUpdateSettings()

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
    updateEmailMutation.mutate({ id: Number(id), updates: { read: true } })
  }

  const handleStarToggle = (id: string) => {
    const email = emails.find(e => e.id === id)
    if (email) {
      updateEmailMutation.mutate({ id: Number(id), updates: { starred: !email.starred } })
    }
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
    if (action === 'label') return // label bulk action not yet supported
    const emailIds = selectedIds.map(Number)
    bulkUpdateEmailsMutation.mutate({ emailIds, action })
    setSelectedIds([])
  }

  const handleMarkAllAsRead = () => {
    const emailIds = filteredEmails.map(e => Number(e.id))
    if (emailIds.length > 0) {
      bulkUpdateEmailsMutation.mutate({ emailIds, action: 'markRead' })
    }
  }

  const handleRefresh = () => {
    setSearchQuery('')
    setSelectedIds([])
    setSelectedEmailId(undefined)
    queryClient.invalidateQueries({ queryKey: queryKeys.emails() })
  }

  const handleSendEmail = (emailData: {
    to: string[]
    cc: string[]
    bcc: string[]
    subject: string
    body: string
    files: File[]
  }) => {
    const sendPayload = {
      to: emailData.to,
      cc: emailData.cc.length > 0 ? emailData.cc : undefined,
      bcc: emailData.bcc.length > 0 ? emailData.bcc : undefined,
      subject: emailData.subject,
      body: emailData.body,
    }

    if (emailData.files.length > 0) {
      uploadAttachmentsMutation.mutate(
        { files: emailData.files },
        {
          onSuccess: () => {
            sendEmailMutation.mutate(sendPayload)
          },
        }
      )
    } else {
      sendEmailMutation.mutate(sendPayload)
    }
  }

  const handleCreateLabel = (name: string, color: string) => {
    createLabelMutation.mutate({ name, color })
  }

  const handleDeleteLabel = (id: string) => {
    deleteLabelMutation.mutate(Number(id))
  }

  const handleEmailAction = (action: 'archive' | 'delete') => {
    if (!selectedEmailId) return
    const folder = action === 'archive' ? 'archive' : 'trash'
    updateEmailMutation.mutate({ id: Number(selectedEmailId), updates: { folder } })
    setSelectedEmailId(undefined)
  }

  const handleCreateFilter = (filterData: Omit<EmailFilter, 'id' | 'createdAt' | 'lastModified'>) => {
    createFilterMutation.mutate({
      name: filterData.name,
      enabled: filterData.enabled,
      matchAll: filterData.matchAll,
      conditions: filterData.conditions
        .filter(c => ['from', 'to', 'subject', 'body'].includes(c.type))
        .map(c => ({
          type: c.type as 'from' | 'to' | 'subject' | 'body',
          matchType: c.matchType as 'contains' | 'equals' | 'startsWith' | 'endsWith',
          value: c.value,
        })),
      actions: filterData.actions
        .filter(a => ['archive', 'delete', 'markRead', 'addLabel'].includes(a.type))
        .map(a => ({
          type: a.type as 'archive' | 'delete' | 'markRead' | 'addLabel',
          value: a.value,
        })),
    })
  }

  const handleUpdateFilter = (id: string, updates: Partial<EmailFilter>) => {
    updateFilterMutation.mutate({
      id: Number(id),
      data: {
        name: updates.name,
        enabled: updates.enabled,
        matchAll: updates.matchAll,
      },
    })
  }

  const handleDeleteFilter = (id: string) => {
    deleteFilterMutation.mutate(Number(id))
  }

  const handleToggleFilter = (id: string, enabled: boolean) => {
    toggleFilterMutation.mutate({ id: Number(id), enabled })
  }

  const handleGenerateSampleEmails = (_sampleEmails: Email[]) => {
    // TODO: Implement sample email generation via backend API when endpoint is available
    queryClient.invalidateQueries({ queryKey: queryKeys.emails() })
  }

  const handleImportEmails = (_importedEmails: Email[]) => {
    // TODO: Implement email import via backend API when endpoint is available
    queryClient.invalidateQueries({ queryKey: queryKeys.emails() })
  }

  const handleUpdateSmartLabel = (id: string, updates: Partial<SmartLabelConfig>) => {
    setSmartLabels((current) =>
      current.map((label) =>
        label.id === id ? { ...label, ...updates } : label
      )
    )
  }

  const handleDeleteSmartLabel = (id: string) => {
    const smartLabel = smartLabels.find(sl => sl.id === id)
    setSmartLabels((current) => current.filter((l) => l.id !== id))
    if (smartLabel) {
      const actualLabel = labels.find(l => l.name === smartLabel.name && l.isSmart)
      if (actualLabel) {
        deleteLabelMutation.mutate(Number(actualLabel.id))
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
    setSmartLabels((current) => [...current, newSmartLabel])
    createLabelMutation.mutate({
      name: labelData.name,
      color: labelData.color,
      isSmart: true,
      description: labelData.description,
    })
  }

  const handleSettingsChange = (newSettings: EmailSettings) => {
    updateSettingsMutation.mutate({
      displayDensity: newSettings.displayDensity,
      conversationView: newSettings.conversationView,
      readingPane: newSettings.readingPane,
      emailsPerPage: newSettings.emailsPerPage,
      autoAdvance: newSettings.autoAdvance,
      signature: newSettings.signature,
      undoSendDelay: newSettings.undoSendDelay,
      vacationResponder: newSettings.vacationResponder ? {
        enabled: newSettings.vacationResponder.enabled,
        startDate: newSettings.vacationResponder.startDate || '',
        endDate: newSettings.vacationResponder.endDate || '',
        message: newSettings.vacationResponder.message,
        subject: newSettings.vacationResponder.subject,
      } : undefined,
    })
  }

  const handleSmartLabelUpdateEmails = (_updater: (emails: Email[]) => Email[]) => {
    // TODO: AI categorization results are computed locally; persisting to backend
    // requires a batch update API endpoint. Refresh emails to sync with server.
    queryClient.invalidateQueries({ queryKey: queryKeys.emails() })
  }

  const defaultSettings: EmailSettings = {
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
  }

  const folderName = currentFolder === 'label' && currentLabelId
    ? labels.find((l) => l.id === currentLabelId)?.name || 'Label'
    : currentFolder

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      <EmailSidebar
        currentFolder={currentFolder}
        currentLabelId={currentLabelId}
        onFolderChange={handleFolderChange}
        onComposeClick={() => setComposeOpen(true)}
        onSettingsClick={() => setSettingsOpen(true)}
        labels={labels}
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
            labels={labels}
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
            labels={labels}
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
        settings={settings || defaultSettings}
        onSettingsChange={handleSettingsChange}
        emails={emails}
        labels={labels}
        onImportEmails={handleImportEmails}
      />

      <LabelManager
        open={labelManagerOpen}
        onClose={() => setLabelManagerOpen(false)}
        labels={labels}
        onCreateLabel={handleCreateLabel}
        onDeleteLabel={handleDeleteLabel}
      />

      <FilterManager
        open={filterManagerOpen}
        onClose={() => setFilterManagerOpen(false)}
        filters={filters}
        labels={labels}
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
        smartLabels={smartLabels}
        onUpdateSmartLabel={handleUpdateSmartLabel}
        onDeleteSmartLabel={handleDeleteSmartLabel}
        onCreateSmartLabel={handleCreateSmartLabel}
        emails={emails}
        labels={labels}
        onUpdateEmails={handleSmartLabelUpdateEmails}
      />

      <MailServerDialog
        open={mailServerOpen}
        onClose={() => setMailServerOpen(false)}
        settings={settings || defaultSettings}
      />

      <Toaster />
    </div>
  )
}

export default App
