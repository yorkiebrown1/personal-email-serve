import { useState } from 'react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Separator } from '@/components/ui/separator'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Badge } from '@/components/ui/badge'
import { Plus, Trash, Funnel, X, Check } from '@phosphor-icons/react'
import { EmailFilter, FilterCondition, FilterAction, Label as EmailLabel } from '@/lib/types'
import { toast } from 'sonner'

interface FilterManagerProps {
  open: boolean
  onClose: () => void
  filters: EmailFilter[]
  labels: EmailLabel[]
  onCreateFilter: (filter: Omit<EmailFilter, 'id' | 'createdAt' | 'lastModified'>) => void
  onUpdateFilter: (id: string, filter: Partial<EmailFilter>) => void
  onDeleteFilter: (id: string) => void
  onToggleFilter: (id: string, enabled: boolean) => void
}

export function FilterManager({
  open,
  onClose,
  filters,
  labels,
  onCreateFilter,
  onUpdateFilter,
  onDeleteFilter,
  onToggleFilter,
}: FilterManagerProps) {
  const [editingFilterId, setEditingFilterId] = useState<string | null>(null)
  const [isCreating, setIsCreating] = useState(false)

  const handleCreateNew = () => {
    setIsCreating(true)
    setEditingFilterId(null)
  }

  const handleEditFilter = (id: string) => {
    setEditingFilterId(id)
    setIsCreating(false)
  }

  const handleCancelEdit = () => {
    setEditingFilterId(null)
    setIsCreating(false)
  }

  const handleDeleteFilter = (id: string) => {
    onDeleteFilter(id)
    toast.success('Filter deleted')
  }

  const editingFilter = editingFilterId ? filters.find(f => f.id === editingFilterId) : null

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] p-0">
        <DialogHeader className="px-6 pt-6">
          <DialogTitle className="flex items-center gap-2">
            <Funnel className="h-5 w-5" />
            Filters & Rules
          </DialogTitle>
          <DialogDescription>
            Create custom filters to automatically organize incoming emails
          </DialogDescription>
        </DialogHeader>

        <div className="flex h-[600px]">
          <div className="w-80 border-r border-border bg-muted/20">
            <div className="p-4 border-b border-border">
              <Button onClick={handleCreateNew} className="w-full" size="sm">
                <Plus className="h-4 w-4 mr-2" />
                Create New Filter
              </Button>
            </div>

            <ScrollArea className="h-[calc(600px-73px)]">
              <div className="p-2">
                {filters.length === 0 ? (
                  <div className="p-8 text-center text-sm text-muted-foreground">
                    No filters yet. Create your first filter to automatically organize emails.
                  </div>
                ) : (
                  <div className="space-y-1">
                    {filters.map((filter) => (
                      <div
                        key={filter.id}
                        className={`p-3 rounded-lg border cursor-pointer transition-colors ${
                          editingFilterId === filter.id
                            ? 'bg-primary/10 border-primary'
                            : 'bg-card border-border hover:bg-muted/50'
                        }`}
                        onClick={() => handleEditFilter(filter.id)}
                      >
                        <div className="flex items-start justify-between gap-2 mb-2">
                          <div className="font-medium text-sm truncate flex-1">{filter.name}</div>
                          <Switch
                            checked={filter.enabled}
                            onCheckedChange={(enabled) => {
                              onToggleFilter(filter.id, enabled)
                              toast.success(enabled ? 'Filter enabled' : 'Filter disabled')
                            }}
                            onClick={(e) => e.stopPropagation()}
                          />
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {filter.conditions.length} condition{filter.conditions.length !== 1 ? 's' : ''} · {filter.actions.length} action{filter.actions.length !== 1 ? 's' : ''}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </ScrollArea>
          </div>

          <div className="flex-1">
            {isCreating || editingFilter ? (
              <FilterEditor
                filter={editingFilter}
                labels={labels}
                onSave={(filterData) => {
                  if (editingFilter) {
                    onUpdateFilter(editingFilter.id, filterData)
                    toast.success('Filter updated')
                  } else {
                    onCreateFilter(filterData)
                    toast.success('Filter created')
                  }
                  handleCancelEdit()
                }}
                onCancel={handleCancelEdit}
                onDelete={editingFilter ? () => handleDeleteFilter(editingFilter.id) : undefined}
              />
            ) : (
              <div className="flex items-center justify-center h-full text-center p-8">
                <div className="max-w-md">
                  <Funnel className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                  <h3 className="font-semibold mb-2">No filter selected</h3>
                  <p className="text-sm text-muted-foreground">
                    Select a filter from the list to edit it, or create a new filter to get started.
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}

interface FilterEditorProps {
  filter?: EmailFilter | null
  labels: EmailLabel[]
  onSave: (filter: Omit<EmailFilter, 'id' | 'createdAt' | 'lastModified'>) => void
  onCancel: () => void
  onDelete?: () => void
}

function FilterEditor({ filter, labels, onSave, onCancel, onDelete }: FilterEditorProps) {
  const [name, setName] = useState(filter?.name || '')
  const [enabled, setEnabled] = useState(filter?.enabled ?? true)
  const [matchAll, setMatchAll] = useState(filter?.matchAll ?? true)
  const [priority, setPriority] = useState(filter?.priority ?? 0)
  const [conditions, setConditions] = useState<FilterCondition[]>(
    filter?.conditions || [
      {
        id: `condition-${Date.now()}`,
        type: 'from',
        matchType: 'contains',
        value: '',
      },
    ]
  )
  const [actions, setActions] = useState<FilterAction[]>(
    filter?.actions || [{ type: 'markAsRead' }]
  )

  const handleAddCondition = () => {
    setConditions([
      ...conditions,
      {
        id: `condition-${Date.now()}`,
        type: 'from',
        matchType: 'contains',
        value: '',
      },
    ])
  }

  const handleRemoveCondition = (id: string) => {
    setConditions(conditions.filter((c) => c.id !== id))
  }

  const handleUpdateCondition = (id: string, updates: Partial<FilterCondition>) => {
    setConditions(conditions.map((c) => (c.id === id ? { ...c, ...updates } : c)))
  }

  const handleAddAction = () => {
    setActions([...actions, { type: 'markAsRead' }])
  }

  const handleRemoveAction = (index: number) => {
    setActions(actions.filter((_, i) => i !== index))
  }

  const handleUpdateAction = (index: number, updates: Partial<FilterAction>) => {
    setActions(actions.map((a, i) => (i === index ? { ...a, ...updates } : a)))
  }

  const handleSave = () => {
    if (!name.trim()) {
      toast.error('Please enter a filter name')
      return
    }

    if (conditions.some((c) => !c.value.trim() && c.type !== 'hasAttachment')) {
      toast.error('Please fill in all condition values')
      return
    }

    onSave({
      name: name.trim(),
      enabled,
      matchAll,
      conditions,
      actions,
      priority,
    })
  }

  return (
    <ScrollArea className="h-full">
      <div className="p-6 space-y-6">
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="filter-name">Filter Name</Label>
            <Input
              id="filter-name"
              placeholder="e.g., Auto-archive newsletters"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>

          <div className="flex items-center justify-between">
            <Label htmlFor="filter-enabled">Filter Enabled</Label>
            <Switch id="filter-enabled" checked={enabled} onCheckedChange={setEnabled} />
          </div>
        </div>

        <Separator />

        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h4 className="font-semibold text-sm">Conditions</h4>
              <p className="text-xs text-muted-foreground">
                When emails match {matchAll ? 'all' : 'any'} of these conditions
              </p>
            </div>
            <Select
              value={matchAll ? 'all' : 'any'}
              onValueChange={(value) => setMatchAll(value === 'all')}
            >
              <SelectTrigger className="w-24 h-8">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All</SelectItem>
                <SelectItem value="any">Any</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-3">
            {conditions.map((condition, index) => (
              <div key={condition.id} className="flex gap-2 items-start">
                <div className="flex-1 space-y-2">
                  <div className="flex gap-2">
                    <Select
                      value={condition.type}
                      onValueChange={(value) =>
                        handleUpdateCondition(condition.id, {
                          type: value as FilterCondition['type'],
                        })
                      }
                    >
                      <SelectTrigger className="w-36">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="from">From</SelectItem>
                        <SelectItem value="to">To</SelectItem>
                        <SelectItem value="subject">Subject</SelectItem>
                        <SelectItem value="body">Body</SelectItem>
                        <SelectItem value="hasAttachment">Has Attachment</SelectItem>
                      </SelectContent>
                    </Select>

                    {condition.type !== 'hasAttachment' && (
                      <>
                        <Select
                          value={condition.matchType}
                          onValueChange={(value) =>
                            handleUpdateCondition(condition.id, {
                              matchType: value as FilterCondition['matchType'],
                            })
                          }
                        >
                          <SelectTrigger className="w-36">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="contains">Contains</SelectItem>
                            <SelectItem value="equals">Equals</SelectItem>
                            <SelectItem value="startsWith">Starts with</SelectItem>
                            <SelectItem value="endsWith">Ends with</SelectItem>
                            <SelectItem value="notContains">Not contains</SelectItem>
                          </SelectContent>
                        </Select>

                        <Input
                          placeholder="Value..."
                          value={condition.value}
                          onChange={(e) =>
                            handleUpdateCondition(condition.id, { value: e.target.value })
                          }
                          className="flex-1"
                        />
                      </>
                    )}
                  </div>
                </div>

                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => handleRemoveCondition(condition.id)}
                  disabled={conditions.length === 1}
                  className="mt-0"
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            ))}
          </div>

          <Button variant="outline" size="sm" onClick={handleAddCondition} className="w-full">
            <Plus className="h-4 w-4 mr-2" />
            Add Condition
          </Button>
        </div>

        <Separator />

        <div className="space-y-4">
          <div>
            <h4 className="font-semibold text-sm">Actions</h4>
            <p className="text-xs text-muted-foreground">Perform these actions on matching emails</p>
          </div>

          <div className="space-y-3">
            {actions.map((action, index) => (
              <div key={index} className="flex gap-2 items-start">
                <div className="flex-1 flex gap-2">
                  <Select
                    value={action.type}
                    onValueChange={(value) =>
                      handleUpdateAction(index, {
                        type: value as FilterAction['type'],
                        value: undefined,
                      })
                    }
                  >
                    <SelectTrigger className="w-48">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="markAsRead">Mark as read</SelectItem>
                      <SelectItem value="star">Star it</SelectItem>
                      <SelectItem value="markAsImportant">Mark as important</SelectItem>
                      <SelectItem value="archive">Archive</SelectItem>
                      <SelectItem value="delete">Move to trash</SelectItem>
                      <SelectItem value="addLabel">Apply label</SelectItem>
                    </SelectContent>
                  </Select>

                  {action.type === 'addLabel' && (
                    <Select
                      value={action.value || ''}
                      onValueChange={(value) => handleUpdateAction(index, { value })}
                    >
                      <SelectTrigger className="flex-1">
                        <SelectValue placeholder="Select label..." />
                      </SelectTrigger>
                      <SelectContent>
                        {labels.map((label) => (
                          <SelectItem key={label.id} value={label.id}>
                            <div className="flex items-center gap-2">
                              <div
                                className="w-3 h-3 rounded-full"
                                style={{ backgroundColor: label.color }}
                              />
                              {label.name}
                            </div>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                </div>

                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => handleRemoveAction(index)}
                  disabled={actions.length === 1}
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            ))}
          </div>

          <Button variant="outline" size="sm" onClick={handleAddAction} className="w-full">
            <Plus className="h-4 w-4 mr-2" />
            Add Action
          </Button>
        </div>

        <Separator />

        <div className="flex gap-3 pt-4">
          <Button onClick={handleSave} className="flex-1">
            <Check className="h-4 w-4 mr-2" />
            {filter ? 'Update Filter' : 'Create Filter'}
          </Button>
          <Button variant="outline" onClick={onCancel} className="flex-1">
            Cancel
          </Button>
          {onDelete && (
            <Button variant="destructive" size="icon" onClick={onDelete}>
              <Trash className="h-4 w-4" />
            </Button>
          )}
        </div>
      </div>
    </ScrollArea>
  )
}
