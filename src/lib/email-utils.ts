import { Email } from './types';

export function formatTimestamp(timestamp: number): string {
  const now = Date.now();
  const diff = now - timestamp;
  const seconds = Math.floor(diff / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);

  if (days > 0) {
    const date = new Date(timestamp);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    if (date.toDateString() === today.toDateString()) {
      return date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true });
    } else if (date.toDateString() === yesterday.toDateString()) {
      return 'Yesterday';
    } else if (days < 7) {
      return date.toLocaleDateString('en-US', { weekday: 'short' });
    } else if (date.getFullYear() === today.getFullYear()) {
      return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    } else {
      return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    }
  } else if (hours > 0) {
    return `${hours}h ago`;
  } else if (minutes > 0) {
    return `${minutes}m ago`;
  } else {
    return 'Just now';
  }
}

export function getInitials(name: string): string {
  if (!name) return '?';
  const parts = name.trim().split(' ');
  if (parts.length === 1) {
    return parts[0].substring(0, 2).toUpperCase();
  }
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function searchEmails(emails: Email[], query: string): Email[] {
  if (!query || !query.trim()) return emails;

  const lowerQuery = query.toLowerCase();
  return emails.filter(email => {
    return (
      (email.subject || '').toLowerCase().includes(lowerQuery) ||
      (email.from?.name || '').toLowerCase().includes(lowerQuery) ||
      (email.from?.email || '').toLowerCase().includes(lowerQuery) ||
      (email.body || '').toLowerCase().includes(lowerQuery) ||
      (email.snippet || '').toLowerCase().includes(lowerQuery)
    );
  });
}

export function filterEmailsByFolder(emails: Email[], folder: string, labelId?: string): Email[] {
  if (!emails || emails.length === 0) return [];
  
  if (folder === 'starred') {
    return emails.filter(e => e.starred && e.folder !== 'trash');
  }
  if (folder === 'label' && labelId) {
    return emails.filter(e => e.labels?.includes(labelId) && e.folder !== 'trash');
  }
  return emails.filter(e => e.folder === folder);
}

export function getUnreadCount(emails: Email[], folder: string, labelId?: string): number {
  const filtered = filterEmailsByFolder(emails, folder, labelId);
  return filtered.filter(e => !e.read).length;
}

export function generateEmailSnippet(body: string, maxLength: number = 100): string {
  const stripped = body.replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();
  if (stripped.length <= maxLength) return stripped;
  return stripped.substring(0, maxLength) + '...';
}
