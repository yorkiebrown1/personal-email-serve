import { useState, useEffect, useRef } from 'react'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Alert, AlertDescription } from '@/components/ui/alert'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import { EmailSettings, Email, Label as EmailLabel } from '@/lib/types'
import { Globe, Lock, HardDrives, Info, CheckCircle, XCircle, Warning, CircleNotch, User } from '@phosphor-icons/react'
import { ImportExportManager } from '@/components/ImportExportManager'
import { SecuritySettings } from '@/components/SecuritySettings'
import { 
  validateCustomDomainSettings, 
  detectDomainPreset,
  testConnection,
  type ValidationError 
} from '@/lib/domain-validation'
import { toast } from 'sonner'
import { useAuth } from '@/contexts/AuthContext'

interface SettingsDialogProps {
  open: boolean
  onClose: () => void
  settings: EmailSettings
  onSettingsChange: (settings: EmailSettings) => void
  emails?: Email[]
  labels?: EmailLabel[]
  onImportEmails?: (emails: Email[]) => void
}

export function SettingsDialog({
  open,
  onClose,
  settings,
  onSettingsChange,
  emails = [],
  labels = [],
  onImportEmails
}: SettingsDialogProps) {
  const { user } = useAuth()
  const [validationErrors, setValidationErrors] = useState<ValidationError[]>([])
  const [isTesting, setIsTesting] = useState<'smtp' | 'imap' | 'both' | null>(null)
  const [testResults, setTestResults] = useState<{
    smtp?: { success: boolean; message: string }
    imap?: { success: boolean; message: string }
  }>({})
  const [accountEmail, setAccountEmail] = useState('')
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')

  useEffect(() => {
    if (user?.email) {
      setAccountEmail(user.email)
    }
  }, [user])

  const handleUpdateAccount = async () => {
    if (newPassword && newPassword !== confirmPassword) {
      toast.error('Password Mismatch', {
        description: 'New password and confirmation do not match.'
      })
      return
    }

    if (newPassword && !currentPassword) {
      toast.error('Current Password Required', {
        description: 'Please enter your current password to change it.'
      })
      return
    }

    if (!accountEmail || !accountEmail.includes('@')) {
      toast.error('Invalid Email', {
        description: 'Please enter a valid email address.'
      })
      return
    }

    try {
      const currentUserId = localStorage.getItem('current_user_id')
      if (!currentUserId) {
        toast.error('Not Logged In', {
          description: 'Please log in to update account settings.'
        })
        return
      }

      const userKey = `user_${currentUserId}`
      const storedUser = localStorage.getItem(userKey)
      if (!storedUser) {
        toast.error('User Not Found', {
          description: 'Could not find user data.'
        })
        return
      }

      const userData = JSON.parse(storedUser)

      if (newPassword && userData.password !== currentPassword) {
        toast.error('Incorrect Password', {
          description: 'Current password is incorrect.'
        })
        return
      }

      const updatedUser = {
        ...userData,
        email: accountEmail,
        ...(newPassword && { password: newPassword })
      }

      localStorage.setItem(userKey, JSON.stringify(updatedUser))
      
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')

      toast.success('Account Updated', {
        description: 'Your account settings have been updated successfully.'
      })
    } catch (_error) {
      toast.error('Update Failed', {
        description: 'Failed to update account settings.'
      })
    }
  }

  const updateSettings = (updates: Partial<EmailSettings>) => {
    onSettingsChange({ ...settings, ...updates })
    setValidationErrors([])
  }

  // Track previous username to only auto-fill SMTP/IMAP settings when it changes
  const prevSmtpUsernameRef = useRef<string | undefined>(undefined)

  // Auto-detect and fill SMTP/IMAP host settings when the email username changes
  useEffect(() => {
    const username = settings.customDomain?.smtp.username
    if (
      settings.customDomain?.enabled &&
      username &&
      username !== prevSmtpUsernameRef.current
    ) {
      prevSmtpUsernameRef.current = username
      const preset = detectDomainPreset(username)
      if (preset && (!settings.customDomain.smtp.host || !settings.customDomain.imap.host)) {
        onSettingsChange({
          ...settings,
          customDomain: {
            ...settings.customDomain,
            smtp: {
              ...settings.customDomain.smtp,
              host: settings.customDomain.smtp.host || preset.smtp.host,
              port: settings.customDomain.smtp.port || preset.smtp.port,
              encryption: settings.customDomain.smtp.encryption || preset.smtp.encryption
            },
            imap: {
              ...settings.customDomain.imap,
              host: settings.customDomain.imap.host || preset.imap.host,
              port: settings.customDomain.imap.port || preset.imap.port,
              encryption: settings.customDomain.imap.encryption || preset.imap.encryption
            }
          }
        })
      }
    }
  }, [settings, onSettingsChange])

  const handleTestConnection = async (type: 'smtp' | 'imap' | 'both') => {
    if (!settings.customDomain) return

    setIsTesting(type)
    setTestResults({})

    const tests: Array<{ type: 'smtp' | 'imap'; config: { host: string; port: number; username: string; password: string; encryption: string; authMethod?: string; apiKey?: string } }> = []
    
    if (type === 'smtp' || type === 'both') {
      tests.push({
        type: 'smtp',
        config: settings.customDomain.smtp
      })
    }

    if (type === 'imap' || type === 'both') {
      tests.push({
        type: 'imap',
        config: settings.customDomain.imap
      })
    }

    const results: Record<string, { success: boolean; message: string; details?: string }> = {}

    for (const test of tests) {
      const result = await testConnection(test.type, test.config)
      results[test.type] = result
      
      if (result.success) {
        toast.success(result.message, {
          description: result.details
        })
      } else {
        toast.error(result.message, {
          description: result.details
        })
      }
    }

    setTestResults(results)
    setIsTesting(null)
  }

  const handleDone = () => {
    if (settings.customDomain?.enabled) {
      const validation = validateCustomDomainSettings({
        domain: settings.customDomain.domain,
        smtp: settings.customDomain.smtp,
        imap: settings.customDomain.imap
      })

      if (!validation.isValid) {
        setValidationErrors(validation.errors)
        toast.error('Validation Error', {
          description: 'Please fix the errors before saving.'
        })
        return
      }
    }

    toast.success('Settings Saved', {
      description: 'Your settings have been saved successfully.'
    })
    onClose()
  }

  const getErrorForField = (field: string): string | undefined => {
    return validationErrors.find(e => e.field === field)?.message
  }

  const detectedPreset = settings.customDomain?.smtp.username 
    ? detectDomainPreset(settings.customDomain.smtp.username) 
    : null

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            Settings
            {settings.customDomain?.enabled && settings.customDomain?.domain && (
              <Badge variant="secondary" className="flex items-center gap-1">
                <Globe size={12} />
                {settings.customDomain.domain}
              </Badge>
            )}
          </DialogTitle>
        </DialogHeader>

        <Tabs defaultValue="general" className="h-full">
          <TabsList className="grid w-full grid-cols-8">
            <TabsTrigger value="general">General</TabsTrigger>
            <TabsTrigger value="account">Account</TabsTrigger>
            <TabsTrigger value="security">Security</TabsTrigger>
            <TabsTrigger value="domain">Domain</TabsTrigger>
            <TabsTrigger value="signature">Signature</TabsTrigger>
            <TabsTrigger value="vacation">Vacation</TabsTrigger>
            <TabsTrigger value="display">Display</TabsTrigger>
            <TabsTrigger value="backup">Backup</TabsTrigger>
          </TabsList>

          <ScrollArea className="h-[500px] pr-4">
            <TabsContent value="general" className="space-y-6 pt-4">
              <div className="space-y-4">
                <h3 className="text-lg font-semibold">Reading</h3>
                
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label>Conversation view</Label>
                    <div className="text-sm text-muted-foreground">
                      Group emails in conversations
                    </div>
                  </div>
                  <Switch
                    checked={settings.conversationView || false}
                    onCheckedChange={(checked) =>
                      updateSettings({ conversationView: checked })
                    }
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label>Reading pane</Label>
                    <div className="text-sm text-muted-foreground">
                      Show email preview beside list
                    </div>
                  </div>
                  <Switch
                    checked={settings.readingPane || false}
                    onCheckedChange={(checked) =>
                      updateSettings({ readingPane: checked })
                    }
                  />
                </div>
              </div>

              <Separator />

              <div className="space-y-4">
                <h3 className="text-lg font-semibold">Behavior</h3>
                
                <div className="space-y-2">
                  <Label>Undo send</Label>
                  <Select
                    value={(settings.undoSendDelay || 10).toString()}
                    onValueChange={(value) =>
                      updateSettings({ undoSendDelay: parseInt(value) as 5 | 10 | 20 | 30 })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="5">5 seconds</SelectItem>
                      <SelectItem value="10">10 seconds</SelectItem>
                      <SelectItem value="20">20 seconds</SelectItem>
                      <SelectItem value="30">30 seconds</SelectItem>
                    </SelectContent>
                  </Select>
                  <div className="text-sm text-muted-foreground">
                    Set how long you have to cancel an email after sending
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>After archiving or deleting</Label>
                  <Select
                    value={settings.autoAdvance || 'archive'}
                    onValueChange={(value: 'archive' | 'delete' | 'none') =>
                      updateSettings({ autoAdvance: value })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="archive">Go to next email</SelectItem>
                      <SelectItem value="delete">Go to previous email</SelectItem>
                      <SelectItem value="none">Return to list</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Emails per page</Label>
                  <Select
                    value={(settings.emailsPerPage || 50).toString()}
                    onValueChange={(value) =>
                      updateSettings({ emailsPerPage: parseInt(value) })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="25">25</SelectItem>
                      <SelectItem value="50">50</SelectItem>
                      <SelectItem value="100">100</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </TabsContent>

            <TabsContent value="account" className="space-y-6 pt-4">
              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  <User className="text-accent" size={18} />
                  <h3 className="text-lg font-semibold">Account Information</h3>
                </div>

                <Alert>
                  <Info className="h-4 w-4" />
                  <AlertDescription>
                    Manage your account credentials. Your password is stored locally in your browser.
                  </AlertDescription>
                </Alert>

                <div className="space-y-2">
                  <Label htmlFor="account-email">Email Address</Label>
                  <Input
                    id="account-email"
                    type="email"
                    placeholder="you@example.com"
                    value={accountEmail}
                    onChange={(e) => setAccountEmail(e.target.value)}
                  />
                  <div className="text-sm text-muted-foreground">
                    Your account email address
                  </div>
                </div>

                <Separator />

                <div className="space-y-4">
                  <h3 className="text-lg font-semibold">Change Password</h3>
                  
                  <div className="space-y-2">
                    <Label htmlFor="current-password">Current Password</Label>
                    <Input
                      id="current-password"
                      type="password"
                      placeholder="••••••••"
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="new-password">New Password</Label>
                    <Input
                      id="new-password"
                      type="password"
                      placeholder="••••••••"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                    />
                    <div className="text-sm text-muted-foreground">
                      Leave blank to keep current password
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="confirm-password">Confirm New Password</Label>
                    <Input
                      id="confirm-password"
                      type="password"
                      placeholder="••••••••"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                    />
                  </div>

                  <Button onClick={handleUpdateAccount} className="w-full">
                    Update Account
                  </Button>
                </div>
              </div>
            </TabsContent>

            <TabsContent value="security" className="space-y-6 pt-4">
              <SecuritySettings />
            </TabsContent>

            <TabsContent value="domain" className="space-y-6 pt-4">
              <Alert>
                <Lock className="h-4 w-4" />
                <AlertDescription className="space-y-2">
                  <div>
                    <strong>Security Note:</strong> Passwords are currently stored in browser localStorage. For production use with your DigitalOcean server:
                  </div>
                  <ul className="list-disc list-inside text-sm space-y-1 ml-2">
                    <li>Implement POST to <code className="px-1 py-0.5 bg-muted rounded text-xs">/api/settings</code> as JSON payload</li>
                    <li>Store credentials in a database with server-side encryption (never plaintext)</li>
                    <li>Use environment variables or a credential manager (e.g., HashiCorp Vault)</li>
                    <li>Consider OAuth2 for Gmail/Outlook instead of password authentication</li>
                  </ul>
                </AlertDescription>
              </Alert>
              
              {detectedPreset?.requiresAppPassword && settings.customDomain?.smtp.username && (
                <Alert className="border-accent">
                  <Info className="h-4 w-4 text-accent" />
                  <AlertDescription>
                    <strong>Gmail/Yahoo detected!</strong> You'll need to use an App Password instead of your regular password. 
                    {detectedPreset.setupUrl && (
                      <a href={detectedPreset.setupUrl} target="_blank" rel="noopener noreferrer" className="text-accent hover:underline ml-1">
                        Learn how to create one →
                      </a>
                    )}
                  </AlertDescription>
                </Alert>
              )}

              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Globe className="text-primary" size={20} />
                    <div className="space-y-0.5">
                      <Label>Use custom domain</Label>
                      <div className="text-sm text-muted-foreground">
                        Configure your own email domain and server settings
                      </div>
                    </div>
                  </div>
                  <Switch
                    checked={settings.customDomain?.enabled || false}
                    onCheckedChange={(checked) =>
                      updateSettings({
                        customDomain: {
                          ...(settings.customDomain || {
                            enabled: false,
                            domain: '',
                            displayName: '',
                            smtp: { host: '', port: 587, username: '', password: '', encryption: 'tls', authMethod: 'basic' },
                            imap: { host: '', port: 993, username: '', password: '', encryption: 'ssl' }
                          }),
                          enabled: checked
                        }
                      })
                    }
                  />
                </div>

                {settings.customDomain?.enabled && (
                  <>
                    <Separator />
                    
                    <div className="space-y-4">
                      <div className="flex items-center gap-2">
                        <Globe className="text-accent" size={18} />
                        <h3 className="text-lg font-semibold">Domain Information</h3>
                      </div>
                      
                      <div className="space-y-2">
                        <Label htmlFor="domain-name">Domain</Label>
                        <Input
                          id="domain-name"
                          placeholder="mail.yourdomain.com"
                          value={settings.customDomain?.domain || ''}
                          onChange={(e) =>
                            updateSettings({
                              customDomain: {
                                ...(settings.customDomain!),
                                domain: e.target.value
                              }
                            })
                          }
                          className={getErrorForField('domain') ? 'border-destructive' : ''}
                        />
                        {getErrorForField('domain') && (
                          <div className="text-sm text-destructive flex items-center gap-1">
                            <Warning size={14} />
                            {getErrorForField('domain')}
                          </div>
                        )}
                        <div className="text-sm text-muted-foreground">
                          Your custom email domain
                        </div>
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="display-name">Display Name</Label>
                        <Input
                          id="display-name"
                          placeholder="Your Name"
                          value={settings.customDomain?.displayName || ''}
                          onChange={(e) =>
                            updateSettings({
                              customDomain: {
                                ...(settings.customDomain!),
                                displayName: e.target.value
                              }
                            })
                          }
                        />
                        <div className="text-sm text-muted-foreground">
                          Name shown when sending emails
                        </div>
                      </div>
                    </div>

                    <Separator />

                    <div className="space-y-4">
                      <div className="flex items-center gap-2">
                        <HardDrives className="text-accent" size={18} />
                        <h3 className="text-lg font-semibold">SMTP Settings (Outgoing Mail)</h3>
                      </div>
                      
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label htmlFor="smtp-host">SMTP Server</Label>
                          <Input
                            id="smtp-host"
                            placeholder="smtp.yourdomain.com"
                            value={settings.customDomain?.smtp.host || ''}
                            onChange={(e) =>
                              updateSettings({
                                customDomain: {
                                  ...(settings.customDomain!),
                                  smtp: {
                                    ...(settings.customDomain!.smtp),
                                    host: e.target.value
                                  }
                                }
                              })
                            }
                            className={getErrorForField('smtp.host') ? 'border-destructive' : ''}
                          />
                          {getErrorForField('smtp.host') && (
                            <div className="text-sm text-destructive flex items-center gap-1">
                              <Warning size={14} />
                              {getErrorForField('smtp.host')}
                            </div>
                          )}
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor="smtp-port">Port</Label>
                          <Input
                            id="smtp-port"
                            type="number"
                            min="1"
                            max="65535"
                            placeholder="587"
                            value={settings.customDomain?.smtp.port || ''}
                            onChange={(e) =>
                              updateSettings({
                                customDomain: {
                                  ...(settings.customDomain!),
                                  smtp: {
                                    ...(settings.customDomain!.smtp),
                                    port: parseInt(e.target.value) || 587
                                  }
                                }
                              })
                            }
                            className={getErrorForField('smtp.port') ? 'border-destructive' : ''}
                          />
                          {getErrorForField('smtp.port') && (
                            <div className="text-sm text-destructive flex items-center gap-1">
                              <Warning size={14} />
                              {getErrorForField('smtp.port')}
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="smtp-auth-method">Authentication Method</Label>
                        <Select
                          value={settings.customDomain?.smtp.authMethod || 'basic'}
                          onValueChange={(value: 'basic' | 'oauth2' | 'apikey') =>
                            updateSettings({
                              customDomain: {
                                ...(settings.customDomain!),
                                smtp: {
                                  ...(settings.customDomain!.smtp),
                                  authMethod: value
                                }
                              }
                            })
                          }
                        >
                          <SelectTrigger id="smtp-auth-method">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="basic">Basic Auth (Username/Password)</SelectItem>
                            <SelectItem value="oauth2">OAuth2 (Gmail/Outlook)</SelectItem>
                            <SelectItem value="apikey">API Key</SelectItem>
                          </SelectContent>
                        </Select>
                        <div className="text-sm text-muted-foreground">
                          {settings.customDomain?.smtp.authMethod === 'oauth2' && 'Use OAuth2 for Gmail and Microsoft accounts'}
                          {settings.customDomain?.smtp.authMethod === 'apikey' && 'Use API key for services like SendGrid or Mailgun'}
                          {settings.customDomain?.smtp.authMethod === 'basic' && 'Standard username and password authentication'}
                        </div>
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="smtp-username">Username</Label>
                        <Input
                          id="smtp-username"
                          placeholder="you@yourdomain.com"
                          value={settings.customDomain?.smtp.username || ''}
                          onChange={(e) =>
                            updateSettings({
                              customDomain: {
                                ...(settings.customDomain!),
                                smtp: {
                                  ...(settings.customDomain!.smtp),
                                  username: e.target.value
                                }
                              }
                            })
                          }
                          className={getErrorForField('smtp.username') ? 'border-destructive' : ''}
                        />
                        {getErrorForField('smtp.username') && (
                          <div className="text-sm text-destructive flex items-center gap-1">
                            <Warning size={14} />
                            {getErrorForField('smtp.username')}
                          </div>
                        )}
                      </div>

                      {settings.customDomain?.smtp.authMethod === 'basic' && (
                        <div className="space-y-2">
                          <Label htmlFor="smtp-password">Password</Label>
                          <Input
                            id="smtp-password"
                            type="password"
                            placeholder="••••••••"
                            value={settings.customDomain?.smtp.password || ''}
                            onChange={(e) =>
                              updateSettings({
                                customDomain: {
                                  ...(settings.customDomain!),
                                  smtp: {
                                    ...(settings.customDomain!.smtp),
                                    password: e.target.value
                                  }
                                }
                              })
                            }
                            className={getErrorForField('smtp.password') ? 'border-destructive' : ''}
                          />
                          {getErrorForField('smtp.password') && (
                            <div className="text-sm text-destructive flex items-center gap-1">
                              <Warning size={14} />
                              {getErrorForField('smtp.password')}
                            </div>
                          )}
                        </div>
                      )}

                      {settings.customDomain?.smtp.authMethod === 'apikey' && (
                        <div className="space-y-2">
                          <Label htmlFor="smtp-apikey">API Key</Label>
                          <Input
                            id="smtp-apikey"
                            type="password"
                            placeholder="sk-..."
                            value={settings.customDomain?.smtp.apiKey || ''}
                            onChange={(e) =>
                              updateSettings({
                                customDomain: {
                                  ...(settings.customDomain!),
                                  smtp: {
                                    ...(settings.customDomain!.smtp),
                                    apiKey: e.target.value
                                  }
                                }
                              })
                            }
                            className={getErrorForField('smtp.apiKey') ? 'border-destructive' : ''}
                          />
                          {getErrorForField('smtp.apiKey') && (
                            <div className="text-sm text-destructive flex items-center gap-1">
                              <Warning size={14} />
                              {getErrorForField('smtp.apiKey')}
                            </div>
                          )}
                        </div>
                      )}

                      {settings.customDomain?.smtp.authMethod === 'oauth2' && (
                        <Alert>
                          <Info className="h-4 w-4" />
                          <AlertDescription>
                            OAuth2 authentication requires backend infrastructure to handle the authorization flow. Configure this on your server and provide the access token.
                          </AlertDescription>
                        </Alert>
                      )}

                      <div className="space-y-2">
                        <Label htmlFor="smtp-encryption">Encryption</Label>
                        <Select
                          value={settings.customDomain?.smtp.encryption || 'tls'}
                          onValueChange={(value: 'none' | 'ssl' | 'tls') =>
                            updateSettings({
                              customDomain: {
                                ...(settings.customDomain!),
                                smtp: {
                                  ...(settings.customDomain!.smtp),
                                  encryption: value
                                }
                              }
                            })
                          }
                        >
                          <SelectTrigger id="smtp-encryption">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="none">None</SelectItem>
                            <SelectItem value="ssl">SSL</SelectItem>
                            <SelectItem value="tls">TLS (Recommended)</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    <Separator />

                    <div className="space-y-4">
                      <div className="flex items-center gap-2">
                        <HardDrives className="text-accent" size={18} />
                        <h3 className="text-lg font-semibold">IMAP Settings (Incoming Mail)</h3>
                      </div>
                      
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label htmlFor="imap-host">IMAP Server</Label>
                          <Input
                            id="imap-host"
                            placeholder="imap.yourdomain.com"
                            value={settings.customDomain?.imap.host || ''}
                            onChange={(e) =>
                              updateSettings({
                                customDomain: {
                                  ...(settings.customDomain!),
                                  imap: {
                                    ...(settings.customDomain!.imap),
                                    host: e.target.value
                                  }
                                }
                              })
                            }
                            className={getErrorForField('imap.host') ? 'border-destructive' : ''}
                          />
                          {getErrorForField('imap.host') && (
                            <div className="text-sm text-destructive flex items-center gap-1">
                              <Warning size={14} />
                              {getErrorForField('imap.host')}
                            </div>
                          )}
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor="imap-port">Port</Label>
                          <Input
                            id="imap-port"
                            type="number"
                            min="1"
                            max="65535"
                            placeholder="993"
                            value={settings.customDomain?.imap.port || ''}
                            onChange={(e) =>
                              updateSettings({
                                customDomain: {
                                  ...(settings.customDomain!),
                                  imap: {
                                    ...(settings.customDomain!.imap),
                                    port: parseInt(e.target.value) || 993
                                  }
                                }
                              })
                            }
                            className={getErrorForField('imap.port') ? 'border-destructive' : ''}
                          />
                          {getErrorForField('imap.port') && (
                            <div className="text-sm text-destructive flex items-center gap-1">
                              <Warning size={14} />
                              {getErrorForField('imap.port')}
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="imap-username">Username</Label>
                        <Input
                          id="imap-username"
                          placeholder="you@yourdomain.com"
                          value={settings.customDomain?.imap.username || ''}
                          onChange={(e) =>
                            updateSettings({
                              customDomain: {
                                ...(settings.customDomain!),
                                imap: {
                                  ...(settings.customDomain!.imap),
                                  username: e.target.value
                                }
                              }
                            })
                          }
                          className={getErrorForField('imap.username') ? 'border-destructive' : ''}
                        />
                        {getErrorForField('imap.username') && (
                          <div className="text-sm text-destructive flex items-center gap-1">
                            <Warning size={14} />
                            {getErrorForField('imap.username')}
                          </div>
                        )}
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="imap-password">Password</Label>
                        <Input
                          id="imap-password"
                          type="password"
                          placeholder="••••••••"
                          value={settings.customDomain?.imap.password || ''}
                          onChange={(e) =>
                            updateSettings({
                              customDomain: {
                                ...(settings.customDomain!),
                                imap: {
                                  ...(settings.customDomain!.imap),
                                  password: e.target.value
                                }
                              }
                            })
                          }
                          className={getErrorForField('imap.password') ? 'border-destructive' : ''}
                        />
                        {getErrorForField('imap.password') && (
                          <div className="text-sm text-destructive flex items-center gap-1">
                            <Warning size={14} />
                            {getErrorForField('imap.password')}
                          </div>
                        )}
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="imap-encryption">Encryption</Label>
                        <Select
                          value={settings.customDomain?.imap.encryption || 'ssl'}
                          onValueChange={(value: 'none' | 'ssl' | 'tls') =>
                            updateSettings({
                              customDomain: {
                                ...(settings.customDomain!),
                                imap: {
                                  ...(settings.customDomain!.imap),
                                  encryption: value
                                }
                              }
                            })
                          }
                        >
                          <SelectTrigger id="imap-encryption">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="none">None</SelectItem>
                            <SelectItem value="ssl">SSL (Recommended)</SelectItem>
                            <SelectItem value="tls">TLS</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    <Separator />

                    <div className="space-y-4">
                      <h3 className="text-lg font-semibold">Test Connection</h3>
                      <div className="text-sm text-muted-foreground">
                        Test your SMTP and IMAP server connections before saving
                      </div>

                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          onClick={() => handleTestConnection('smtp')}
                          disabled={isTesting !== null}
                        >
                          {isTesting === 'smtp' ? (
                            <>
                              <CircleNotch className="animate-spin mr-2" size={16} />
                              Testing SMTP...
                            </>
                          ) : (
                            <>Test SMTP</>
                          )}
                        </Button>
                        
                        <Button
                          variant="outline"
                          onClick={() => handleTestConnection('imap')}
                          disabled={isTesting !== null}
                        >
                          {isTesting === 'imap' ? (
                            <>
                              <CircleNotch className="animate-spin mr-2" size={16} />
                              Testing IMAP...
                            </>
                          ) : (
                            <>Test IMAP</>
                          )}
                        </Button>

                        <Button
                          variant="default"
                          onClick={() => handleTestConnection('both')}
                          disabled={isTesting !== null}
                        >
                          {isTesting === 'both' ? (
                            <>
                              <CircleNotch className="animate-spin mr-2" size={16} />
                              Testing Both...
                            </>
                          ) : (
                            <>Test Both</>
                          )}
                        </Button>
                      </div>

                      {(testResults.smtp || testResults.imap) && (
                        <div className="space-y-2">
                          {testResults.smtp && (
                            <Alert className={testResults.smtp.success ? 'border-green-500' : 'border-destructive'}>
                              {testResults.smtp.success ? (
                                <CheckCircle className="h-4 w-4 text-green-500" />
                              ) : (
                                <XCircle className="h-4 w-4 text-destructive" />
                              )}
                              <AlertDescription className="font-semibold">
                                SMTP: {testResults.smtp.message}
                              </AlertDescription>
                            </Alert>
                          )}
                          
                          {testResults.imap && (
                            <Alert className={testResults.imap.success ? 'border-green-500' : 'border-destructive'}>
                              {testResults.imap.success ? (
                                <CheckCircle className="h-4 w-4 text-green-500" />
                              ) : (
                                <XCircle className="h-4 w-4 text-destructive" />
                              )}
                              <AlertDescription className="font-semibold">
                                IMAP: {testResults.imap.message}
                              </AlertDescription>
                            </Alert>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="rounded-lg bg-muted p-4 space-y-2">
                      <div className="text-sm font-semibold">Common Port Numbers:</div>
                      <div className="text-sm text-muted-foreground space-y-1">
                        <div>• SMTP: 587 (TLS), 465 (SSL), 25 (unencrypted)</div>
                        <div>• IMAP: 993 (SSL), 143 (unencrypted)</div>
                      </div>
                    </div>
                  </>
                )}
              </div>
            </TabsContent>

            <TabsContent value="signature" className="space-y-4 pt-4">
              <div className="space-y-2">
                <Label htmlFor="signature">Email signature</Label>
                <div className="text-sm text-muted-foreground">
                  This will be automatically added to the end of your emails
                </div>
                <Textarea
                  id="signature"
                  placeholder="Your signature..."
                  value={settings.signature || ''}
                  onChange={(e) => updateSettings({ signature: e.target.value })}
                  className="min-h-[200px]"
                />
              </div>
            </TabsContent>

            <TabsContent value="vacation" className="space-y-4 pt-4">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label>Vacation responder</Label>
                    <div className="text-sm text-muted-foreground">
                      Send automatic replies while you're away
                    </div>
                  </div>
                  <Switch
                    checked={settings.vacationResponder?.enabled || false}
                    onCheckedChange={(checked) =>
                      updateSettings({
                        vacationResponder: {
                          ...(settings.vacationResponder || { enabled: false, subject: '', message: '' }),
                          enabled: checked
                        }
                      })
                    }
                  />
                </div>

                {settings.vacationResponder?.enabled && (
                  <>
                    <div className="space-y-2">
                      <Label htmlFor="vacation-subject">Subject</Label>
                      <Input
                        id="vacation-subject"
                        placeholder="Out of office"
                        value={settings.vacationResponder?.subject || ''}
                        onChange={(e) =>
                          updateSettings({
                            vacationResponder: {
                              ...(settings.vacationResponder || { enabled: true, subject: '', message: '' }),
                              subject: e.target.value
                            }
                          })
                        }
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="vacation-message">Message</Label>
                      <Textarea
                        id="vacation-message"
                        placeholder="I'm currently out of office..."
                        value={settings.vacationResponder?.message || ''}
                        onChange={(e) =>
                          updateSettings({
                            vacationResponder: {
                              ...(settings.vacationResponder || { enabled: true, subject: '', message: '' }),
                              message: e.target.value
                            }
                          })
                        }
                        className="min-h-[150px]"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="vacation-start">Start date</Label>
                        <Input
                          id="vacation-start"
                          type="date"
                          value={settings.vacationResponder?.startDate || ''}
                          onChange={(e) =>
                            updateSettings({
                              vacationResponder: {
                                ...(settings.vacationResponder || { enabled: true, subject: '', message: '' }),
                                startDate: e.target.value
                              }
                            })
                          }
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="vacation-end">End date</Label>
                        <Input
                          id="vacation-end"
                          type="date"
                          value={settings.vacationResponder?.endDate || ''}
                          onChange={(e) =>
                            updateSettings({
                              vacationResponder: {
                                ...(settings.vacationResponder || { enabled: true, subject: '', message: '' }),
                                endDate: e.target.value
                              }
                            })
                          }
                        />
                      </div>
                    </div>
                  </>
                )}
              </div>
            </TabsContent>

            <TabsContent value="display" className="space-y-4 pt-4">
              <div className="space-y-4">
                <h3 className="text-lg font-semibold">Display density</h3>
                
                <div className="space-y-2">
                  <Label>Inbox density</Label>
                  <Select
                    value={settings.displayDensity || 'comfortable'}
                    onValueChange={(value: 'comfortable' | 'compact' | 'spacious') =>
                      updateSettings({ displayDensity: value })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="comfortable">Comfortable</SelectItem>
                      <SelectItem value="compact">Compact</SelectItem>
                      <SelectItem value="spacious">Spacious</SelectItem>
                    </SelectContent>
                  </Select>
                  <div className="text-sm text-muted-foreground">
                    Control how much information is shown in the email list
                  </div>
                </div>
              </div>
            </TabsContent>

            <TabsContent value="backup" className="space-y-4 pt-4">
              {onImportEmails ? (
                <ImportExportManager
                  emails={emails}
                  labels={labels}
                  onImportEmails={onImportEmails}
                />
              ) : (
                <Alert>
                  <Info className="h-4 w-4" />
                  <AlertDescription>
                    Import/Export functionality is not available in this context.
                  </AlertDescription>
                </Alert>
              )}
            </TabsContent>
          </ScrollArea>

          <div className="flex justify-end pt-4">
            <Button onClick={handleDone}>Done</Button>
          </div>
        </Tabs>
      </DialogContent>
    </Dialog>
  )
}
