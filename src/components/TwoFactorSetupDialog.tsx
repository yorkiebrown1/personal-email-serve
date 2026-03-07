import { useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { QrCode, Key, Copy, Check, AlertCircle, ShieldCheck } from 'lucide-react';
import { generateTOTPSecret, generateTOTPUrl, generateBackupCodes, verifyTOTP } from '@/lib/totp';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';

interface TwoFactorSetupDialogProps {
  open: boolean;
  onClose: () => void;
}

type SetupStep = 'intro' | 'scan' | 'verify' | 'backup' | 'complete';

export function TwoFactorSetupDialog({ open, onClose }: TwoFactorSetupDialogProps) {
  const { user, enable2FA } = useAuth();
  const [step, setStep] = useState<SetupStep>('intro');
  const [secret, setSecret] = useState('');
  const [qrCodeUrl, setQrCodeUrl] = useState('');
  const [backupCodes, setBackupCodes] = useState<string[]>([]);
  const [verificationCode, setVerificationCode] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [copiedSecret, setCopiedSecret] = useState(false);
  const [copiedBackupCodes, setCopiedBackupCodes] = useState(false);

  const handleStart = () => {
    const newSecret = generateTOTPSecret();
    const qrUrl = generateTOTPUrl(newSecret, user?.email || 'user', 'MailForge');
    const codes = generateBackupCodes(10);
    
    setSecret(newSecret);
    setQrCodeUrl(qrUrl);
    setBackupCodes(codes);
    setStep('scan');
  };

  const copyToClipboard = async (text: string, type: 'secret' | 'backup') => {
    try {
      await navigator.clipboard.writeText(text);
      if (type === 'secret') {
        setCopiedSecret(true);
        setTimeout(() => setCopiedSecret(false), 2000);
      } else {
        setCopiedBackupCodes(true);
        setTimeout(() => setCopiedBackupCodes(false), 2000);
      }
      toast.success('Copied to clipboard');
    } catch (_err: unknown) {
      toast.error('Failed to copy to clipboard');
    }
  };

  const handleVerify = async () => {
    setError('');
    setLoading(true);

    try {
      const isValid = await verifyTOTP(secret, verificationCode);
      
      if (!isValid) {
        setError('Invalid code. Please check your authenticator app and try again.');
        setLoading(false);
        return;
      }

      setStep('backup');
    } catch (_err: unknown) {
      setError('Verification failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleComplete = async () => {
    setLoading(true);
    try {
      await enable2FA(secret, backupCodes);
      setStep('complete');
      toast.success('Two-factor authentication enabled successfully');
    } catch (_err: unknown) {
      toast.error('Failed to enable 2FA. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setStep('intro');
    setSecret('');
    setQrCodeUrl('');
    setBackupCodes([]);
    setVerificationCode('');
    setError('');
    setCopiedSecret(false);
    setCopiedBackupCodes(false);
    onClose();
  };

  const downloadBackupCodes = () => {
    const content = `MailForge Two-Factor Authentication Backup Codes\n\nGenerated: ${new Date().toLocaleString()}\nAccount: ${user?.email}\n\n${backupCodes.map((code, i) => `${i + 1}. ${code}`).join('\n')}\n\nIMPORTANT:\n- Each code can only be used once\n- Store these codes in a secure location\n- You can use these codes if you lose access to your authenticator app`;
    
    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mailforge-2fa-backup-codes-${Date.now()}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast.success('Backup codes downloaded');
  };

  return (
    <Dialog open={open} onOpenChange={(open) => !open && handleClose()}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-primary" />
            Enable Two-Factor Authentication
          </DialogTitle>
          <DialogDescription>
            Add an extra layer of security to your account
          </DialogDescription>
        </DialogHeader>

        {step === 'intro' && (
          <div className="space-y-6">
            <Alert>
              <ShieldCheck className="h-4 w-4" />
              <AlertDescription>
                Two-factor authentication (2FA) adds an extra layer of security to your account by requiring a code from your phone in addition to your password.
              </AlertDescription>
            </Alert>

            <div className="space-y-4">
              <h3 className="font-semibold">What you'll need:</h3>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li className="flex items-start gap-2">
                  <div className="w-1.5 h-1.5 rounded-full bg-primary mt-2" />
                  <span>An authenticator app like Google Authenticator, Authy, 1Password, or Microsoft Authenticator</span>
                </li>
                <li className="flex items-start gap-2">
                  <div className="w-1.5 h-1.5 rounded-full bg-primary mt-2" />
                  <span>Access to your mobile device to scan a QR code</span>
                </li>
                <li className="flex items-start gap-2">
                  <div className="w-1.5 h-1.5 rounded-full bg-primary mt-2" />
                  <span>A secure place to store backup codes (in case you lose your device)</span>
                </li>
              </ul>
            </div>

            <div className="flex gap-2">
              <Button variant="outline" onClick={handleClose} className="flex-1">
                Cancel
              </Button>
              <Button onClick={handleStart} className="flex-1">
                Continue
              </Button>
            </div>
          </div>
        )}

        {step === 'scan' && (
          <div className="space-y-6">
            <div className="space-y-2">
              <h3 className="font-semibold flex items-center gap-2">
                <QrCode className="w-4 h-4" />
                Step 1: Scan QR Code
              </h3>
              <p className="text-sm text-muted-foreground">
                Open your authenticator app and scan this QR code
              </p>
            </div>

            <Card className="p-6 flex justify-center bg-white">
              <img src={qrCodeUrl} alt="2FA QR Code" className="w-48 h-48" />
            </Card>

            <Separator />

            <div className="space-y-2">
              <h3 className="font-semibold flex items-center gap-2">
                <Key className="w-4 h-4" />
                Or enter this key manually
              </h3>
              <p className="text-sm text-muted-foreground">
                If you can't scan the QR code, enter this key in your authenticator app
              </p>
              <div className="flex gap-2">
                <Input
                  value={secret}
                  readOnly
                  className="font-mono text-sm"
                />
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => copyToClipboard(secret, 'secret')}
                >
                  {copiedSecret ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                </Button>
              </div>
            </div>

            <div className="flex gap-2">
              <Button variant="outline" onClick={handleClose} className="flex-1">
                Cancel
              </Button>
              <Button onClick={() => setStep('verify')} className="flex-1">
                Next
              </Button>
            </div>
          </div>
        )}

        {step === 'verify' && (
          <div className="space-y-6">
            <div className="space-y-2">
              <h3 className="font-semibold">Step 2: Verify Setup</h3>
              <p className="text-sm text-muted-foreground">
                Enter the 6-digit code from your authenticator app to verify everything is working
              </p>
            </div>

            {error && (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            <div className="space-y-2">
              <Label htmlFor="verification-code">Authentication Code</Label>
              <Input
                id="verification-code"
                type="text"
                placeholder="000000"
                value={verificationCode}
                onChange={(e) => setVerificationCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                className="text-center text-2xl tracking-widest font-mono"
                maxLength={6}
                autoFocus
              />
            </div>

            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setStep('scan')} className="flex-1" disabled={loading}>
                Back
              </Button>
              <Button 
                onClick={handleVerify} 
                className="flex-1" 
                disabled={verificationCode.length !== 6 || loading}
              >
                {loading ? 'Verifying...' : 'Verify'}
              </Button>
            </div>
          </div>
        )}

        {step === 'backup' && (
          <div className="space-y-6">
            <div className="space-y-2">
              <h3 className="font-semibold flex items-center gap-2">
                <Key className="w-4 h-4" />
                Step 3: Save Backup Codes
              </h3>
              <p className="text-sm text-muted-foreground">
                Store these backup codes in a secure place. You can use them to access your account if you lose your device.
              </p>
            </div>

            <Alert>
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                <strong>Important:</strong> Each backup code can only be used once. After using a code, it will be permanently invalidated.
              </AlertDescription>
            </Alert>

            <Card className="p-4">
              <div className="grid grid-cols-2 gap-2">
                {backupCodes.map((code, index) => (
                  <div key={index} className="flex items-center gap-2 font-mono text-sm bg-muted p-2 rounded">
                    <Badge variant="outline" className="w-6 h-6 flex items-center justify-center p-0">
                      {index + 1}
                    </Badge>
                    {code}
                  </div>
                ))}
              </div>
            </Card>

            <div className="flex gap-2">
              <Button
                variant="outline"
                onClick={() => copyToClipboard(backupCodes.join('\n'), 'backup')}
                className="flex-1"
              >
                {copiedBackupCodes ? <Check className="w-4 h-4 mr-2" /> : <Copy className="w-4 h-4 mr-2" />}
                Copy Codes
              </Button>
              <Button
                variant="outline"
                onClick={downloadBackupCodes}
                className="flex-1"
              >
                Download
              </Button>
            </div>

            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setStep('verify')} className="flex-1" disabled={loading}>
                Back
              </Button>
              <Button onClick={handleComplete} className="flex-1" disabled={loading}>
                {loading ? 'Completing...' : 'Complete Setup'}
              </Button>
            </div>
          </div>
        )}

        {step === 'complete' && (
          <div className="space-y-6">
            <div className="flex flex-col items-center text-center space-y-4">
              <div className="w-16 h-16 rounded-full bg-green-100 flex items-center justify-center">
                <Check className="w-8 h-8 text-green-600" />
              </div>
              <div>
                <h3 className="font-semibold text-lg">Two-Factor Authentication Enabled!</h3>
                <p className="text-sm text-muted-foreground mt-2">
                  Your account is now protected with an extra layer of security. You'll need to enter a code from your authenticator app each time you sign in.
                </p>
              </div>
            </div>

            <Alert>
              <ShieldCheck className="h-4 w-4" />
              <AlertDescription>
                Make sure you've saved your backup codes in a secure location. You won't be able to see them again.
              </AlertDescription>
            </Alert>

            <Button onClick={handleClose} className="w-full">
              Done
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}