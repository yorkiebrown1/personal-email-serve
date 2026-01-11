import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { 
  ArrowsClockwise, 
  CheckCircle, 
  CircleNotch,
  Warning,
  Clock
} from '@phosphor-icons/react'
import { useKV } from '@github/spark/hooks'
import { SyncStatus as SyncStatusType, simulateEmailSync } from '@/lib/mail-server-utils'
import { EmailSettings } from '@/lib/types'
import { formatDistanceToNow } from 'date-fns'

interface SyncManagerProps {
  settings: EmailSettings
  onSyncComplete?: () => void
}

export function SyncManager({ settings, onSyncComplete }: SyncManagerProps) {
  const [syncStatus, setSyncStatus] = useKV<SyncStatusType>('mail-sync-status', {
    isActive: false,
    progress: 0,
    currentFolder: '',
    totalEmails: 0,
    syncedEmails: 0
  })
  const [isManualSync, setIsManualSync] = useState(false)

  const handleSync = async () => {
    setIsManualSync(true)
    setSyncStatus({
      isActive: true,
      progress: 0,
      currentFolder: 'Starting...',
      totalEmails: 0,
      syncedEmails: 0
    })

    await simulateEmailSync((status) => {
      setSyncStatus(status)
    })

    setIsManualSync(false)
    onSyncComplete?.()
  }

  const getStatusBadge = () => {
    if (syncStatus?.isActive) {
      return (
        <Badge variant="secondary" className="flex items-center gap-1">
          <CircleNotch className="animate-spin" size={12} />
          Syncing
        </Badge>
      )
    }
    
    if (syncStatus?.lastSyncTime) {
      return (
        <Badge variant="outline" className="flex items-center gap-1">
          <CheckCircle size={12} weight="fill" className="text-green-600" />
          Synced
        </Badge>
      )
    }

    return <Badge variant="outline">Not synced</Badge>
  }

  const canSync = settings.customDomain?.enabled && 
                  settings.customDomain.imap.host && 
                  settings.customDomain.imap.username

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ArrowsClockwise className="text-accent" size={20} />
            <CardTitle className="text-base">Email Synchronization</CardTitle>
          </div>
          {getStatusBadge()}
        </div>
        <CardDescription>
          Sync emails from your mail server
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {!canSync ? (
          <Alert>
            <Warning size={16} />
            <AlertDescription>
              Configure and test your IMAP connection before syncing emails.
            </AlertDescription>
          </Alert>
        ) : (
          <>
            {syncStatus?.isActive && (
              <div className="space-y-3">
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">
                      Syncing: {syncStatus.currentFolder}
                    </span>
                    <span className="font-medium">{syncStatus.progress}%</span>
                  </div>
                  <Progress value={syncStatus.progress} className="h-2" />
                </div>
                <div className="text-sm text-muted-foreground">
                  {syncStatus.syncedEmails} of {syncStatus.totalEmails} emails synchronized
                </div>
              </div>
            )}

            {!syncStatus?.isActive && syncStatus?.lastSyncTime && (
              <div className="space-y-2">
                <Alert className="bg-green-50 border-green-200">
                  <CheckCircle className="text-green-600" size={16} weight="fill" />
                  <AlertDescription className="text-green-800">
                    Last sync completed {formatDistanceToNow(syncStatus.lastSyncTime, { addSuffix: true })}
                  </AlertDescription>
                </Alert>
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <div>
                    <div className="text-muted-foreground">Total Emails</div>
                    <div className="font-semibold text-lg">{syncStatus.totalEmails}</div>
                  </div>
                  <div>
                    <div className="text-muted-foreground">Last Folder</div>
                    <div className="font-semibold text-lg">{syncStatus.currentFolder}</div>
                  </div>
                </div>
              </div>
            )}

            {syncStatus?.error && (
              <Alert variant="destructive">
                <Warning size={16} />
                <AlertDescription>{syncStatus.error}</AlertDescription>
              </Alert>
            )}

            <div className="flex gap-2">
              <Button
                onClick={handleSync}
                disabled={syncStatus?.isActive}
                className="flex-1"
              >
                {syncStatus?.isActive ? (
                  <>
                    <CircleNotch className="animate-spin mr-2" size={16} />
                    Syncing...
                  </>
                ) : (
                  <>
                    <ArrowsClockwise className="mr-2" size={16} />
                    {syncStatus?.lastSyncTime ? 'Sync Again' : 'Start Sync'}
                  </>
                )}
              </Button>
            </div>

            <div className="rounded-lg bg-muted p-3 space-y-1 text-sm">
              <div className="font-semibold flex items-center gap-2">
                <Clock size={14} />
                Auto-sync (Future Feature)
              </div>
              <div className="text-muted-foreground text-xs">
                Automatic background synchronization will be available when backend infrastructure is deployed.
              </div>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  )
}
