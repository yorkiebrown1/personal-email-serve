import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import {
  ArrowLeft,
  ArrowBendUpLeft,
  ArrowBendUpRight,
  Archive,
  Trash,
  Star,
  DotsThree,
  Paperclip
} from '@phosphor-icons/react';
import { Email, Label } from '@/lib/types';
import { getInitials, formatTimestamp } from '@/lib/email-utils';
import { cn } from '@/lib/utils';

interface EmailReaderProps {
  email: Email
  labels: Label[]
  onBack: () => void
  onReply: () => void
  onForward: () => void
  onArchive: () => void
  onDelete: () => void
  onStarToggle: () => void
}

export function EmailReader({
  email,
  labels,
  onBack,
  onReply,
  onForward,
  onArchive,
  onDelete,
  onStarToggle
}: EmailReaderProps) {
  const emailLabels = labels.filter((label) => email.labels.includes(label.id));

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-2 border-b p-4">
        <Button variant="ghost" size="icon" onClick={onBack}>
          <ArrowLeft size={20} />
        </Button>

        <div className="flex flex-1 gap-2">
          <Button variant="ghost" size="icon" onClick={onArchive}>
            <Archive size={20} />
          </Button>
          <Button variant="ghost" size="icon" onClick={onDelete}>
            <Trash size={20} />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={onStarToggle}
            className={cn(email.starred && 'text-accent')}
          >
            <Star size={20} weight={email.starred ? 'fill' : 'regular'} />
          </Button>
        </div>

        <Button variant="ghost" size="icon">
          <DotsThree size={20} weight="bold" />
        </Button>
      </div>

      <ScrollArea className="flex-1">
        <div className="mx-auto max-w-4xl px-6 py-8">
          <h1 className="text-2xl font-bold">{email.subject}</h1>

          {emailLabels.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-2">
              {emailLabels.map((label) => (
                <Badge
                  key={label.id}
                  variant="outline"
                  className="gap-2"
                >
                  <div
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: label.color }}
                  />
                  {label.name}
                </Badge>
              ))}
            </div>
          )}

          <div className="mt-6 flex items-start gap-4">
            <Avatar className="h-12 w-12 border">
              <AvatarFallback className="bg-primary/10 text-base font-medium text-primary">
                {getInitials(email.from.name)}
              </AvatarFallback>
            </Avatar>

            <div className="flex-1">
              <div className="flex items-start justify-between">
                <div>
                  <div className="font-semibold">{email.from.name}</div>
                  <div className="text-sm text-muted-foreground">{email.from.email}</div>
                </div>
                <div className="text-sm text-muted-foreground">
                  {formatTimestamp(email.timestamp)}
                </div>
              </div>

              <div className="mt-1 text-sm text-muted-foreground">
                to {email.to?.join(', ') || ''}
              </div>

              {email.cc && email.cc.length > 0 && (
                <div className="mt-1 text-sm text-muted-foreground">
                  cc {email.cc.join(', ')}
                </div>
              )}
            </div>
          </div>

          {email.hasAttachments && email.attachments && (
            <div className="mt-6">
              <div className="text-sm font-medium">
                {email.attachments.length} Attachment{email.attachments.length > 1 ? 's' : ''}
              </div>
              <div className="mt-2 flex flex-wrap gap-2">
                {email.attachments.map((attachment) => (
                  <div
                    key={attachment.id}
                    className="flex items-center gap-2 rounded-lg border bg-secondary/50 px-3 py-2"
                  >
                    <Paperclip size={16} />
                    <div>
                      <div className="text-sm font-medium">{attachment.name}</div>
                      <div className="text-xs text-muted-foreground">
                        {(attachment.size / 1024).toFixed(1)} KB
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <Separator className="my-6" />

          <div
            className="prose prose-sm max-w-none"
            style={{ lineHeight: '1.6' }}
            dangerouslySetInnerHTML={{ __html: email.body }}
          />

          <Separator className="my-8" />

          <div className="flex gap-3">
            <Button onClick={onReply} className="gap-2">
              <ArrowBendUpLeft size={18} />
              Reply
            </Button>
            <Button variant="outline" onClick={onForward} className="gap-2">
              <ArrowBendUpRight size={18} />
              Forward
            </Button>
          </div>
        </div>
      </ScrollArea>
    </div>
  );
}
