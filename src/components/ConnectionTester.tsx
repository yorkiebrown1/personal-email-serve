import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { 
  CheckCircle, 
  XCircle, 
  CircleNotch, 
  HardDrives,
  Lightning,
  Warning
} from '@phosphor-icons/react';
import { EmailSettings } from '@/lib/types';
import { testSmtpConnection, testImapConnection, ConnectionTestResult } from '@/lib/mail-server-utils';

interface ConnectionTesterProps {
  settings: EmailSettings
}

type TestState = 'idle' | 'testing' | 'success' | 'error'
type TestStage = 'idle' | 'resolving' | 'connecting' | 'authenticating' | 'verifying' | 'complete'

export function ConnectionTester({ settings }: ConnectionTesterProps) {
  const [smtpState, setSmtpState] = useState<TestState>('idle');
  const [imapState, setImapState] = useState<TestState>('idle');
  const [smtpStage, setSmtpStage] = useState<TestStage>('idle');
  const [imapStage, setImapStage] = useState<TestStage>('idle');
  const [smtpResult, setSmtpResult] = useState<ConnectionTestResult | null>(null);
  const [imapResult, setImapResult] = useState<ConnectionTestResult | null>(null);

  const handleTestSmtp = async () => {
    if (!settings.customDomain?.enabled) return;

    setSmtpState('testing');
    setSmtpResult(null);
    setSmtpStage('resolving');

    try {
      await new Promise(resolve => setTimeout(resolve, 400));
      setSmtpStage('connecting');
      
      await new Promise(resolve => setTimeout(resolve, 400));
      setSmtpStage('authenticating');
      
      await new Promise(resolve => setTimeout(resolve, 400));
      setSmtpStage('verifying');
      
      const result = await testSmtpConnection(settings.customDomain);
      setSmtpStage('complete');
      setSmtpResult(result);
      setSmtpState(result.success ? 'success' : 'error');
    } catch (error) {
      setSmtpResult({
        success: false,
        message: 'Connection test failed',
        details: error instanceof Error ? error.message : 'Unknown error'
      });
      setSmtpState('error');
      setSmtpStage('idle');
    }
  };

  const handleTestImap = async () => {
    if (!settings.customDomain?.enabled) return;

    setImapState('testing');
    setImapResult(null);
    setImapStage('resolving');

    try {
      await new Promise(resolve => setTimeout(resolve, 400));
      setImapStage('connecting');
      
      await new Promise(resolve => setTimeout(resolve, 500));
      setImapStage('authenticating');
      
      await new Promise(resolve => setTimeout(resolve, 500));
      setImapStage('verifying');
      
      const result = await testImapConnection(settings.customDomain);
      setImapStage('complete');
      setImapResult(result);
      setImapState(result.success ? 'success' : 'error');
    } catch (error) {
      setImapResult({
        success: false,
        message: 'Connection test failed',
        details: error instanceof Error ? error.message : 'Unknown error'
      });
      setImapState('error');
      setImapStage('idle');
    }
  };

  const handleTestBoth = async () => {
    await handleTestSmtp();
    await handleTestImap();
  };

  const getStageMessage = (stage: TestStage): string => {
    switch (stage) {
      case 'resolving':
        return 'Resolving server address...';
      case 'connecting':
        return 'Establishing connection...';
      case 'authenticating':
        return 'Authenticating credentials...';
      case 'verifying':
        return 'Verifying server capabilities...';
      case 'complete':
        return 'Test complete';
      default:
        return 'Waiting to test...';
    }
  };

  const getStageProgress = (stage: TestStage): number => {
    switch (stage) {
      case 'resolving':
        return 20;
      case 'connecting':
        return 40;
      case 'authenticating':
        return 60;
      case 'verifying':
        return 80;
      case 'complete':
        return 100;
      default:
        return 0;
    }
  };

  const getStateIcon = (state: TestState) => {
    switch (state) {
      case 'testing':
        return <CircleNotch className="animate-spin" size={18} />;
      case 'success':
        return <CheckCircle className="text-green-600" size={18} weight="fill" />;
      case 'error':
        return <XCircle className="text-destructive" size={18} weight="fill" />;
      default:
        return <HardDrives className="text-muted-foreground" size={18} />;
    }
  };

  const getStateBadge = (state: TestState) => {
    switch (state) {
      case 'testing':
        return <Badge variant="secondary">Testing...</Badge>;
      case 'success':
        return <Badge className="bg-green-600 text-white hover:bg-green-700">Connected</Badge>;
      case 'error':
        return <Badge variant="destructive">Failed</Badge>;
      default:
        return <Badge variant="outline">Not tested</Badge>;
    }
  };

  if (!settings.customDomain?.enabled) {
    return (
      <Alert>
        <AlertDescription>
          Enable custom domain configuration in Settings to test mail server connections.
        </AlertDescription>
      </Alert>
    );
  }

  const canTest = settings.customDomain?.smtp.host && 
                  settings.customDomain?.imap.host &&
                  settings.customDomain?.smtp.username &&
                  settings.customDomain?.imap.username &&
                  settings.customDomain?.smtp.password &&
                  settings.customDomain?.imap.password;

  const getConfigIssues = () => {
    if (!settings.customDomain) return [];
    const issues: string[] = [];
    
    if (!settings.customDomain.smtp.host) issues.push('SMTP host not configured');
    if (!settings.customDomain.smtp.username) issues.push('SMTP username not set');
    if (!settings.customDomain.smtp.password) issues.push('SMTP password not set');
    if (!settings.customDomain.imap.host) issues.push('IMAP host not configured');
    if (!settings.customDomain.imap.username) issues.push('IMAP username not set');
    if (!settings.customDomain.imap.password) issues.push('IMAP password not set');
    
    return issues;
  };

  return (
    <div className="space-y-4">
      {!canTest && (
        <Alert>
          <Warning className="h-4 w-4" />
          <AlertDescription>
            <div className="font-medium mb-1">Configuration incomplete</div>
            <div className="text-xs space-y-0.5 mt-2">
              {getConfigIssues().map((issue, i) => (
                <div key={i}>• {issue}</div>
              ))}
            </div>
            <div className="text-xs mt-2 pt-2 border-t border-border/50">
              Configure your mail server in Settings → Domain to enable testing.
            </div>
          </AlertDescription>
        </Alert>
      )}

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
                <Progress value={getStageProgress(smtpStage)} className="h-1.5" />
                <p className="text-xs text-muted-foreground flex items-center gap-1.5">
                  <CircleNotch className="animate-spin" size={12} />
                  {getStageMessage(smtpStage)}
                </p>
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
                <Progress value={getStageProgress(imapStage)} className="h-1.5" />
                <p className="text-xs text-muted-foreground flex items-center gap-1.5">
                  <CircleNotch className="animate-spin" size={12} />
                  {getStageMessage(imapStage)}
                </p>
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

      {(smtpState === 'error' || imapState === 'error') && (smtpState !== 'idle' || imapState !== 'idle') && (
        <Alert variant="destructive">
          <Warning size={16} weight="fill" />
          <AlertDescription>
            <div className="font-medium mb-1">Connection issues detected</div>
            <div className="text-xs space-y-1">
              {smtpState === 'error' && <div>• SMTP: {smtpResult?.details || 'Connection failed'}</div>}
              {imapState === 'error' && <div>• IMAP: {imapResult?.details || 'Connection failed'}</div>}
              <div className="mt-2 pt-2 border-t border-destructive/20">
                <strong>Troubleshooting tips:</strong>
                <div>• Verify host addresses are correct</div>
                <div>• Ensure credentials have the right permissions</div>
                <div>• Check that encryption settings match the port</div>
                <div>• Confirm firewall allows connections on these ports</div>
              </div>
            </div>
          </AlertDescription>
        </Alert>
      )}

      {smtpState !== 'idle' && imapState !== 'idle' && smtpState !== 'testing' && imapState !== 'testing' && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Connection Summary</CardTitle>
            <CardDescription>Test results and performance metrics</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <div className="text-muted-foreground mb-1">SMTP Status</div>
                <div className="flex items-center gap-2">
                  {getStateIcon(smtpState)}
                  <span className="font-medium">
                    {smtpState === 'success' ? 'Connected' : 'Failed'}
                  </span>
                </div>
                {smtpResult?.latency && (
                  <div className="text-xs text-muted-foreground mt-1">
                    Response time: {smtpResult.latency}ms
                  </div>
                )}
              </div>
              <div>
                <div className="text-muted-foreground mb-1">IMAP Status</div>
                <div className="flex items-center gap-2">
                  {getStateIcon(imapState)}
                  <span className="font-medium">
                    {imapState === 'success' ? 'Connected' : 'Failed'}
                  </span>
                </div>
                {imapResult?.latency && (
                  <div className="text-xs text-muted-foreground mt-1">
                    Response time: {imapResult.latency}ms
                  </div>
                )}
              </div>
            </div>
            
            {smtpState === 'success' && imapState === 'success' && (
              <div className="pt-3 border-t text-xs text-muted-foreground space-y-1">
                <div className="font-medium text-foreground mb-2">Next Steps:</div>
                <div>✓ Mail server configuration validated</div>
                <div>✓ Ready to deploy on your DigitalOcean server</div>
                <div>✓ Can proceed with backend SMTP/IMAP integration</div>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
