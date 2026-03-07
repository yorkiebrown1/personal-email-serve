import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Checkbox } from '@/components/ui/checkbox';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';
import { EmailListItem } from './EmailListItem';
import { Email, Label } from '@/lib/types';
import {
  MagnifyingGlass,
  DotsThree,
  Archive,
  Trash,
  EnvelopeOpen,
  Envelope,
  Tag
} from '@phosphor-icons/react';

interface EmailListViewProps {
  emails: Email[]
  selectedIds: string[]
  onSelectEmail: (id: string) => void
  onSelectAll: (checked: boolean) => void
  onOpenEmail: (id: string) => void
  onStarToggle: (id: string) => void
  onBulkAction: (action: 'archive' | 'delete' | 'markRead' | 'markUnread' | 'label') => void
  searchQuery: string
  onSearchChange: (query: string) => void
  folderName: string
  labels?: Label[]
  onRefresh?: () => void
  onMarkAllAsRead?: () => void
}

export function EmailListView({
  emails,
  selectedIds,
  onSelectEmail,
  onSelectAll,
  onOpenEmail,
  onStarToggle,
  onBulkAction,
  searchQuery,
  onSearchChange,
  folderName,
  labels,
  onRefresh,
  onMarkAllAsRead
}: EmailListViewProps) {
  const [showCheckboxes] = useState(selectedIds.length > 0);
  const allSelected = emails.length > 0 && selectedIds.length === emails.length;

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-3 border-b p-4">
        {selectedIds.length > 0 ? (
          <>
            <Checkbox
              checked={allSelected}
              onCheckedChange={onSelectAll}
            />
            <span className="text-sm text-muted-foreground">
              {selectedIds.length} selected
            </span>
            <div className="flex flex-1 gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onBulkAction('archive')}
              >
                <Archive size={18} />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onBulkAction('delete')}
              >
                <Trash size={18} />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onBulkAction('markRead')}
              >
                <EnvelopeOpen size={18} />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onBulkAction('markUnread')}
              >
                <Envelope size={18} />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onBulkAction('label')}
              >
                <Tag size={18} />
              </Button>
            </div>
          </>
        ) : (
          <>
            <div className="relative flex-1">
              <MagnifyingGlass
                size={20}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
              />
              <Input
                placeholder="Search emails..."
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                className="pl-10"
              />
            </div>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon">
                  <DotsThree size={20} weight="bold" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={() => onSelectAll(true)}>
                  Select all
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => onMarkAllAsRead?.()}>
                  Mark all as read
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => onRefresh?.()}>
                  Refresh
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </>
        )}
      </div>

      <div className="border-b px-4 py-3">
        <h2 className="text-xl font-semibold capitalize">{folderName}</h2>
      </div>

      <ScrollArea className="flex-1">
        {emails.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <div className="rounded-full bg-secondary p-6">
              <Envelope size={48} className="text-muted-foreground" />
            </div>
            <h3 className="mt-4 text-lg font-semibold">No emails found</h3>
            <p className="mt-2 text-sm text-muted-foreground">
              {searchQuery
                ? 'Try adjusting your search query'
                : `Your ${folderName} is empty`}
            </p>
          </div>
        ) : (
          emails.map((email) => (
            <EmailListItem
              key={email.id}
              email={email}
              selected={selectedIds.includes(email.id)}
              onSelect={onSelectEmail}
              onClick={onOpenEmail}
              onStarToggle={onStarToggle}
              showCheckbox={showCheckboxes}
              labels={labels}
            />
          ))
        )}
      </ScrollArea>
    </div>
  );
}
