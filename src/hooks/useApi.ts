import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { apiClient } from '@/api/client'
import type {
  Email as ApiEmail,
  Label as ApiLabel,
  Filter as ApiFilter,
  Settings as ApiSettings,
  FilterCondition,
  FilterAction,
  ImportEmailPayload,
  SavedSearch,
} from '@/api/client'

// ============================================================================
// Query Keys
// ============================================================================

export const queryKeys = {
  emails: (params?: object) => ['emails', params] as const,
  email: (id: number) => ['emails', id] as const,
  emailSearch: (q: string) => ['emails', 'search', q] as const,
  threads: (params?: object) => ['threads', params] as const,
  thread: (id: string) => ['threads', id] as const,
  labels: () => ['labels'] as const,
  filters: () => ['filters'] as const,
  settings: () => ['settings'] as const,
  scheduledEmails: (status?: string) => ['scheduled-emails', status] as const,
  savedSearches: () => ['saved-searches'] as const,
}

// ============================================================================
// Email Hooks
// ============================================================================

export function useEmails(params?: {
  folder?: string;
  page?: number;
  limit?: number;
  unread?: boolean;
  starred?: boolean;
  labelId?: number;
}) {
  return useQuery({
    queryKey: queryKeys.emails(params),
    queryFn: () => apiClient.getEmails(params),
    enabled: apiClient.isAuthenticated(),
  })
}

export function useEmail(id: number | undefined) {
  return useQuery({
    queryKey: queryKeys.email(id!),
    queryFn: () => apiClient.getEmail(id!),
    enabled: !!id && apiClient.isAuthenticated(),
  })
}

export function useUpdateEmail() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, updates }: { id: number; updates: { read?: boolean; starred?: boolean; important?: boolean; folder?: string } }) =>
      apiClient.updateEmail(id, updates),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['emails'] })
    },
  })
}

export function useDeleteEmail() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => apiClient.deleteEmail(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['emails'] })
    },
  })
}

export function useSendEmail() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: {
      to: string[];
      cc?: string[];
      bcc?: string[];
      subject: string;
      body: string;
      isDraft?: boolean;
      inReplyTo?: string;
      references?: string;
      attachments?: Array<{ filename: string; mimeType: string; size: number; path?: string; url?: string }>;
    }) => apiClient.sendEmail(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['emails'] })
    },
    onError: (error: Error) => {
      // eslint-disable-next-line no-console
      console.error('Send email failed:', error.message)
    },
  })
}

export function useImportEmails() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (emails: ImportEmailPayload[]) => apiClient.importEmails(emails),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['emails'] })
    },
  })
}

export function useSearchEmails(q: string, page = 1, limit = 50) {
  return useQuery({
    queryKey: queryKeys.emailSearch(q),
    queryFn: () => apiClient.searchEmails(q, page, limit),
    enabled: q.trim().length > 0 && apiClient.isAuthenticated(),
  })
}

// ============================================================================
// Scheduled Email Hooks
// ============================================================================

export function useScheduledEmails(status = 'pending') {
  return useQuery({
    queryKey: queryKeys.scheduledEmails(status),
    queryFn: () => apiClient.getScheduledEmails(status),
    enabled: apiClient.isAuthenticated(),
  })
}

export function useScheduleEmail() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: {
      to: string[];
      cc?: string[];
      bcc?: string[];
      subject: string;
      body: string;
      scheduledFor: string;
      timezone: string;
    }) => apiClient.scheduleEmail(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.scheduledEmails() })
    },
  })
}

export function useCancelScheduledEmail() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => apiClient.cancelScheduledEmail(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.scheduledEmails() })
    },
  })
}

// ============================================================================
// Saved Search Hooks
// ============================================================================

export function useSavedSearches() {
  return useQuery({
    queryKey: queryKeys.savedSearches(),
    queryFn: () => apiClient.getSavedSearches(),
    enabled: apiClient.isAuthenticated(),
  })
}

export function useCreateSavedSearch() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: { name: string; query?: string; filters: Record<string, unknown> }) =>
      apiClient.createSavedSearch(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.savedSearches() })
    },
  })
}

export function useDeleteSavedSearch() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => apiClient.deleteSavedSearch(id),
    onSuccess: (_data: { deleted: boolean }, id: string) => {
      queryClient.removeQueries({ queryKey: ['saved-searches', id] })
      queryClient.invalidateQueries({ queryKey: queryKeys.savedSearches() })
    },
  })
}

export function useBulkUpdateEmails() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ emailIds, action, value }: { emailIds: number[]; action: 'archive' | 'delete' | 'markRead' | 'markUnread' | 'addLabel'; value?: string }) =>
      apiClient.bulkUpdateEmails(emailIds, action, value),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['emails'] })
    },
  })
}

// ============================================================================
// Thread Hooks
// ============================================================================

export function useThreads(params?: { folder?: string; page?: number; limit?: number }) {
  return useQuery({
    queryKey: queryKeys.threads(params),
    queryFn: () => apiClient.getThreads(params),
    enabled: apiClient.isAuthenticated(),
  })
}

export function useThread(threadId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.thread(threadId!),
    queryFn: () => apiClient.getThread(threadId!),
    enabled: !!threadId && apiClient.isAuthenticated(),
  })
}

// ============================================================================
// Label Hooks
// ============================================================================

export function useLabels() {
  return useQuery({
    queryKey: queryKeys.labels(),
    queryFn: () => apiClient.getLabels(),
    enabled: apiClient.isAuthenticated(),
  })
}

export function useCreateLabel() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: { name: string; color: string; isSmart?: boolean; description?: string }) =>
      apiClient.createLabel(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.labels() })
    },
  })
}

export function useUpdateLabel() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: Partial<ApiLabel> }) =>
      apiClient.updateLabel(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.labels() })
    },
  })
}

export function useDeleteLabel() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => apiClient.deleteLabel(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.labels() })
      queryClient.invalidateQueries({ queryKey: ['emails'] })
    },
  })
}

// ============================================================================
// Filter Hooks
// ============================================================================

export function useFilters() {
  return useQuery({
    queryKey: queryKeys.filters(),
    queryFn: () => apiClient.getFilters(),
    enabled: apiClient.isAuthenticated(),
  })
}

export function useCreateFilter() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: { name: string; enabled?: boolean; matchAll?: boolean; conditions: FilterCondition[]; actions: FilterAction[] }) =>
      apiClient.createFilter(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.filters() })
    },
  })
}

export function useUpdateFilter() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: Partial<ApiFilter> }) =>
      apiClient.updateFilter(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.filters() })
    },
  })
}

export function useDeleteFilter() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => apiClient.deleteFilter(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.filters() })
    },
  })
}

export function useToggleFilter() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, enabled }: { id: number; enabled: boolean }) =>
      apiClient.toggleFilter(id, enabled),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.filters() })
    },
  })
}

// ============================================================================
// Settings Hooks
// ============================================================================

export function useSettings() {
  return useQuery({
    queryKey: queryKeys.settings(),
    queryFn: () => apiClient.getSettings(),
    enabled: apiClient.isAuthenticated(),
  })
}

export function useUpdateSettings() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: Partial<ApiSettings>) => apiClient.updateSettings(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.settings() })
    },
  })
}

// ============================================================================
// Attachment Hooks
// ============================================================================

export function useUploadAttachments() {
  return useMutation({
    mutationFn: ({ files, emailId }: { files: File[]; emailId?: string }) =>
      apiClient.uploadAttachments(files, emailId),
  })
}

export function useDeleteAttachment() {
  return useMutation({
    mutationFn: (id: number) => apiClient.deleteAttachment(id),
  })
}

// ============================================================================
// Type Adapters: API types → local types
// ============================================================================

import type { Email, Label, EmailFilter, EmailSettings } from '@/lib/types'

/**
 * Convert an API Email to the local Email type used by components
 */
export function adaptApiEmail(apiEmail: ApiEmail): Email {
  return {
    id: String(apiEmail.id),
    from: {
      name: apiEmail.from.name || '',
      email: apiEmail.from.email,
    },
    to: apiEmail.to,
    cc: apiEmail.cc,
    bcc: apiEmail.bcc,
    subject: apiEmail.subject,
    body: apiEmail.body,
    snippet: apiEmail.snippet || '',
    timestamp: new Date(apiEmail.timestamp).getTime(),
    read: apiEmail.read,
    starred: apiEmail.starred,
    important: apiEmail.important,
    labels: (apiEmail.labels || []).map((el) => String(el.labelId)),
    folder: (apiEmail.folder as Email['folder']) || 'inbox',
    hasAttachments: apiEmail.hasAttachments,
    attachments: apiEmail.attachments?.map((a) => ({
      id: String(a.id),
      name: a.filename,
      size: a.size,
      type: a.mimeType,
    })),
    aiCategory: apiEmail.aiCategory,
    aiConfidence: apiEmail.aiConfidence,
  }
}

/**
 * Convert an API Label to the local Label type used by components
 */
export function adaptApiLabel(apiLabel: ApiLabel): Label {
  return {
    id: String(apiLabel.id),
    name: apiLabel.name,
    color: apiLabel.color,
    isSmart: apiLabel.isSmart,
    description: apiLabel.description,
  }
}

/**
 * Convert an API Filter to the local EmailFilter type used by components
 */
export function adaptApiFilter(apiFilter: ApiFilter): EmailFilter {
  return {
    id: String(apiFilter.id),
    name: apiFilter.name,
    enabled: apiFilter.enabled,
    conditions: apiFilter.conditions.map((c, idx) => ({
      id: `condition-${apiFilter.id}-${idx}`,
      type: c.type as any,
      matchType: c.matchType as any,
      value: c.value,
    })),
    matchAll: apiFilter.matchAll,
    actions: apiFilter.actions.map((a) => ({
      type: a.type as any,
      value: a.value,
    })),
    priority: 0,
    createdAt: new Date(apiFilter.createdAt).getTime(),
    lastModified: new Date(apiFilter.updatedAt).getTime(),
  }
}

/**
 * Convert API Settings to the local EmailSettings type used by components
 */
export function adaptApiSettings(apiSettings: ApiSettings): EmailSettings {
  return {
    displayDensity: (apiSettings.displayDensity as EmailSettings['displayDensity']) || 'comfortable',
    conversationView: apiSettings.conversationView,
    readingPane: apiSettings.readingPane,
    emailsPerPage: apiSettings.emailsPerPage,
    autoAdvance: (apiSettings.autoAdvance as EmailSettings['autoAdvance']) || 'archive',
    signature: apiSettings.signature || '',
    undoSendDelay: (apiSettings.undoSendDelay as EmailSettings['undoSendDelay']) || 10,
    vacationResponder: {
      enabled: apiSettings.vacationResponder?.enabled || false,
      subject: apiSettings.vacationResponder?.subject || '',
      message: apiSettings.vacationResponder?.message || '',
      startDate: apiSettings.vacationResponder?.startDate,
      endDate: apiSettings.vacationResponder?.endDate,
    },
  }
}
