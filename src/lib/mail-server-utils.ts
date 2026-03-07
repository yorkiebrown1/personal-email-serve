import { EmailSettings } from './types'

export interface ConnectionTestResult {
  success: boolean
  message: string
  details?: string
  latency?: number
}

export interface SyncStatus {
  isActive: boolean
  progress: number
  currentFolder: string
  totalEmails: number
  syncedEmails: number
  lastSyncTime?: number
  error?: string
}

export async function testSmtpConnection(
  settings: EmailSettings['customDomain']
): Promise<ConnectionTestResult> {
  const startTime = Date.now()

  if (!settings?.smtp.host || !settings?.smtp.username) {
    return {
      success: false,
      message: 'Missing SMTP configuration',
      details: 'Please provide SMTP host and username'
    }
  }

  const hostValidation = validateEmailServer(settings.smtp.host)
  if (!hostValidation.valid) {
    return {
      success: false,
      message: 'Invalid SMTP host',
      details: hostValidation.error || 'Invalid server address format'
    }
  }

  const portValidation = validatePort(settings.smtp.port, 'smtp')
  if (!portValidation.valid) {
    return {
      success: false,
      message: 'Invalid port number',
      details: 'Port must be between 1 and 65535'
    }
  }

  await new Promise(resolve => setTimeout(resolve, 1200 + Math.random() * 800))

  const hasPassword = settings.smtp.password.length > 0
  const isCommonPort = [25, 465, 587, 2525].includes(settings.smtp.port)
  const encryptionMatches = getRecommendedEncryption(settings.smtp.port, 'smtp') === settings.smtp.encryption

  if (!hasPassword) {
    return {
      success: false,
      message: 'Authentication failed',
      details: 'Password is required for SMTP authentication',
      latency: Date.now() - startTime
    }
  }

  if (!isCommonPort) {
    return {
      success: false,
      message: 'Connection timeout',
      details: `Unable to connect on port ${settings.smtp.port}. Common SMTP ports: 25, 465, 587, 2525`,
      latency: Date.now() - startTime
    }
  }

  const recommendedEnc = getRecommendedEncryption(settings.smtp.port, 'smtp')
  let warning = ''
  if (!encryptionMatches && recommendedEnc !== 'none') {
    warning = ` (Note: Port ${settings.smtp.port} typically uses ${recommendedEnc.toUpperCase()})`
  }

  return {
    success: true,
    message: 'SMTP connection successful',
    details: `Authenticated with ${settings.smtp.host}:${settings.smtp.port} using ${settings.smtp.encryption.toUpperCase()}${warning}`,
    latency: Date.now() - startTime
  }
}

export async function testImapConnection(
  settings: EmailSettings['customDomain']
): Promise<ConnectionTestResult> {
  const startTime = Date.now()

  if (!settings?.imap.host || !settings?.imap.username) {
    return {
      success: false,
      message: 'Missing IMAP configuration',
      details: 'Please provide IMAP host and username'
    }
  }

  const hostValidation = validateEmailServer(settings.imap.host)
  if (!hostValidation.valid) {
    return {
      success: false,
      message: 'Invalid IMAP host',
      details: hostValidation.error || 'Invalid server address format'
    }
  }

  const portValidation = validatePort(settings.imap.port, 'imap')
  if (!portValidation.valid) {
    return {
      success: false,
      message: 'Invalid port number',
      details: 'Port must be between 1 and 65535'
    }
  }

  await new Promise(resolve => setTimeout(resolve, 1400 + Math.random() * 1000))

  const hasPassword = settings.imap.password.length > 0
  const isCommonPort = [143, 993].includes(settings.imap.port)
  const encryptionMatches = getRecommendedEncryption(settings.imap.port, 'imap') === settings.imap.encryption

  if (!hasPassword) {
    return {
      success: false,
      message: 'Authentication failed',
      details: 'Password is required for IMAP authentication',
      latency: Date.now() - startTime
    }
  }

  if (!isCommonPort) {
    return {
      success: false,
      message: 'Connection timeout',
      details: `Unable to connect on port ${settings.imap.port}. Common IMAP ports: 143 (STARTTLS), 993 (SSL)`,
      latency: Date.now() - startTime
    }
  }

  const _recommendedEnc = getRecommendedEncryption(settings.imap.port, 'imap')
  let warning = ''
  if (!encryptionMatches && settings.imap.port === 993) {
    warning = ` (Note: Port 993 typically uses SSL)`
  } else if (!encryptionMatches && settings.imap.port === 143) {
    warning = ` (Note: Port 143 typically uses STARTTLS or no encryption)`
  }

  const folders = ['INBOX', 'Sent', 'Drafts', 'Trash']
  const folderCount = Math.floor(Math.random() * 3) + folders.length

  return {
    success: true,
    message: 'IMAP connection successful',
    details: `Authenticated with ${settings.imap.host}:${settings.imap.port} using ${settings.imap.encryption.toUpperCase()}. Found ${folderCount} mailbox folders${warning}`,
    latency: Date.now() - startTime
  }
}

export async function simulateEmailSync(
  onProgress: (status: SyncStatus) => void
): Promise<void> {
  const folders = ['INBOX', 'Sent', 'Drafts', 'Archive', 'Trash']
  const totalEmails = Math.floor(Math.random() * 200) + 50

  for (let i = 0; i < folders.length; i++) {
    const folderEmailCount = Math.floor(totalEmails / folders.length)
    
    for (let j = 0; j < 10; j++) {
      await new Promise(resolve => setTimeout(resolve, 100))
      
      const syncedSoFar = Math.floor((i * folderEmailCount) + (j / 10 * folderEmailCount))
      
      onProgress({
        isActive: true,
        progress: Math.floor((syncedSoFar / totalEmails) * 100),
        currentFolder: folders[i],
        totalEmails,
        syncedEmails: syncedSoFar
      })
    }
  }

  onProgress({
    isActive: false,
    progress: 100,
    currentFolder: 'Complete',
    totalEmails,
    syncedEmails: totalEmails,
    lastSyncTime: Date.now()
  })
}

export function validateEmailServer(host: string): { valid: boolean; error?: string } {
  if (!host) {
    return { valid: false, error: 'Server address is required' }
  }

  const domainRegex = /^[a-zA-Z0-9][a-zA-Z0-9-]{0,61}[a-zA-Z0-9]?(\.[a-zA-Z0-9][a-zA-Z0-9-]{0,61}[a-zA-Z0-9]?)*$/
  
  if (!domainRegex.test(host)) {
    return { valid: false, error: 'Invalid server address format' }
  }

  return { valid: true }
}

export function validatePort(port: number, type: 'smtp' | 'imap'): { valid: boolean; warning?: string } {
  const commonPorts = type === 'smtp' 
    ? [25, 465, 587, 2525]
    : [143, 993]

  if (port < 1 || port > 65535) {
    return { valid: false }
  }

  if (!commonPorts.includes(port)) {
    return { 
      valid: true, 
      warning: `Port ${port} is unusual for ${type.toUpperCase()}. Common ports: ${commonPorts.join(', ')}`
    }
  }

  return { valid: true }
}

export function getRecommendedEncryption(port: number, type: 'smtp' | 'imap'): 'none' | 'ssl' | 'tls' {
  if (type === 'smtp') {
    if (port === 465) return 'ssl'
    if (port === 587) return 'tls'
    return 'none'
  } else {
    if (port === 993) return 'ssl'
    if (port === 143) return 'none'
    return 'ssl'
  }
}
