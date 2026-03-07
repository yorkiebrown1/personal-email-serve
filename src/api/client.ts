/**
 * Frontend API Client for MailForge
 * Complete TypeScript client with types, token refresh, and error handling
 */

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

// ============================================================================
// Types
// ============================================================================

export interface User {
  id: number;
  email: string;
  name?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Email {
  id: number;
  userId: number;
  messageId: string;
  threadId?: string;
  inReplyTo?: string;
  references?: string;
  from: { name?: string; email: string };
  to: string[];
  cc?: string[];
  bcc?: string[];
  subject: string;
  body: string;
  snippet?: string;
  timestamp: string;
  read: boolean;
  starred: boolean;
  important: boolean;
  folder: string;
  hasAttachments: boolean;
  attachments?: Attachment[];
  aiCategory?: string;
  aiConfidence?: number;
  labels?: EmailLabel[];
  createdAt: string;
  updatedAt: string;
}

export interface Thread {
  threadId: string;
  subject: string;
  participants: string[];
  emailCount: number;
  lastMessageDate: string;
  unreadCount: number;
  hasStarred: boolean;
  emails: Email[];
}

export interface Label {
  id: number;
  userId: number;
  name: string;
  color: string;
  isSmart: boolean;
  description?: string;
  createdAt: string;
  updatedAt: string;
}

export interface EmailLabel {
  emailId: number;
  labelId: number;
  label: Label;
}

export interface Filter {
  id: number;
  userId: number;
  name: string;
  enabled: boolean;
  conditions: FilterCondition[];
  matchAll: boolean;
  actions: FilterAction[];
  createdAt: string;
  updatedAt: string;
}

export interface FilterCondition {
  type: 'from' | 'to' | 'subject' | 'body';
  matchType: 'contains' | 'equals' | 'startsWith' | 'endsWith';
  value: string;
}

export interface FilterAction {
  type: 'archive' | 'delete' | 'markRead' | 'addLabel';
  value?: string;
}

export interface Settings {
  id: number;
  userId: number;
  displayDensity: string;
  conversationView: boolean;
  readingPane: boolean;
  emailsPerPage: number;
  autoAdvance: string;
  signature?: string;
  undoSendDelay: number;
  vacationResponder?: VacationResponder;
  createdAt: string;
  updatedAt: string;
}

export interface VacationResponder {
  enabled: boolean;
  startDate: string;
  endDate: string;
  message: string;
  subject?: string;
}

export interface MailAccount {
  id: number;
  userId: number;
  domain: string;
  displayName?: string;
  smtpHost: string;
  smtpPort: number;
  smtpUsername: string;
  smtpEncryption: string;
  smtpAuthMethod: string;
  imapHost: string;
  imapPort: number;
  imapUsername: string;
  imapEncryption: string;
  enabled: boolean;
  lastSync?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Attachment {
  id: number;
  filename: string;
  mimeType: string;
  size: number;
  path: string;
  url: string;
}

export interface AuthResponse {
  token: string;
  refreshToken?: string;
  user: User;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit?: number;
}

export interface ConnectionConfig {
  host: string;
  port: number;
  username: string;
  password: string;
  encryption: string;
  authMethod?: string;
}

export interface ApiError {
  error: string;
  details?: unknown;
}

export interface SendEmailData {
  to: string[];
  cc?: string[];
  bcc?: string[];
  subject: string;
  body: string;
  inReplyTo?: string;
  references?: string;
  attachments?: number[];
}

class ApiClient {
  private token: string | null = null;
  private refreshToken: string | null = null;
  private refreshPromise: Promise<void> | null = null;

  constructor() {
    // Load tokens from localStorage
    if (typeof window !== 'undefined') {
      this.token = localStorage.getItem('auth_token');
      this.refreshToken = localStorage.getItem('refresh_token');
    }
  }

  /**
   * Check if user is authenticated (has a token)
   */
  isAuthenticated(): boolean {
    return !!this.token;
  }

  /**
   * Set authentication tokens
   */
  setTokens(token: string, refreshToken?: string) {
    this.token = token;
    if (refreshToken) {
      this.refreshToken = refreshToken;
    }

    if (typeof window !== 'undefined') {
      localStorage.setItem('auth_token', token);
      if (refreshToken) {
        localStorage.setItem('refresh_token', refreshToken);
      }
    }
  }

  /**
   * Clear authentication tokens
   */
  clearTokens() {
    this.token = null;
    this.refreshToken = null;

    if (typeof window !== 'undefined') {
      localStorage.removeItem('auth_token');
      localStorage.removeItem('refresh_token');
      localStorage.removeItem('auth_user');
    }
  }

  /**
   * Refresh the access token
   */
  private async refreshAccessToken(): Promise<void> {
    // If already refreshing, wait for that to complete
    if (this.refreshPromise) {
      return this.refreshPromise;
    }

    this.refreshPromise = (async () => {
      try {
        if (!this.refreshToken) {
          throw new Error('No refresh token available');
        }

        const response = await fetch(`${API_BASE_URL}/auth/refresh`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${this.refreshToken}`,
          },
        });

        if (!response.ok) {
          throw new Error('Failed to refresh token');
        }

        const data: AuthResponse = await response.json();
        this.setTokens(data.token, data.refreshToken);
      } catch (error) {
        // Clear tokens on refresh failure
        this.clearTokens();
        throw error;
      } finally {
        this.refreshPromise = null;
      }
    })();

    return this.refreshPromise;
  }

  /**
   * Make an authenticated API request
   */
  async request<T>(
    endpoint: string,
    options: RequestInit = {},
    retryOn401 = true
  ): Promise<T> {
    const headers: HeadersInit = {
      'Content-Type': 'application/json',
      ...options.headers,
    };

    if (this.token) {
      (headers as Record<string, string>)['Authorization'] = `Bearer ${this.token}`;
    }

    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      headers,
    });

    // Handle 401 with token refresh
    if (response.status === 401 && retryOn401 && this.refreshToken) {
      try {
        await this.refreshAccessToken();
        // Retry the request with new token
        return this.request<T>(endpoint, options, false);
      } catch (error) {
        // Refresh failed, clear tokens and throw
        this.clearTokens();
        throw new Error('Authentication failed. Please log in again.');
      }
    }

    // Handle rate limiting
    if (response.status === 429) {
      throw new Error('Too many requests. Please try again later.');
    }

    // Handle other errors
    if (!response.ok) {
      const error: ApiError = await response.json().catch(() => ({
        error: `HTTP ${response.status}: ${response.statusText}`,
      }));
      throw new Error(error.error || 'Request failed');
    }

    // Handle 204 No Content
    if (response.status === 204) {
      return undefined as unknown as T;
    }

    return response.json();
  }

  /**
   * Upload files with multipart/form-data
   */
  private async uploadRequest<T>(
    endpoint: string,
    formData: FormData,
    retryOn401 = true
  ): Promise<T> {
    const headers: HeadersInit = {};

    if (this.token) {
      (headers as Record<string, string>)['Authorization'] = `Bearer ${this.token}`;
    }

    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      method: 'POST',
      headers,
      body: formData,
    });

    // Handle 401 with token refresh
    if (response.status === 401 && retryOn401 && this.refreshToken) {
      try {
        await this.refreshAccessToken();
        return this.uploadRequest<T>(endpoint, formData, false);
      } catch (error) {
        this.clearTokens();
        throw new Error('Authentication failed. Please log in again.');
      }
    }

    if (!response.ok) {
      const error: ApiError = await response.json().catch(() => ({
        error: `HTTP ${response.status}: ${response.statusText}`,
      }));
      throw new Error(error.error || 'Upload failed');
    }

    return response.json();
  }

  // ============================================================================
  // Authentication
  // ============================================================================

  async login(email: string, password: string): Promise<AuthResponse> {
    const response = await this.request<AuthResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    this.setTokens(response.token, response.refreshToken);
    if (typeof window !== 'undefined') {
      localStorage.setItem('auth_user', JSON.stringify(response.user));
    }
    return response;
  }

  async register(email: string, password: string, name?: string): Promise<AuthResponse> {
    const response = await this.request<AuthResponse>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ email, password, name }),
    });
    this.setTokens(response.token, response.refreshToken);
    if (typeof window !== 'undefined') {
      localStorage.setItem('auth_user', JSON.stringify(response.user));
    }
    return response;
  }

  async logout(): Promise<void> {
    try {
      await this.request('/auth/logout', { method: 'POST' });
    } finally {
      this.clearTokens();
    }
  }

  async requestPasswordReset(email: string): Promise<{ success: boolean; message: string }> {
    return this.request('/auth/request-password-reset', {
      method: 'POST',
      body: JSON.stringify({ email }),
    });
  }

  async resetPassword(token: string, password: string): Promise<{ success: boolean; message: string }> {
    return this.request('/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify({ token, password }),
    });
  }

  getStoredUser(): User | null {
    if (typeof window === 'undefined') return null;
    const stored = localStorage.getItem('auth_user');
    if (!stored) return null;
    try {
      return JSON.parse(stored) as User;
    } catch {
      return null;
    }
  }

  // ============================================================================
  // Emails
  // ============================================================================

  /**
 * Frontend API Client for MailForge
 * Complete TypeScript client with types, token refresh, and error handling
 */

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

// ============================================================================
// Types
// ============================================================================

export interface User {
  id: number;
  email: string;
  name?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Email {
  id: number;
  userId: number;
  messageId: string;
  threadId?: string;
  inReplyTo?: string;
  references?: string;
  from: { name?: string; email: string };
  to: string[];
  cc?: string[];
  bcc?: string[];
  subject: string;
  body: string;
  snippet?: string;
  timestamp: string;
  read: boolean;
  starred: boolean;
  important: boolean;
  folder: string;
  hasAttachments: boolean;
  attachments?: Attachment[];
  aiCategory?: string;
  aiConfidence?: number;
  labels?: EmailLabel[];
  createdAt: string;
  updatedAt: string;
}

export interface Thread {
  threadId: string;
  subject: string;
  participants: string[];
  emailCount: number;
  lastMessageDate: string;
  unreadCount: number;
  hasStarred: boolean;
  emails: Email[];
}

export interface Label {
  id: number;
  userId: number;
  name: string;
  color: string;
  isSmart: boolean;
  description?: string;
  createdAt: string;
  updatedAt: string;
}

export interface EmailLabel {
  emailId: number;
  labelId: number;
  label: Label;
}

export interface Filter {
  id: number;
  userId: number;
  name: string;
  enabled: boolean;
  conditions: FilterCondition[];
  matchAll: boolean;
  actions: FilterAction[];
  createdAt: string;
  updatedAt: string;
}

export interface FilterCondition {
  type: 'from' | 'to' | 'subject' | 'body';
  matchType: 'contains' | 'equals' | 'startsWith' | 'endsWith';
  value: string;
}

export interface FilterAction {
  type: 'archive' | 'delete' | 'markRead' | 'addLabel';
  value?: string;
}

export interface Settings {
  id: number;
  userId: number;
  displayDensity: string;
  conversationView: boolean;
  readingPane: boolean;
  emailsPerPage: number;
  autoAdvance: string;
  signature?: string;
  undoSendDelay: number;
  vacationResponder?: VacationResponder;
  createdAt: string;
  updatedAt: string;
}

export interface VacationResponder {
  enabled: boolean;
  startDate: string;
  endDate: string;
  message: string;
  subject?: string;
}

export interface MailAccount {
  id: number;
  userId: number;
  domain: string;
  displayName?: string;
  smtpHost: string;
  smtpPort: number;
  smtpUsername: string;
  smtpEncryption: string;
  smtpAuthMethod: string;
  imapHost: string;
  imapPort: number;
  imapUsername: string;
  imapEncryption: string;
  enabled: boolean;
  lastSync?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Attachment {
  id: number;
  filename: string;
  mimeType: string;
  size: number;
  path: string;
  url: string;
}

export interface AuthResponse {
  token: string;
  refreshToken?: string;
  user: User;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit?: number;
}

export interface ConnectionConfig {
  host: string;
  port: number;
  username: string;
  password: string;
  encryption: string;
  authMethod?: string;
}

export interface ApiError {
  error: string;
  details?: unknown;
}

export interface SendEmailData {
  to: string[];
  cc?: string[];
  bcc?: string[];
  subject: string;
  body: string;
  isDraft?: boolean;
  inReplyTo?: string;
  references?: string;
  attachments?: number[];
}

class ApiClient {
  private token: string | null = null;
  private refreshToken: string | null = null;
  private refreshPromise: Promise<void> | null = null;

  constructor() {
    // Load tokens from localStorage
    if (typeof window !== 'undefined') {
      this.token = localStorage.getItem('auth_token');
      this.refreshToken = localStorage.getItem('refresh_token');
    }
  }

  /**
   * Check if user is authenticated (has a token)
   */
  isAuthenticated(): boolean {
    return !!this.token;
  }

  /**
   * Set authentication tokens
   */
  setTokens(token: string, refreshToken?: string) {
    this.token = token;
    if (refreshToken) {
      this.refreshToken = refreshToken;
    }

    if (typeof window !== 'undefined') {
      localStorage.setItem('auth_token', token);
      if (refreshToken) {
        localStorage.setItem('refresh_token', refreshToken);
      }
    }
  }

  /**
   * Clear authentication tokens
   */
  clearTokens() {
    this.token = null;
    this.refreshToken = null;

    if (typeof window !== 'undefined') {
      localStorage.removeItem('auth_token');
      localStorage.removeItem('refresh_token');
      localStorage.removeItem('auth_user');
    }
  }

  /**
   * Refresh the access token
   */
  private async refreshAccessToken(): Promise<void> {
    // If already refreshing, wait for that to complete
    if (this.refreshPromise) {
      return this.refreshPromise;
    }

    this.refreshPromise = (async () => {
      try {
        if (!this.refreshToken) {
          throw new Error('No refresh token available');
        }

        const response = await fetch(`${API_BASE_URL}/auth/refresh`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${this.refreshToken}`,
          },
        });

        if (!response.ok) {
          throw new Error('Failed to refresh token');
        }

        const data: AuthResponse = await response.json();
        this.setTokens(data.token, data.refreshToken);
      } catch (error) {
        // Clear tokens on refresh failure
        this.clearTokens();
        throw error;
      } finally {
        this.refreshPromise = null;
      }
    })();

    return this.refreshPromise;
  }

  /**
   * Make an authenticated API request
   */
  async request<T>(
    endpoint: string,
    options: RequestInit = {},
    retryOn401 = true
  ): Promise<T> {
    const headers: HeadersInit = {
      'Content-Type': 'application/json',
      ...options.headers,
    };

    if (this.token) {
      (headers as Record<string, string>)['Authorization'] = `Bearer ${this.token}`;
    }

    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      headers,
    });

    // Handle 401 with token refresh
    if (response.status === 401 && retryOn401 && this.refreshToken) {
      try {
        await this.refreshAccessToken();
        // Retry the request with new token
        return this.request<T>(endpoint, options, false);
      } catch (error) {
        // Refresh failed, clear tokens and throw
        this.clearTokens();
        throw new Error('Authentication failed. Please log in again.');
      }
    }

    // Handle rate limiting
    if (response.status === 429) {
      throw new Error('Too many requests. Please try again later.');
    }

    // Handle other errors
    if (!response.ok) {
      const error: ApiError = await response.json().catch(() => ({
        error: `HTTP ${response.status}: ${response.statusText}`,
      }));
      throw new Error(error.error || 'Request failed');
    }

    // Handle 204 No Content
    if (response.status === 204) {
      return undefined as unknown as T;
    }

    return response.json();
  }

  /**
   * Upload files with multipart/form-data
   */
  private async uploadRequest<T>(
    endpoint: string,
    formData: FormData,
    retryOn401 = true
  ): Promise<T> {
    const headers: HeadersInit = {};

    if (this.token) {
      (headers as Record<string, string>)['Authorization'] = `Bearer ${this.token}`;
    }

    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      method: 'POST',
      headers,
      body: formData,
    });

    // Handle 401 with token refresh
    if (response.status === 401 && retryOn401 && this.refreshToken) {
      try {
        await this.refreshAccessToken();
        return this.uploadRequest<T>(endpoint, formData, false);
      } catch (error) {
        this.clearTokens();
        throw new Error('Authentication failed. Please log in again.');
      }
    }

    if (!response.ok) {
      const error: ApiError = await response.json().catch(() => ({
        error: `HTTP ${response.status}: ${response.statusText}`,
      }));
      throw new Error(error.error || 'Upload failed');
    }

    return response.json();
  }

  // ============================================================================
  // Authentication
  // ============================================================================

  async login(email: string, password: string): Promise<AuthResponse> {
    const response = await this.request<AuthResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    this.setTokens(response.token, response.refreshToken);
    if (typeof window !== 'undefined') {
      localStorage.setItem('auth_user', JSON.stringify(response.user));
    }
    return response;
  }

  async register(email: string, password: string, name?: string): Promise<AuthResponse> {
    const response = await this.request<AuthResponse>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ email, password, name }),
    });
    this.setTokens(response.token, response.refreshToken);
    if (typeof window !== 'undefined') {
      localStorage.setItem('auth_user', JSON.stringify(response.user));
    }
    return response;
  }

  async logout(): Promise<void> {
    try {
      await this.request('/auth/logout', { method: 'POST' });
    } finally {
      this.clearTokens();
    }
  }

  async requestPasswordReset(email: string): Promise<{ success: boolean; message: string }> {
    return this.request('/auth/request-password-reset', {
      method: 'POST',
      body: JSON.stringify({ email }),
    });
  }

  async resetPassword(token: string, password: string): Promise<{ success: boolean; message: string }> {
    return this.request('/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify({ token, password }),
    });
  }

  getStoredUser(): User | null {
    if (typeof window === 'undefined') return null;
    const stored = localStorage.getItem('auth_user');
    if (!stored) return null;
    try {
      return JSON.parse(stored) as User;
    } catch {
      return null;
    }
  }

  // ============================================================================
  // Emails
  // ============================================================================

  async getEmails(params?: {
    folder?: string;
    page?: number;
    limit?: number;
    unread?: boolean;
    starred?: boolean;
    labelId?: number;
  }): Promise<PaginatedResponse<Email>> {
    const query = new URLSearchParams();
    if (params?.folder) query.append('folder', params.folder);
    if (params?.page) query.append('page', params.page.toString());
    if (params?.limit) query.append('limit', params.limit.toString());
    if (params?.unread) query.append('unread', 'true');
    if (params?.starred) query.append('starred', 'true');
    if (params?.labelId) query.append('labelId', params.labelId.toString());

    const response = await this.request<any>(`/emails?${query}`);
    return {
      data: response.emails,
      total: response.total,
      page: response.page,
      limit: response.limit,
    };
  }

  async getEmail(id: number): Promise<Email> {
    return this.request<Email>(`/emails/${id}`);
  }

  async updateEmail(
    id: number,
    updates: {
      read?: boolean;
      starred?: boolean;
      important?: boolean;
      folder?: string;
    }
  ): Promise<Email> {
    return this.request<Email>(`/emails/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(updates),
    });
  }

  async deleteEmail(id: number): Promise<void> {
    await this.request(`/emails/${id}`, { method: 'DELETE' });
  }

  async bulkUpdateEmails(
    emailIds: number[],
    action: 'archive' | 'delete' | 'markRead' | 'markUnread' | 'addLabel',
    value?: string
  ): Promise<{ success: boolean; affected: number }> {
    return this.request('/emails/bulk', {
      method: 'POST',
      body: JSON.stringify({ emailIds, action, value }),
    });
  }

  async sendEmail(data: SendEmailData): Promise<Email> {
    return this.request<Email>('/emails', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  // ============================================================================
  // Threading
  // ============================================================================

  async getThreads(params?: {
    folder?: string;
    page?: number;
    limit?: number;
  }): Promise<PaginatedResponse<Thread>> {
    const query = new URLSearchParams();
    if (params?.folder) query.append('folder', params.folder);
    if (params?.page) query.append('page', params.page.toString());
    if (params?.limit) query.append('limit', params.limit.toString());

    const response = await this.request<any>(`/emails/threads?${query}`);
    return {
      data: response.threads,
      total: response.total,
      page: response.page,
    };
  }

  async getThread(threadId: string): Promise<Thread> {
    return this.request<Thread>(`/emails/threads/${threadId}`);
  }

  // ============================================================================
  // Attachments
  // ============================================================================

  async uploadAttachments(
    files: File[],
    emailId?: string
  ): Promise<{ success: boolean; attachments: Attachment[] }> {
    const formData = new FormData();
    files.forEach((file) => formData.append('files', file));
    if (emailId) {
      formData.append('emailId', emailId);
    }

    return this.uploadRequest('/attachments/upload', formData);
  }

  async getAttachment(id: number): Promise<Blob> {
    const headers: HeadersInit = {};
    if (this.token) {
      (headers as Record<string, string>)['Authorization'] = `Bearer ${this.token}`;
    }

    const response = await fetch(`${API_BASE_URL}/attachments/${id}/download`, {
      headers,
    });

    if (!response.ok) {
      throw new Error('Failed to download attachment');
    }

    return response.blob();
  }

  async deleteAttachment(id: number): Promise<void> {
    await this.request(`/attachments/${id}`, { method: 'DELETE' });
  }

  async getEmailAttachments(emailId: string): Promise<{ attachments: Attachment[] }> {
    return this.request(`/attachments/email/${emailId}`);
  }

  /**
   * Download attachment and trigger browser download
   */
  async downloadAttachment(id: number, filename: string): Promise<void> {
    const blob = await this.getAttachment(id);
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
  }

  // ============================================================================
  // Labels
  // ============================================================================

  async getLabels(): Promise<Label[]> {
    return this.request<Label[]>('/labels');
  }

  async createLabel(data: {
    name: string;
    color: string;
    isSmart?: boolean;
    description?: string;
  }): Promise<Label> {
    return this.request<Label>('/labels', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateLabel(id: number, data: Partial<Label>): Promise<Label> {
    return this.request<Label>(`/labels/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async deleteLabel(id: number): Promise<void> {
    await this.request(`/labels/${id}`, { method: 'DELETE' });
  }

  // ============================================================================
  // Filters
  // ============================================================================

  async getFilters(): Promise<Filter[]> {
    return this.request<Filter[]>('/filters');
  }

  async createFilter(data: {
    name: string;
    enabled?: boolean;
    matchAll?: boolean;
    conditions: FilterCondition[];
    actions: FilterAction[];
  }): Promise<Filter> {
    return this.request<Filter>('/filters', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateFilter(id: number, data: Partial<Filter>): Promise<Filter> {
    return this.request<Filter>(`/filters/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async deleteFilter(id: number): Promise<void> {
    await this.request(`/filters/${id}`, { method: 'DELETE' });
  }

  async toggleFilter(id: number, enabled: boolean): Promise<Filter> {
    return this.request<Filter>(`/filters/${id}/toggle`, {
      method: 'PATCH',
      body: JSON.stringify({ enabled }),
    });
  }

  // ============================================================================
  // Settings
  // ============================================================================

  async getSettings(): Promise<Settings> {
    return this.request<Settings>('/settings');
  }

  async updateSettings(data: Partial<Settings>): Promise<Settings> {
    return this.request<Settings>('/settings', {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async addMailAccount(data: {
    domain: string;
    displayName?: string;
    smtp: {
      host: string;
      port: number;
      username: string;
      password: string;
      encryption: string;
      authMethod?: string;
    };
    imap: {
      host: string;
      port: number;
      username: string;
      password: string;
      encryption: string;
    };
  }): Promise<MailAccount> {
    return this.request<MailAccount>('/settings/domain', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async testConnection(
    type: 'smtp' | 'imap' | 'both',
    config: ConnectionConfig
  ): Promise<{ success: boolean; message: string }> {
    return this.request('/settings/test-connection', {
      method: 'POST',
      body: JSON.stringify({ type, config }),
    });
  }
}

// ============================================================================
// Export singleton instance
// ============================================================================

export const apiClient = new ApiClient();

// Export for convenience
export default apiClient;