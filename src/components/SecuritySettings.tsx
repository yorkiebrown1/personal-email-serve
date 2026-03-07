import { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Separator } from '@/components/ui/separator';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ShieldCheck, AlertTriangle, Key, Clock } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { TwoFactorSetupDialog } from './TwoFactorSetupDialog';
import { toast } from 'sonner';

export function SecuritySettings() {
  const { get2FAStatus, disable2FA } = useAuth();
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(false);
  const [twoFactorEnabledAt, setTwoFactorEnabledAt] = useState<string | null>(null);
  const [backupCodesCount, setBackupCodesCount] = useState(0);
  const [setupDialogOpen, setSetupDialogOpen] = useState(false);
  const [disableDialogOpen, setDisableDialogOpen] = useState(false);
  const [disableCode, setDisableCode] = useState('');
  const [disableLoading, setDisableLoading] = useState(false);
  const [disableError, setDisableError] = useState('');

  const loadSecurityStatus = useCallback(async () => {
    const status = await get2FAStatus();
    if (status) {
      setTwoFactorEnabled(status.enabled);
      setTwoFactorEnabledAt(status.enabledAt || null);
      
      const totalCodes = status.backupCodes?.length || 0;
      const usedCodes = status.usedBackupCodes?.length || 0;
      setBackupCodesCount(totalCodes - usedCodes);
    }
  }, [get2FAStatus]);

  useEffect(() => {
    loadSecurityStatus();
  }, [loadSecurityStatus, setupDialogOpen, disableDialogOpen]);

  const handleDisable2FA = async () => {
    setDisableError('');
    setDisableLoading(true);

    try {
      await disable2FA(disableCode);
      setTwoFactorEnabled(false);
      setDisableDialogOpen(false);
      setDisableCode('');
      toast.success('Two-factor authentication disabled');
    } catch (err) {
      setDisableError(err instanceof Error ? err.message : 'Failed to disable 2FA');
    } finally {
      setDisableLoading(false);
    }
  };

  const formatDate = (dateString: string | null) => {
    if (!dateString) return 'Unknown';
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold">Security Settings</h3>
        <p className="text-sm text-muted-foreground">
          Manage your account security and authentication methods
        </p>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5" />
                Two-Factor Authentication
              </CardTitle>
              <CardDescription>
                Add an extra layer of security to your account
              </CardDescription>
            </div>
            <Badge variant={twoFactorEnabled ? 'default' : 'secondary'}>
              {twoFactorEnabled ? 'Enabled' : 'Disabled'}
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {!twoFactorEnabled ? (
            <>
              <Alert>
                <AlertTriangle className="h-4 w-4" />
                <AlertDescription>
                  Your account is not protected by two-factor authentication. Enable 2FA to add an extra layer of security.
                </AlertDescription>
              </Alert>

              <div className="space-y-2">
                <p className="text-sm text-muted-foreground">
                  Two-factor authentication (2FA) requires you to enter a code from your phone in addition to your password when signing in. This helps protect your account even if someone knows your password.
                </p>
              </div>

              <Button onClick={() => setSetupDialogOpen(true)}>
                Enable Two-Factor Authentication
              </Button>
            </>
          ) : (
            <>
              <Alert>
                <ShieldCheck className="h-4 w-4" />
                <AlertDescription>
                  Your account is protected with two-factor authentication. You'll need to enter a code from your authenticator app when signing in.
                </AlertDescription>
              </Alert>

              <div className="space-y-3">
                <div className="flex items-center justify-between text-sm">
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Clock className="w-4 h-4" />
                    <span>Enabled on:</span>
                  </div>
                  <span className="font-medium">{formatDate(twoFactorEnabledAt)}</span>
                </div>

                <Separator />

                <div className="flex items-center justify-between text-sm">
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Key className="w-4 h-4" />
                    <span>Backup codes remaining:</span>
                  </div>
                  <Badge variant={backupCodesCount < 3 ? 'destructive' : 'outline'}>
                    {backupCodesCount} / 10
                  </Badge>
                </div>

                {backupCodesCount < 3 && (
                  <Alert variant="destructive">
                    <AlertTriangle className="h-4 w-4" />
                    <AlertDescription>
                      You're running low on backup codes. Consider regenerating them to ensure you can always access your account.
                    </AlertDescription>
                  </Alert>
                )}
              </div>

              <div className="flex gap-2">
                <Button variant="outline" onClick={() => setDisableDialogOpen(true)}>
                  Disable 2FA
                </Button>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Security Recommendations</CardTitle>
          <CardDescription>
            Tips to keep your account secure
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ul className="space-y-2 text-sm text-muted-foreground">
            <li className="flex items-start gap-2">
              <div className="w-1.5 h-1.5 rounded-full bg-primary mt-2" />
              <span>Use a strong, unique password for your account</span>
            </li>
            <li className="flex items-start gap-2">
              <div className="w-1.5 h-1.5 rounded-full bg-primary mt-2" />
              <span>Enable two-factor authentication for maximum security</span>
            </li>
            <li className="flex items-start gap-2">
              <div className="w-1.5 h-1.5 rounded-full bg-primary mt-2" />
              <span>Store your backup codes in a secure location</span>
            </li>
            <li className="flex items-start gap-2">
              <div className="w-1.5 h-1.5 rounded-full bg-primary mt-2" />
              <span>Never share your authentication codes with anyone</span>
            </li>
            <li className="flex items-start gap-2">
              <div className="w-1.5 h-1.5 rounded-full bg-primary mt-2" />
              <span>Review your login activity regularly</span>
            </li>
          </ul>
        </CardContent>
      </Card>

      <TwoFactorSetupDialog
        open={setupDialogOpen}
        onClose={() => setSetupDialogOpen(false)}
      />

      <Dialog open={disableDialogOpen} onOpenChange={setDisableDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Disable Two-Factor Authentication</DialogTitle>
            <DialogDescription>
              Enter your authentication code or backup code to disable 2FA
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <Alert variant="destructive">
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription>
                Disabling 2FA will make your account less secure. You'll only need your password to sign in.
              </AlertDescription>
            </Alert>

            {disableError && (
              <Alert variant="destructive">
                <AlertTriangle className="h-4 w-4" />
                <AlertDescription>{disableError}</AlertDescription>
              </Alert>
            )}

            <div className="space-y-2">
              <Label htmlFor="disable-code">Authentication Code or Backup Code</Label>
              <Input
                id="disable-code"
                type="text"
                placeholder="000000"
                value={disableCode}
                onChange={(e) => setDisableCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                className="text-center text-xl tracking-widest font-mono"
                maxLength={6}
                autoFocus
              />
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setDisableDialogOpen(false);
                setDisableCode('');
                setDisableError('');
              }}
              disabled={disableLoading}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleDisable2FA}
              disabled={disableCode.length < 6 || disableLoading}
            >
              {disableLoading ? 'Disabling...' : 'Disable 2FA'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}