# Frontend API Client Usage

The frontend API client provides a complete TypeScript interface to the MailForge backend.

## Installation

The client is located at `frontend/src/api/client.ts` and is automatically available in your React components.

## Configuration

Set the API URL in your `.env` file:

```bash
VITE_API_URL=http://localhost:3000/api
```

If not set, it defaults to `http://localhost:3000/api`.

## Usage

### Import the client

```typescript
import { apiClient } from './api/client';
// or
import apiClient from './api/client';
```

### Authentication

```typescript
// Login
const { token, user } = await apiClient.login('user@example.com', 'password');

// Register
const { token, user } = await apiClient.register('user@example.com', 'password', 'John Doe');

// Logout
await apiClient.logout();
```

The client automatically:
- Stores tokens in localStorage
- Includes tokens in all authenticated requests
- Refreshes expired tokens on 401 responses
- Clears tokens on logout or refresh failure

### Emails

```typescript
// Get emails
const { data, total, page } = await apiClient.getEmails({
  folder: 'inbox',
  page: 1,
  limit: 50,
  unread: true,
});

// Get single email
const email = await apiClient.getEmail(123);

// Update email
await apiClient.updateEmail(123, {
  read: true,
  starred: false,
  folder: 'archive',
});

// Delete email
await apiClient.deleteEmail(123);

// Bulk operations
await apiClient.bulkUpdateEmails(
  [1, 2, 3],
  'markRead'
);
```

### Threading

```typescript
// Get all threads
const { data, total } = await apiClient.getThreads({
  folder: 'inbox',
  page: 1,
  limit: 20,
});

// Get specific thread
const thread = await apiClient.getThread('thread_abc123');

// Thread object includes:
// - threadId: unique identifier
// - subject: thread subject
// - participants: array of email addresses
// - emailCount: number of emails in thread
// - lastMessageDate: date of most recent message
// - unreadCount: number of unread emails
// - hasStarred: whether any email is starred
// - emails: array of all emails in thread
```

### Attachments

```typescript
// Upload attachments
const files = [file1, file2]; // File objects from input
const { attachments } = await apiClient.uploadAttachments(files, 'optional-email-id');

// Download attachment
await apiClient.downloadAttachment(attachmentId, 'filename.pdf');

// Get email attachments
const { attachments } = await apiClient.getEmailAttachments('email-message-id');

// Delete attachment
await apiClient.deleteAttachment(attachmentId);
```

### Labels

```typescript
// Get all labels
const labels = await apiClient.getLabels();

// Create label
const label = await apiClient.createLabel({
  name: 'Work',
  color: '#FF5733',
  isSmart: false,
  description: 'Work-related emails',
});

// Update label
await apiClient.updateLabel(labelId, {
  name: 'Updated Name',
  color: '#00FF00',
});

// Delete label
await apiClient.deleteLabel(labelId);
```

### Filters

```typescript
// Get all filters
const filters = await apiClient.getFilters();

// Create filter
const filter = await apiClient.createFilter({
  name: 'Auto-archive newsletters',
  enabled: true,
  matchAll: false,
  conditions: [
    {
      type: 'from',
      matchType: 'contains',
      value: 'newsletter',
    },
  ],
  actions: [
    {
      type: 'archive',
    },
  ],
});

// Update filter
await apiClient.updateFilter(filterId, { enabled: false });

// Toggle filter
await apiClient.toggleFilter(filterId, true);

// Delete filter
await apiClient.deleteFilter(filterId);
```

### Settings

```typescript
// Get settings
const settings = await apiClient.getSettings();

// Update settings
await apiClient.updateSettings({
  displayDensity: 'comfortable',
  conversationView: true,
  signature: '<p>Best regards,<br>John</p>',
  undoSendDelay: 10,
  vacationResponder: {
    enabled: true,
    startDate: '2024-12-20',
    endDate: '2024-12-30',
    message: 'I am out of office...',
    subject: 'Out of Office',
  },
});

// Add mail account
await apiClient.addMailAccount({
  domain: 'example.com',
  displayName: 'John Doe',
  smtp: {
    host: 'smtp.example.com',
    port: 587,
    username: 'john@example.com',
    password: 'password',
    encryption: 'tls',
  },
  imap: {
    host: 'imap.example.com',
    port: 993,
    username: 'john@example.com',
    password: 'password',
    encryption: 'ssl',
  },
});

// Test connection
const result = await apiClient.testConnection('both', {
  /* config */
});
```

## Error Handling

The client provides robust error handling:

```typescript
try {
  const emails = await apiClient.getEmails();
} catch (error) {
  // Error is a standard Error object with descriptive message
  console.error(error.message);
  
  // Common errors:
  // - "Authentication failed. Please log in again." (401 + refresh failed)
  // - "Too many requests. Please try again later." (429)
  // - Custom error messages from the API
}
```

## Rate Limiting

The backend implements rate limiting:
- Auth endpoints: 5 requests/minute
- API endpoints: 100 requests/minute

The client will throw an error with message "Too many requests. Please try again later." when rate limits are hit.

## TypeScript Types

All types are exported from the client:

```typescript
import { 
  Email, 
  Thread, 
  Label, 
  Filter, 
  Settings,
  User,
  Attachment,
  VacationResponder 
} from './api/client';
```

## React Hook Example

```typescript
import { useState, useEffect } from 'react';
import { apiClient, Email } from './api/client';

function EmailList() {
  const [emails, setEmails] = useState<Email[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchEmails() {
      try {
        const { data } = await apiClient.getEmails({ folder: 'inbox' });
        setEmails(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to fetch emails');
      } finally {
        setLoading(false);
      }
    }

    fetchEmails();
  }, []);

  if (loading) return <div>Loading...</div>;
  if (error) return <div>Error: {error}</div>;

  return (
    <div>
      {emails.map(email => (
        <div key={email.id}>{email.subject}</div>
      ))}
    </div>
  );
}
```

## Security Features

- Automatic token refresh on 401
- Tokens stored securely in localStorage
- All requests include authentication headers
- Rate limiting handled automatically
- CORS configured for frontend domain
