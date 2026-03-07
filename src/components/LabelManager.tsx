import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label as UILabel } from '@/components/ui/label';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Label } from '@/lib/types';
import { Trash, Plus } from '@phosphor-icons/react';
import { toast } from 'sonner';

interface LabelManagerProps {
  open: boolean
  onClose: () => void
  labels: Label[]
  onCreateLabel: (name: string, color: string) => void
  onDeleteLabel: (id: string) => void
}

const PRESET_COLORS = [
  '#EF4444', '#F97316', '#F59E0B', '#EAB308', '#84CC16',
  '#22C55E', '#10B981', '#14B8A6', '#06B6D4', '#0EA5E9',
  '#3B82F6', '#6366F1', '#8B5CF6', '#A855F7', '#D946EF',
  '#EC4899', '#F43F5E'
];

export function LabelManager({
  open,
  onClose,
  labels,
  onCreateLabel,
  onDeleteLabel
}: LabelManagerProps) {
  const [newLabelName, setNewLabelName] = useState('');
  const [selectedColor, setSelectedColor] = useState(PRESET_COLORS[0]);

  const handleCreate = () => {
    if (!newLabelName.trim()) {
      toast.error('Please enter a label name');
      return;
    }

    if (labels.some(l => l.name.toLowerCase() === newLabelName.toLowerCase())) {
      toast.error('A label with this name already exists');
      return;
    }

    onCreateLabel(newLabelName.trim(), selectedColor);
    setNewLabelName('');
    setSelectedColor(PRESET_COLORS[0]);
    toast.success('Label created');
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Manage Labels</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-3">
            <UILabel htmlFor="label-name">Create new label</UILabel>
            <Input
              id="label-name"
              placeholder="Label name"
              value={newLabelName}
              onChange={(e) => setNewLabelName(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleCreate()}
            />

            <div className="space-y-2">
              <UILabel>Color</UILabel>
              <div className="flex flex-wrap gap-2">
                {PRESET_COLORS.map((color) => (
                  <button
                    key={color}
                    className="h-8 w-8 rounded-full border-2 transition-transform hover:scale-110"
                    style={{
                      backgroundColor: color,
                      borderColor: selectedColor === color ? '#000' : 'transparent'
                    }}
                    onClick={() => setSelectedColor(color)}
                  />
                ))}
              </div>
            </div>

            <Button onClick={handleCreate} className="w-full gap-2">
              <Plus size={18} weight="bold" />
              Create Label
            </Button>
          </div>

          <div className="space-y-2">
            <UILabel>Your labels</UILabel>
            <ScrollArea className="h-[200px] rounded-md border p-2">
              {labels.length === 0 ? (
                <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
                  No labels yet
                </div>
              ) : (
                <div className="space-y-1">
                  {labels.map((label) => (
                    <div
                      key={label.id}
                      className="flex items-center justify-between rounded-md p-2 hover:bg-secondary"
                    >
                      <div className="flex items-center gap-2">
                        <div
                          className="h-4 w-4 rounded-full"
                          style={{ backgroundColor: label.color }}
                        />
                        <span className="text-sm">{label.name}</span>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        onClick={() => {
                          onDeleteLabel(label.id);
                          toast.success('Label deleted');
                        }}
                      >
                        <Trash size={16} />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </ScrollArea>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
