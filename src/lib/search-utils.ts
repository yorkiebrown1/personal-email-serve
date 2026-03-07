import { Email, SearchFilters } from './types';

export function advancedSearchEmails(emails: Email[], filters: SearchFilters): Email[] {
  return emails.filter(email => {
    // Text query search
    if (filters.query && filters.query.trim()) {
      const lowerQuery = filters.query.toLowerCase();
      const searchableText = [
        email.from?.name || '',
        email.from?.email || '',
        email.subject || '',
        email.body || '',
        ...(email.to || []),
        ...(email.cc || []),
      ].join(' ').toLowerCase();
      
      if (!searchableText.includes(lowerQuery)) {
        return false;
      }
    }

    // Date range filter
    if (filters.dateFrom && email.timestamp < filters.dateFrom) {
      return false;
    }
    if (filters.dateTo && email.timestamp > filters.dateTo) {
      return false;
    }

    // Has attachments filter
    if (filters.hasAttachments !== undefined && email.hasAttachments !== filters.hasAttachments) {
      return false;
    }

    // From filter
    if (filters.from) {
      const fromText = `${email.from?.name || ''} ${email.from?.email || ''}`.toLowerCase();
      if (!fromText.includes(filters.from.toLowerCase())) {
        return false;
      }
    }

    // To filter
    if (filters.to) {
      const toText = (email.to || []).join(' ').toLowerCase();
      if (!toText.includes(filters.to.toLowerCase())) {
        return false;
      }
    }

    // Folder filter
    if (filters.folder && email.folder !== filters.folder) {
      return false;
    }

    // Read status filter
    if (filters.isRead !== undefined && email.read !== filters.isRead) {
      return false;
    }

    // Starred status filter
    if (filters.isStarred !== undefined && email.starred !== filters.isStarred) {
      return false;
    }

    return true;
  });
}

export function highlightSearchTerm(text: string, searchTerm: string): string {
  if (!searchTerm || !text) return text;
  
  const regex = new RegExp(`(${searchTerm})`, 'gi');
  return text.replace(regex, '<mark>$1</mark>');
}
