import { useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { Progress } from '@/components/ui/progress';
import { Sparkle, Plus, Trash, MagicWand } from '@phosphor-icons/react';
import { SmartLabelConfig, Email } from '@/lib/types';
import { toast } from 'sonner';
import { categorizeBulkEmails, applyAICategorization } from '@/lib/ai-categorization';
import { Label as LabelType } from '@/lib/types';

interface SmartLabelManagerProps {
  open: boolean
  onClose: () => void
  smartLabels: SmartLabelConfig[]
  onUpdateSmartLabel: (id: string, updates: Partial<SmartLabelConfig>) => void
  onDeleteSmartLabel: (id: string) => void
  onCreateSmartLabel: (label: Omit<SmartLabelConfig, 'id' | 'createdAt' | 'lastModified'>) => void
  emails: Email[]
  labels: LabelType[]
  onUpdateEmails: (updater: (emails: Email[]) => Email[]) => void
}

export function SmartLabelManager({
  open,
  onClose,
  smartLabels,
  onUpdateSmartLabel,
  onDeleteSmartLabel,
  onCreateSmartLabel,
  emails,
  labels,
  onUpdateEmails
}: SmartLabelManagerProps) {
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [newLabel, setNewLabel] = useState({
    name: '',
    description: '',
    color: 'oklch(0.65 0.15 280)',
    keywords: ''
  });
  const [showAddForm, setShowAddForm] = useState(false);

  const handleCategorizeAll = async () => {
    const inboxEmails = emails.filter(e => e.folder === 'inbox' && !e.aiCategory);
    
    if (inboxEmails.length === 0) {
      toast.info('No uncategorized emails found');
      return;
    }

    setIsProcessing(true);
    setProgress(0);

    try {
      toast.info(`Analyzing ${inboxEmails.length} emails...`);
      
      const categorizations = await categorizeBulkEmails(inboxEmails, (processed, total) => {
        setProgress((processed / total) * 100);
      });

      onUpdateEmails((currentEmails) => {
        return currentEmails.map(email => {
          const categorization = categorizations.get(email.id);
          if (categorization) {
            return applyAICategorization(email, categorization, smartLabels, labels);
          }
          return email;
        });
      });

      toast.success(`Successfully categorized ${inboxEmails.length} emails!`);
    } catch (error) {
      console.error('Categorization error:', error);
      toast.error('Failed to categorize emails');
    } finally {
      setIsProcessing(false);
      setProgress(0);
    }
  };

  const handleToggleSmartLabel = (id: string, enabled: boolean) => {
    onUpdateSmartLabel(id, { enabled, lastModified: Date.now() });
  };

  const handleToggleAutoApply = (id: string, autoApply: boolean) => {
    onUpdateSmartLabel(id, { autoApply, lastModified: Date.now() });
  };

  const handleCreateLabel = () => {
    if (!newLabel.name.trim()) {
      toast.error('Label name is required');
      return;
    }

    const keywords = newLabel.keywords
      .split(',')
      .map(k => k.trim())
      .filter(k => k.length > 0);

    onCreateSmartLabel({
      name: newLabel.name.trim(),
      description: newLabel.description.trim(),
      color: newLabel.color,
      enabled: true,
      autoApply: true,
      keywords: keywords.length > 0 ? keywords : undefined
    });

    setNewLabel({
      name: '',
      description: '',
      color: 'oklch(0.65 0.15 280)',
      keywords: ''
    });
    setShowAddForm(false);
    toast.success('Smart label created!');
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[85vh]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkle size={24} weight="fill" className="text-accent" />
            AI Smart Labels
          </DialogTitle>
          <DialogDescription>
            Let AI automatically categorize and organize your emails with smart labels
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          <div className="flex items-center justify-between gap-4 rounded-lg border bg-muted/30 p-4">
            <div className="flex-1">
              <h3 className="font-semibold">Categorize All Emails</h3>
              <p className="text-sm text-muted-foreground">
                AI will analyze and categorize all uncategorized emails in your inbox
              </p>
            </div>
            <Button
              onClick={handleCategorizeAll}
              disabled={isProcessing}
              className="gap-2"
            >
              <MagicWand size={18} weight="bold" />
              {isProcessing ? 'Processing...' : 'Categorize Now'}
            </Button>
          </div>

          {isProcessing && (
            <div className="space-y-2">
              <Progress value={progress} className="h-2" />
              <p className="text-sm text-center text-muted-foreground">
                {Math.round(progress)}% complete
              </p>
            </div>
          )}

          <Separator />

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold">Smart Labels</h3>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowAddForm(!showAddForm)}
                className="gap-2"
              >
                <Plus size={16} weight="bold" />
                Add Label
              </Button>
            </div>

            {showAddForm && (
              <div className="space-y-3 rounded-lg border p-4 bg-muted/20">
                <div className="space-y-2">
                  <Label htmlFor="label-name">Label Name</Label>
                  <Input
                    id="label-name"
                    placeholder="e.g., Work, Finance, Travel"
                    value={newLabel.name}
                    onChange={(e) => setNewLabel({ ...newLabel, name: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="label-description">Description</Label>
                  <Input
                    id="label-description"
                    placeholder="What kind of emails should get this label?"
                    value={newLabel.description}
                    onChange={(e) => setNewLabel({ ...newLabel, description: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="label-keywords">Keywords (comma-separated)</Label>
                  <Input
                    id="label-keywords"
                    placeholder="e.g., invoice, receipt, payment"
                    value={newLabel.keywords}
                    onChange={(e) => setNewLabel({ ...newLabel, keywords: e.target.value })}
                  />
                </div>
                <div className="flex gap-2">
                  <Button onClick={handleCreateLabel} size="sm">Create</Button>
                  <Button onClick={() => setShowAddForm(false)} variant="ghost" size="sm">
                    Cancel
                  </Button>
                </div>
              </div>
            )}

            <ScrollArea className="h-[300px]">
              <div className="space-y-2">
                {smartLabels.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    <Sparkle size={48} className="mx-auto mb-2 opacity-50" />
                    <p>No smart labels yet</p>
                    <p className="text-sm">Create your first smart label to get started</p>
                  </div>
                ) : (
                  smartLabels.map((label) => (
                    <div
                      key={label.id}
                      className="flex items-start gap-3 rounded-lg border p-3 hover:bg-muted/50 transition-colors"
                    >
                      <div
                        className="w-3 h-3 rounded-full mt-1.5 shrink-0"
                        style={{ backgroundColor: label.color }}
                      />
                      <div className="flex-1 min-w-0 space-y-2">
                        <div>
                          <h4 className="font-medium">{label.name}</h4>
                          <p className="text-sm text-muted-foreground">{label.description}</p>
                          {label.keywords && label.keywords.length > 0 && (
                            <div className="flex flex-wrap gap-1 mt-2">
                              {label.keywords.map((keyword, i) => (
                                <Badge key={i} variant="secondary" className="text-xs">
                                  {keyword}
                                </Badge>
                              ))}
                            </div>
                          )}
                        </div>
                        <div className="flex items-center gap-4 text-sm">
                          <label className="flex items-center gap-2 cursor-pointer">
                            <Switch
                              checked={label.enabled}
                              onCheckedChange={(checked) => handleToggleSmartLabel(label.id, checked)}
                            />
                            <span className="text-xs">Enabled</span>
                          </label>
                          <label className="flex items-center gap-2 cursor-pointer">
                            <Switch
                              checked={label.autoApply}
                              onCheckedChange={(checked) => handleToggleAutoApply(label.id, checked)}
                              disabled={!label.enabled}
                            />
                            <span className="text-xs">Auto-apply</span>
                          </label>
                        </div>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          onDeleteSmartLabel(label.id);
                          toast.success('Smart label deleted');
                        }}
                      >
                        <Trash size={16} />
                      </Button>
                    </div>
                  ))
                )}
              </div>
            </ScrollArea>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
