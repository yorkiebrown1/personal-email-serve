import { useState } from 'react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Badge } from '@/components/ui/badge'
import { Clock, Trash, PencilSimple, PaperPlaneTilt, X } from '@phosphor-icons/react'
import { ScheduledEmail } from '@/lib/types'
import { format } from 'date-fns'
import { toast } from 'sonner'

interface ScheduledEmailsManagerProps {
  open: boolean
  onClose: () => void
  scheduledEmails: ScheduledEmail[]
  onEditScheduled: (email: ScheduledEmail) => void
  onCancelScheduled: (id: string) => void
  onSendNow: (id: string) => void
}

export function ScheduledEmailsManager({
  open,
  onClose,
  scheduledEmails,
  onEditScheduled,
  onCancelScheduled,
  onSendNow,
}: ScheduledEmailsManagerProps) {
  const pendingEmails = scheduledEmails.filter(e => e.status === 'pending')
  const sentEmails = scheduledEmails.filter(e => e.status === 'sent')
  const failedEmails = scheduledEmails.filter(e => e.status === 'failed')

  const handleCancel = (id: string, subject: string) => {
    if (confirm(`Cancel scheduled email: "${subject}"?`)) {
      onCancelScheduled(id)
      toast.success('Scheduled email cancelled')
    }
  }

  const handleSendNow = (id: string, subject: string) => {
    if (confirm(`Send "${subject}" immediately?`)) {
      onSendNow(id)
      toast.success('Email sent')
    }
  }

  const getStatusBadge = (status: ScheduledEmail['status']) => {
    switch (status) {
      case 'pending':
        return <Badge variant="secondary">Pending</Badge>
      case 'sent':
        return <Badge variant="default" className="bg-green-600">Sent</Badge>
      case 'cancelled':
        return <Badge variant="outline">Cancelled</Badge>
      case 'failed':
        return <Badge variant="destructive">Failed</Badge>
    }
  }

  const EmailCard = ({ email }: { email: ScheduledEmail }) => (
    <div className="p-4 border rounded-lg space-y-2 hover:bg-muted/50 transition-colors">
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <h4 className="font-medium">{email.subject || '(No Subject)'}</h4>
          <p className="text-sm text-muted-foreground mt-1">
            To: {email.to.join(', ')}
          </p>
        </div>
        {getStatusBadge(email.status)}
      </div>
      
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Clock className="h-4 w-4" />
        <span>
          {email.status === 'pending' ? 'Scheduled for: ' : 'Was scheduled for: '}
          {format(new Date(email.scheduledFor), 'PPp')}
        </span>
        <span className="text-xs">({email.timezone})</span>
      </div>

      {email.status === 'pending' && (
        <div className="flex gap-2 pt-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => onEditScheduled(email)}
          >
            <PencilSimple className="h-4 w-4 mr-1" />
            Edit
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => handleSendNow(email.id, email.subject)}
          >
            <PaperPlaneTilt className="h-4 w-4 mr-1" />
            Send Now
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => handleCancel(email.id, email.subject)}
          >
            <X className="h-4 w-4 mr-1" />
            Cancel
          </Button>
        </div>
      )}
    </div>
  )

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-3xl max-h-[90vh]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Clock className="h-5 w-5" />
            Scheduled Emails
          </DialogTitle>
          <DialogDescription>
            View and manage your scheduled emails
          </DialogDescription>
        </DialogHeader>

        <ScrollArea className="h-[600px] pr-4">
          {pendingEmails.length === 0 && sentEmails.length === 0 && failedEmails.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center py-12">
              <Clock className="h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold mb-2">No Scheduled Emails</h3>
              <p className="text-sm text-muted-foreground max-w-sm">
                When you schedule emails to send later, they'll appear here
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              {pendingEmails.length > 0 && (
                <div>
                  <h3 className="font-semibold mb-3 flex items-center gap-2">
                    Pending
                    <Badge variant="secondary">{pendingEmails.length}</Badge>
                  </h3>
                  <div className="space-y-2">
                    {pendingEmails.map((email) => (
                      <EmailCard key={email.id} email={email} />
                    ))}
                  </div>
                </div>
              )}

              {sentEmails.length > 0 && (
                <div>
                  <h3 className="font-semibold mb-3 flex items-center gap-2">
                    Sent
                    <Badge variant="outline">{sentEmails.length}</Badge>
                  </h3>
                  <div className="space-y-2">
                    {sentEmails.map((email) => (
                      <EmailCard key={email.id} email={email} />
                    ))}
                  </div>
                </div>
              )}

              {failedEmails.length > 0 && (
                <div>
                  <h3 className="font-semibold mb-3 flex items-center gap-2">
                    Failed
                    <Badge variant="destructive">{failedEmails.length}</Badge>
                  </h3>
                  <div className="space-y-2">
                    {failedEmails.map((email) => (
                      <EmailCard key={email.id} email={email} />
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </ScrollArea>
      </DialogContent>
    </Dialog>
  )
}
