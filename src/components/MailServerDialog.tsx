import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { HardDrives, Info } from '@phosphor-icons/react';
import { EmailSettings } from '@/lib/types';
import { ConnectionTester } from '@/components/ConnectionTester';
import { SyncManager } from '@/components/SyncManager';

interface MailServerDialogProps {
  open: boolean
  onClose: () => void
  settings: EmailSettings
}

export function MailServerDialog({ open, onClose, settings }: MailServerDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <HardDrives className="text-accent" size={24} />
            Mail Server Integration
          </DialogTitle>
          <DialogDescription>
            Test connections and manage email synchronization
          </DialogDescription>
        </DialogHeader>

        <Tabs defaultValue="test" className="h-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="test">Connection Testing</TabsTrigger>
            <TabsTrigger value="sync">Email Sync</TabsTrigger>
          </TabsList>

          <ScrollArea className="h-[550px] pr-4">
            <TabsContent value="test" className="space-y-6 pt-4">
              <Alert>
                <Info className="h-4 w-4" />
                <AlertDescription>
                  This interface simulates SMTP/IMAP connection testing for your custom mail server. 
                  In a production environment with backend infrastructure, these tests would validate 
                  real server connectivity. Configure your mail server settings in the Settings → Domain tab.
                </AlertDescription>
              </Alert>

              <ConnectionTester settings={settings} />
            </TabsContent>

            <TabsContent value="sync" className="space-y-6 pt-4">
              <Alert>
                <Info className="h-4 w-4" />
                <AlertDescription>
                  Email synchronization simulates fetching emails from your IMAP server. 
                  When deployed with backend infrastructure on your DigitalOcean server, 
                  this will sync real emails from your mail server.
                </AlertDescription>
              </Alert>

              <SyncManager settings={settings} />
            </TabsContent>
          </ScrollArea>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
