import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { 
  CheckCircle, 
  XCircle, 
  CircleNotch, 
  HardDrives,
  Lightning
} from '@phosphor-icons/react'
import { EmailSettings } from '@/lib/types'
import { testSmtpConnection, testImapConnection, ConnectionTestResult } from '@/lib/mail-server-utils'

interface ConnectionTesterProps {
  settings: EmailSettings
}

type TestState = 'idle' | 'testing' | 'success' | 'error'

export function ConnectionTester({ settings }: ConnectionTesterProps) {
  const [smtpState, setSmtpState] = useState<TestState>('idle')
  const [imapState, setImapState] = useState<TestState>('idle')
  const [smtpResult, setSmtpResult] = useState<ConnectionTestResult | null>(null)
  const [imapResult, setImapResult] = useState<ConnectionTestResult | null>(null)

  const handleTestSmtp = async () => {
    if (!settings.customDomain?.enabled) return

    setSmtpState('testing')
    setSmtpResult(null)

    try {
      const result = await testSmtpConnection(settings.customDomain)
      setSmtpResult(result)
      setSmtpState(result.success ? 'success' : 'error')
    } catch (error) {
      setSmtpResult({
        success: false,
        message: 'Connection test failed',
        details: error instanceof Error ? error.message : 'Unknown error'
      })
      setSmtpState('error')
    }
  }

  const handleTestImap = async () => {
    if (!settings.customDomain?.enabled) return

    setImapState('testing')
    setImapResult(null)

    try {
      const result = await testImapConnection(settings.customDomain)
      setImapResult(result)
      setImapState(result.success ? 'success' : 'error')
    } catch (error) {
      setImapResult({
        success: false,
        message: 'Connection test failed',
        details: error instanceof Error ? error.message : 'Unknown error'
      })
      setImapState('error')
    }
  }

  const handleTestBoth = async () => {
    await handleTestSmtp()
    await handleTestImap()
  }

  const getStateIcon = (state: TestState) => {
    switch (state) {
      case 'testing':
        return <CircleNotch className="animate-spin" size={18} />
      case 'success':
        return <CheckCircle className="text-green-600" size={18} weight="fill" />
      case 'error':
        return <XCircle className="text-destructive" size={18} weight="fill" />
      default:
        return <HardDrives className="text-muted-foreground" size={18} />
    }
  }

  const getStateBadge = (state: TestState) => {
    switch (state) {
      case 'testing':
        return <Badge variant="secondary">Testing...</Badge>
      case 'success':
        return <Badge className="bg-green-600 text-white hover:bg-green-700">Connected</Badge>
      case 'error':
        return <Badge variant="destructive">Failed</Badge>
      default:
        return <Badge variant="outline">Not tested</Badge>
    }
  }

  if (!settings.customDomain?.enabled) {
    return (
      <Alert>
        <AlertDescription>
          Enable custom domain configuration in Settings to test mail server connections.
        </AlertDescription>
      </Alert>
    )
  }

  const canTest = settings.customDomain.smtp.host && settings.customDomain.imap.host

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Lightning className="text-accent" size={20} />
          <h3 className="text-lg font-semibold">Connection Testing</h3>
        </div>
        <Button
          onClick={handleTestBoth}
          disabled={!canTest || smtpState === 'testing' || imapState === 'testing'}
          size="sm"
        >
          {smtpState === 'testing' || imapState === 'testing' ? (
            <>
              <CircleNotch className="animate-spin mr-2" size={16} />
              Testing...
            </>
          ) : (
            'Test All Connections'
          )}
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                {getStateIcon(smtpState)}
                <CardTitle className="text-base">SMTP Server</CardTitle>
              </div>
              {getStateBadge(smtpState)}
            </div>
            <CardDescription>Outgoing mail server</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="text-sm space-y-1">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Host:</span>
                <span className="font-medium">{settings.customDomain.smtp.host || 'Not set'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Port:</span>
                <span className="font-medium">{settings.customDomain.smtp.port}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Encryption:</span>
                <span className="font-medium uppercase">{settings.customDomain.smtp.encryption}</span>
              </div>
            </div>

            {smtpState === 'testing' && (
              <div className="space-y-2">
                <Progress value={66} className="h-1" />
                <p className="text-xs text-muted-foreground">Testing connection...</p>
              </div>
            )}

            {smtpResult && (
              <Alert variant={smtpResult.success ? 'default' : 'destructive'} className="py-2">
                <AlertDescription className="space-y-1">
                  <div className="font-medium text-sm">{smtpResult.message}</div>
                  {smtpResult.details && (
                    <div className="text-xs opacity-90">{smtpResult.details}</div>
                  )}
                  {smtpResult.latency && (
                    <div className="text-xs opacity-75">Latency: {smtpResult.latency}ms</div>
                  )}
                </AlertDescription>
              </Alert>
            )}

            <Button
              onClick={handleTestSmtp}
              disabled={!settings.customDomain.smtp.host || smtpState === 'testing'}
              variant="outline"
              size="sm"
              className="w-full"
            >
              {smtpState === 'testing' ? (
                <>
                  <CircleNotch className="animate-spin mr-2" size={14} />
                  Testing...
                </>
              ) : (
                'Test SMTP'
              )}
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                {getStateIcon(imapState)}
                <CardTitle className="text-base">IMAP Server</CardTitle>
              </div>
              {getStateBadge(imapState)}
            </div>
            <CardDescription>Incoming mail server</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="text-sm space-y-1">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Host:</span>
                <span className="font-medium">{settings.customDomain.imap.host || 'Not set'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Port:</span>
                <span className="font-medium">{settings.customDomain.imap.port}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Encryption:</span>
                <span className="font-medium uppercase">{settings.customDomain.imap.encryption}</span>
              </div>
            </div>

            {imapState === 'testing' && (
              <div className="space-y-2">
                <Progress value={66} className="h-1" />
                <p className="text-xs text-muted-foreground">Testing connection...</p>
              </div>
            )}

            {imapResult && (
              <Alert variant={imapResult.success ? 'default' : 'destructive'} className="py-2">
                <AlertDescription className="space-y-1">
                  <div className="font-medium text-sm">{imapResult.message}</div>
                  {imapResult.details && (
                    <div className="text-xs opacity-90">{imapResult.details}</div>
                  )}
                  {imapResult.latency && (
                    <div className="text-xs opacity-75">Latency: {imapResult.latency}ms</div>
                  )}
                </AlertDescription>
              </Alert>
            )}

            <Button
              onClick={handleTestImap}
              disabled={!settings.customDomain.imap.host || imapState === 'testing'}
              variant="outline"
              size="sm"
              className="w-full"
            >
              {imapState === 'testing' ? (
                <>
                  <CircleNotch className="animate-spin mr-2" size={14} />
                  Testing...
                </>
              ) : (
                'Test IMAP'
              )}
            </Button>
          </CardContent>
        </Card>
      </div>

      {smtpState === 'success' && imapState === 'success' && (
        <Alert className="bg-green-50 border-green-200">
          <CheckCircle className="text-green-600" size={16} weight="fill" />
          <AlertDescription className="text-green-800">
            Both connections successful! Your mail server is configured correctly and ready for backend integration.
          </AlertDescription>
        </Alert>
      )}
    </div>
  )
}
