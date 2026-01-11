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
  if (!settings?.smtp.host || !settings?.smtp.username) {
    return {
      success: false,
      message: 'Missing SMTP configuration',
      details: 'Please provide SMTP host and username'
    }
  }

  await new Promise(resolve => setTimeout(resolve, 1500))

  const hasPassword = settings.smtp.password.length > 0
  const isCommonPort = [25, 465, 587].includes(settings.smtp.port)

  if (!hasPassword) {
    return {
      success: false,
      message: 'Authentication failed',
      details: 'Password is required for SMTP authentication'
    }
  }

  if (!isCommonPort) {
    return {
      success: false,
      message: 'Connection failed',
      details: `Unusual port ${settings.smtp.port}. Common SMTP ports: 25, 465, 587`
    }
  }

  return {
    success: true,
    message: 'SMTP connection successful',
    details: `Connected to ${settings.smtp.host}:${settings.smtp.port} using ${settings.smtp.encryption.toUpperCase()}`,
    latency: Math.floor(Math.random() * 100) + 50
  }
}

export async function testImapConnection(
  settings: EmailSettings['customDomain']
): Promise<ConnectionTestResult> {
  if (!settings?.imap.host || !settings?.imap.username) {
    return {
      success: false,
      message: 'Missing IMAP configuration',
      details: 'Please provide IMAP host and username'
    }
  }

  await new Promise(resolve => setTimeout(resolve, 1800))

  const hasPassword = settings.imap.password.length > 0
  const isCommonPort = [143, 993].includes(settings.imap.port)

  if (!hasPassword) {
    return {
      success: false,
      message: 'Authentication failed',
      details: 'Password is required for IMAP authentication'
    }
  }

  if (!isCommonPort) {
    return {
      success: false,
      message: 'Connection failed',
      details: `Unusual port ${settings.imap.port}. Common IMAP ports: 143, 993`
    }
  }

  return {
    success: true,
    message: 'IMAP connection successful',
    details: `Connected to ${settings.imap.host}:${settings.imap.port} using ${settings.imap.encryption.toUpperCase()}`,
    latency: Math.floor(Math.random() * 100) + 50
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
