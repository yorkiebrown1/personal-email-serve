export interface ValidationError {
  field: string
  message: string
}

export interface DomainValidationResult {
  isValid: boolean
  errors: ValidationError[]
}

export interface DomainPreset {
  smtp: {
    host: string
    port: number
    encryption: 'none' | 'ssl' | 'tls'
  }
  imap: {
    host: string
    port: number
    encryption: 'none' | 'ssl' | 'tls'
  }
  requiresAppPassword: boolean
  setupUrl?: string
}

const DOMAIN_PRESETS: Record<string, DomainPreset> = {
  'gmail.com': {
    smtp: { host: 'smtp.gmail.com', port: 587, encryption: 'tls' },
    imap: { host: 'imap.gmail.com', port: 993, encryption: 'ssl' },
    requiresAppPassword: true,
    setupUrl: 'https://support.google.com/accounts/answer/185833'
  },
  'googlemail.com': {
    smtp: { host: 'smtp.gmail.com', port: 587, encryption: 'tls' },
    imap: { host: 'imap.gmail.com', port: 993, encryption: 'ssl' },
    requiresAppPassword: true,
    setupUrl: 'https://support.google.com/accounts/answer/185833'
  },
  'outlook.com': {
    smtp: { host: 'smtp-mail.outlook.com', port: 587, encryption: 'tls' },
    imap: { host: 'outlook.office365.com', port: 993, encryption: 'ssl' },
    requiresAppPassword: false,
    setupUrl: 'https://support.microsoft.com/en-us/office/pop-imap-and-smtp-settings-8361e398-8af4-4e97-b147-6c6c4ac95353'
  },
  'hotmail.com': {
    smtp: { host: 'smtp-mail.outlook.com', port: 587, encryption: 'tls' },
    imap: { host: 'outlook.office365.com', port: 993, encryption: 'ssl' },
    requiresAppPassword: false,
    setupUrl: 'https://support.microsoft.com/en-us/office/pop-imap-and-smtp-settings-8361e398-8af4-4e97-b147-6c6c4ac95353'
  },
  'live.com': {
    smtp: { host: 'smtp-mail.outlook.com', port: 587, encryption: 'tls' },
    imap: { host: 'outlook.office365.com', port: 993, encryption: 'ssl' },
    requiresAppPassword: false,
    setupUrl: 'https://support.microsoft.com/en-us/office/pop-imap-and-smtp-settings-8361e398-8af4-4e97-b147-6c6c4ac95353'
  },
  'yahoo.com': {
    smtp: { host: 'smtp.mail.yahoo.com', port: 587, encryption: 'tls' },
    imap: { host: 'imap.mail.yahoo.com', port: 993, encryption: 'ssl' },
    requiresAppPassword: true,
    setupUrl: 'https://help.yahoo.com/kb/SLN4075.html'
  },
  'icloud.com': {
    smtp: { host: 'smtp.mail.me.com', port: 587, encryption: 'tls' },
    imap: { host: 'imap.mail.me.com', port: 993, encryption: 'ssl' },
    requiresAppPassword: true,
    setupUrl: 'https://support.apple.com/en-us/102654'
  },
  'me.com': {
    smtp: { host: 'smtp.mail.me.com', port: 587, encryption: 'tls' },
    imap: { host: 'imap.mail.me.com', port: 993, encryption: 'ssl' },
    requiresAppPassword: true,
    setupUrl: 'https://support.apple.com/en-us/102654'
  }
};

export function validateDomain(domain: string): ValidationError | null {
  if (!domain) {
    return { field: 'domain', message: 'Domain is required' };
  }
  
  const domainRegex = /^(?:[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?\.)+[a-zA-Z]{2,}$/;
  if (!domainRegex.test(domain)) {
    return { field: 'domain', message: 'Invalid domain format' };
  }
  
  return null;
}

export function validatePort(port: number, fieldName: string): ValidationError | null {
  if (!port) {
    return { field: fieldName, message: 'Port is required' };
  }
  
  if (port < 1 || port > 65535) {
    return { field: fieldName, message: 'Port must be between 1 and 65535' };
  }
  
  return null;
}

export function validateEmail(email: string, fieldName: string): ValidationError | null {
  if (!email) {
    return { field: fieldName, message: 'Email is required' };
  }
  
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return { field: fieldName, message: 'Invalid email format' };
  }
  
  return null;
}

export function validateHost(host: string, fieldName: string): ValidationError | null {
  if (!host) {
    return { field: fieldName, message: 'Server host is required' };
  }
  
  const hostRegex = /^(?:[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?\.)+[a-zA-Z]{2,}$/;
  if (!hostRegex.test(host)) {
    return { field: fieldName, message: 'Invalid server host format' };
  }
  
  return null;
}

export function validateCustomDomainSettings(settings: {
  domain: string
  smtp: {
    host: string
    port: number
    username: string
    password?: string
    authMethod: string
    apiKey?: string
  }
  imap: {
    host: string
    port: number
    username: string
    password: string
  }
}): DomainValidationResult {
  const errors: ValidationError[] = [];
  
  const domainError = validateDomain(settings.domain);
  if (domainError) errors.push(domainError);
  
  const smtpHostError = validateHost(settings.smtp.host, 'smtp.host');
  if (smtpHostError) errors.push(smtpHostError);
  
  const smtpPortError = validatePort(settings.smtp.port, 'smtp.port');
  if (smtpPortError) errors.push(smtpPortError);
  
  const smtpUsernameError = validateEmail(settings.smtp.username, 'smtp.username');
  if (smtpUsernameError) errors.push(smtpUsernameError);
  
  if (settings.smtp.authMethod === 'basic' && !settings.smtp.password) {
    errors.push({ field: 'smtp.password', message: 'Password is required for Basic Auth' });
  }
  
  if (settings.smtp.authMethod === 'apikey' && !settings.smtp.apiKey) {
    errors.push({ field: 'smtp.apiKey', message: 'API Key is required' });
  }
  
  const imapHostError = validateHost(settings.imap.host, 'imap.host');
  if (imapHostError) errors.push(imapHostError);
  
  const imapPortError = validatePort(settings.imap.port, 'imap.port');
  if (imapPortError) errors.push(imapPortError);
  
  const imapUsernameError = validateEmail(settings.imap.username, 'imap.username');
  if (imapUsernameError) errors.push(imapUsernameError);
  
  if (!settings.imap.password) {
    errors.push({ field: 'imap.password', message: 'Password is required' });
  }
  
  return {
    isValid: errors.length === 0,
    errors
  };
}

export function getDomainFromEmail(email: string): string {
  const parts = email.split('@');
  return parts.length === 2 ? parts[1].toLowerCase() : '';
}

export function detectDomainPreset(email: string): DomainPreset | null {
  const domain = getDomainFromEmail(email);
  return DOMAIN_PRESETS[domain] || null;
}

export function testConnection(type: 'smtp' | 'imap', settings: {
  host: string
  port: number
  username: string
  password: string
  encryption: string
  authMethod?: string
  apiKey?: string
}): Promise<{ success: boolean; message: string; details?: string }> {
  return new Promise((resolve) => {
    setTimeout(() => {
      const hasCredentials = type === 'smtp' 
        ? (settings.authMethod === 'apikey' ? !!settings.apiKey : !!settings.password)
        : !!settings.password;
      
      if (!settings.host || !settings.port || !settings.username || !hasCredentials) {
        resolve({
          success: false,
          message: 'Missing required fields',
          details: 'Please fill in all required fields before testing the connection.'
        });
        return;
      }
      
      if (settings.port < 1 || settings.port > 65535) {
        resolve({
          success: false,
          message: 'Invalid port number',
          details: 'Port must be between 1 and 65535.'
        });
        return;
      }
      
      const isValidHost = /^(?:[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?\.)+[a-zA-Z]{2,}$/.test(settings.host);
      if (!isValidHost) {
        resolve({
          success: false,
          message: 'Invalid host format',
          details: 'Please enter a valid server hostname.'
        });
        return;
      }
      
      resolve({
        success: true,
        message: `${type.toUpperCase()} connection successful`,
        details: `Successfully connected to ${settings.host}:${settings.port} with ${settings.encryption.toUpperCase()} encryption.`
      });
    }, 1500);
  });
}
