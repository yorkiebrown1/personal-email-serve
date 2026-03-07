import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import {
  Tray,
  Star,
  PaperPlaneTilt,
  File,
  Trash,
  Archive,
  Tag,
  Gear,
  Plus,
  Funnel,
  Sparkle,
  HardDrives,
  SignOut
} from '@phosphor-icons/react';
import { Label } from '@/lib/types';
import { cn } from '@/lib/utils';

interface EmailSidebarProps {
  currentFolder: string
  currentLabelId?: string
  onFolderChange: (folder: string, labelId?: string) => void
  onComposeClick: () => void
  onSettingsClick: () => void
  labels: Label[]
  unreadCounts: Record<string, number>
  onCreateLabel: () => void
  onManageFilters: () => void
  onGenerateSamples: () => void
  onManageSmartLabels: () => void
  onMailServerClick: () => void
  onLogout?: () => void
}

export function EmailSidebar({
  currentFolder,
  currentLabelId,
  onFolderChange,
  onComposeClick,
  onSettingsClick,
  labels,
  unreadCounts,
  onCreateLabel,
  onManageFilters,
  onGenerateSamples,
  onManageSmartLabels,
  onMailServerClick,
  onLogout
}: EmailSidebarProps) {
  const mainFolders = [
    { id: 'inbox', label: 'Inbox', icon: Tray, count: unreadCounts.inbox || 0 },
    { id: 'starred', label: 'Starred', icon: Star, count: unreadCounts.starred || 0 },
    { id: 'sent', label: 'Sent', icon: PaperPlaneTilt, count: 0 },
    { id: 'drafts', label: 'Drafts', icon: File, count: unreadCounts.drafts || 0 },
    { id: 'archive', label: 'Archive', icon: Archive, count: 0 },
    { id: 'trash', label: 'Trash', icon: Trash, count: 0 }
  ];

  return (
    <div className="flex h-full w-64 flex-col border-r bg-card">
      <div className="flex items-center gap-2 border-b p-4">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <Tray size={20} weight="bold" />
          </div>
          <h1 className="font-['Outfit'] text-xl font-bold tracking-tight">MailForge</h1>
        </div>
      </div>

      <div className="p-4">
        <Button 
          onClick={onComposeClick}
          className="w-full gap-2 bg-accent text-accent-foreground hover:bg-accent/90"
          size="lg"
        >
          <Plus size={20} weight="bold" />
          Compose
        </Button>
      </div>

      <ScrollArea className="flex-1 px-2">
        <div className="space-y-1">
          {mainFolders.map((folder) => {
            const Icon = folder.icon;
            const isActive = currentFolder === folder.id && !currentLabelId;
            
            return (
              <Button
                key={folder.id}
                variant="ghost"
                className={cn(
                  'w-full justify-start gap-3 px-3',
                  isActive && 'bg-secondary font-semibold'
                )}
                onClick={() => onFolderChange(folder.id)}
              >
                <Icon size={20} weight={isActive ? 'fill' : 'regular'} />
                <span className="flex-1 text-left">{folder.label}</span>
                {folder.count > 0 && (
                  <Badge variant="secondary" className="ml-auto">
                    {folder.count}
                  </Badge>
                )}
              </Button>
            );
          })}
        </div>

        <Separator className="my-4" />

        <div className="space-y-1">
          <div className="flex items-center justify-between px-3 py-2">
            <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Labels
            </span>
            <Button
              variant="ghost"
              size="icon"
              className="h-6 w-6"
              onClick={onCreateLabel}
            >
              <Plus size={16} />
            </Button>
          </div>

          {labels.length === 0 ? (
            <div className="px-3 py-4 text-center text-sm text-muted-foreground">
              No labels yet
            </div>
          ) : (
            labels.map((label) => {
              const isActive = currentFolder === 'label' && currentLabelId === label.id;
              
              return (
                <Button
                  key={label.id}
                  variant="ghost"
                  className={cn(
                    'w-full justify-start gap-3 px-3',
                    isActive && 'bg-secondary font-semibold'
                  )}
                  onClick={() => onFolderChange('label', label.id)}
                >
                  {label.isSmart ? (
                    <Sparkle size={20} weight={isActive ? 'fill' : 'regular'} />
                  ) : (
                    <Tag size={20} weight={isActive ? 'fill' : 'regular'} />
                  )}
                  <div
                    className="h-3 w-3 rounded-full"
                    style={{ backgroundColor: label.color }}
                  />
                  <span className="flex-1 text-left truncate">{label.name}</span>
                  {unreadCounts[`label-${label.id}`] > 0 && (
                    <Badge variant="secondary">
                      {unreadCounts[`label-${label.id}`]}
                    </Badge>
                  )}
                </Button>
              );
            })
          )}
        </div>
      </ScrollArea>

      <div className="border-t p-2 space-y-1">
        <Button
          variant="ghost"
          className="w-full justify-start gap-3 px-3 text-accent hover:text-accent hover:bg-accent/10"
          onClick={onManageSmartLabels}
          size="sm"
        >
          <Sparkle size={18} weight="fill" />
          <span className="text-xs font-medium">AI Smart Labels</span>
        </Button>
        <Button
          variant="ghost"
          className="w-full justify-start gap-3 px-3 text-muted-foreground hover:text-foreground"
          onClick={onMailServerClick}
          size="sm"
        >
          <HardDrives size={18} />
          <span className="text-xs">Mail Server</span>
        </Button>
        <Button
          variant="ghost"
          className="w-full justify-start gap-3 px-3 text-muted-foreground hover:text-foreground"
          onClick={onGenerateSamples}
          size="sm"
        >
          <Sparkle size={18} />
          <span className="text-xs">Generate Test Emails</span>
        </Button>
        <Button
          variant="ghost"
          className="w-full justify-start gap-3 px-3"
          onClick={onManageFilters}
        >
          <Funnel size={20} />
          Filters & Rules
        </Button>
        <Button
          variant="ghost"
          className="w-full justify-start gap-3 px-3"
          onClick={onSettingsClick}
        >
          <Gear size={20} />
          Settings
        </Button>
        {onLogout && (
          <Button
            variant="ghost"
            className="w-full justify-start gap-3 px-3 text-red-600 hover:text-red-700 hover:bg-red-50"
            onClick={onLogout}
          >
            <SignOut size={20} />
            Logout
          </Button>
        )}
      </div>
    </div>
  );
}
