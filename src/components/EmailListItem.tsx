import { Checkbox } from '@/components/ui/checkbox';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Star, Paperclip, Sparkle } from '@phosphor-icons/react';
import { Email, Label } from '@/lib/types';
import { getInitials, formatTimestamp } from '@/lib/email-utils';
import { cn } from '@/lib/utils';

interface EmailListItemProps {
  email: Email
  selected: boolean
  onSelect: (id: string) => void
  onClick: (id: string) => void
  onStarToggle: (id: string) => void
  showCheckbox: boolean
  labels?: Label[]
}

export function EmailListItem({
  email,
  selected,
  onSelect,
  onClick,
  onStarToggle,
  showCheckbox,
  labels
}: EmailListItemProps) {
  const handleStarClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    onStarToggle(email.id);
  };

  const handleCheckboxChange = (e: React.MouseEvent) => {
    e.stopPropagation();
  };

  return (
    <div
      className={cn(
        'group flex cursor-pointer items-center gap-3 border-b px-4 py-3 transition-colors hover:bg-secondary/50',
        !email.read && 'bg-secondary/30',
        selected && 'bg-secondary'
      )}
      onClick={() => onClick(email.id)}
    >
      {showCheckbox && (
        <div onClick={handleCheckboxChange}>
          <Checkbox
            checked={selected}
            onCheckedChange={() => onSelect(email.id)}
          />
        </div>
      )}

      <button
        onClick={handleStarClick}
        className="text-muted-foreground transition-colors hover:text-accent"
      >
        <Star
          size={20}
          weight={email.starred ? 'fill' : 'regular'}
          className={cn(email.starred && 'text-accent')}
        />
      </button>

      <Avatar className="h-10 w-10 border">
        <AvatarFallback className="bg-primary/10 text-sm font-medium text-primary">
          {getInitials(email.from.name)}
        </AvatarFallback>
      </Avatar>

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span className={cn('truncate text-sm', !email.read && 'font-semibold')}>
            {email.from.name}
          </span>
          {email.hasAttachments && (
            <Paperclip size={14} className="text-muted-foreground" />
          )}
          {email.aiCategory && email.aiConfidence && email.aiConfidence > 70 && (
            <TooltipProvider delayDuration={100}>
              <Tooltip>
                <TooltipTrigger asChild>
                  <div className="flex items-center gap-1 rounded-full bg-accent/10 px-2 py-0.5">
                    <Sparkle size={12} weight="fill" className="text-accent" />
                    <span className="text-[10px] font-medium text-accent uppercase tracking-wide">
                      {email.aiCategory}
                    </span>
                  </div>
                </TooltipTrigger>
                <TooltipContent>
                  <p className="text-xs">AI categorized ({email.aiConfidence}% confidence)</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          )}
          {email.labels && email.labels.length > 0 && labels && (
            <div className="flex gap-1">
              {email.labels.slice(0, 2).map((labelId) => {
                const label = labels.find(l => l.id === labelId);
                return label ? (
                  <Badge
                    key={labelId}
                    variant="outline"
                    className="text-xs flex items-center gap-1"
                    style={{ borderColor: label.color }}
                  >
                    {label.isSmart && <Sparkle size={10} weight="fill" />}
                    {label.name}
                  </Badge>
                ) : null;
              })}
              {email.labels.length > 2 && (
                <Badge variant="outline" className="text-xs">
                  +{email.labels.length - 2}
                </Badge>
              )}
            </div>
          )}
        </div>
        <div className={cn('truncate text-sm', !email.read && 'font-semibold')}>
          {email.subject}
        </div>
        <div className="truncate text-sm text-muted-foreground">
          {email.snippet}
        </div>
      </div>

      <div className="flex flex-col items-end gap-1">
        <span className="whitespace-nowrap text-xs text-muted-foreground">
          {formatTimestamp(email.timestamp)}
        </span>
        {!email.read && (
          <div className="h-2 w-2 rounded-full bg-primary" />
        )}
      </div>
    </div>
  );
}
