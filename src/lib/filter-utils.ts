import { Email, EmailFilter, FilterCondition, FilterAction } from './types'

export function checkCondition(email: Email, condition: FilterCondition): boolean {
  const { type, matchType, value } = condition
  const lowerValue = value.toLowerCase()
  
  let fieldValue: string
  
  switch (type) {
    case 'from':
      fieldValue = `${email.from?.name || ''} ${email.from?.email || ''}`.toLowerCase()
      break
    case 'to':
      fieldValue = (email.to || []).join(' ').toLowerCase()
      break
    case 'subject':
      fieldValue = (email.subject || '').toLowerCase()
      break
    case 'body':
      fieldValue = (email.body || '').toLowerCase()
      break
    case 'hasAttachment':
      return email.hasAttachments
    default:
      return false
  }
  
  switch (matchType) {
    case 'contains':
      return fieldValue.includes(lowerValue)
    case 'equals':
      return fieldValue === lowerValue
    case 'startsWith':
      return fieldValue.startsWith(lowerValue)
    case 'endsWith':
      return fieldValue.endsWith(lowerValue)
    case 'notContains':
      return !fieldValue.includes(lowerValue)
    default:
      return false
  }
}

export function emailMatchesFilter(email: Email, filter: EmailFilter): boolean {
  if (!filter.enabled) return false
  if (filter.conditions.length === 0) return false
  
  if (filter.matchAll) {
    return filter.conditions.every(condition => checkCondition(email, condition))
  } else {
    return filter.conditions.some(condition => checkCondition(email, condition))
  }
}

export function applyFilterActions(email: Email, actions: FilterAction[]): Email {
  const modifiedEmail = { ...email }
  
  for (const action of actions) {
    switch (action.type) {
      case 'markAsRead':
        modifiedEmail.read = true
        break
      case 'star':
        modifiedEmail.starred = true
        break
      case 'markAsImportant':
        modifiedEmail.important = true
        break
      case 'archive':
        modifiedEmail.folder = 'archive'
        break
      case 'delete':
        modifiedEmail.folder = 'trash'
        break
      case 'addLabel':
        if (action.value && !modifiedEmail.labels?.includes(action.value)) {
          modifiedEmail.labels = [...(modifiedEmail.labels || []), action.value]
        }
        break
      case 'moveToFolder':
        if (action.value === 'inbox' || action.value === 'archive' || action.value === 'trash') {
          modifiedEmail.folder = action.value
        }
        break
      case 'forward':
        // Forward action would need to be handled by email sending logic
        // For now, we just mark that this email should be forwarded
        console.log(`Email would be forwarded to: ${action.value}`)
        break
    }
  }
  
  return modifiedEmail
}

export function processEmailWithFilters(email: Email, filters: EmailFilter[]): Email {
  let processedEmail = { ...email }
  
  // Sort filters by priority (higher priority first)
  const sortedFilters = [...filters].sort((a, b) => (b.priority || 0) - (a.priority || 0))
  
  for (const filter of sortedFilters) {
    if (emailMatchesFilter(email, filter)) {
      processedEmail = applyFilterActions(processedEmail, filter.actions)
    }
  }
  
  return processedEmail
}

export function applyFiltersToEmails(emails: Email[], filters: EmailFilter[]): Email[] {
  return emails.map(email => processEmailWithFilters(email, filters))
}
