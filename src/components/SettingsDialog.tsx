import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import { EmailSettings } from '@/lib/types'

interface SettingsDialogProps {
  open: boolean
  onClose: () => void
  settings: EmailSettings
  onSettingsChange: (settings: EmailSettings) => void
}

export function SettingsDialog({
  open,
  onClose,
  settings,
  onSettingsChange
}: SettingsDialogProps) {
  const updateSettings = (updates: Partial<EmailSettings>) => {
    onSettingsChange({ ...settings, ...updates })
  }

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh]">
        <DialogHeader>
          <DialogTitle>Settings</DialogTitle>
        </DialogHeader>

        <Tabs defaultValue="general" className="h-full">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="general">General</TabsTrigger>
            <TabsTrigger value="signature">Signature</TabsTrigger>
            <TabsTrigger value="vacation">Vacation</TabsTrigger>
            <TabsTrigger value="display">Display</TabsTrigger>
          </TabsList>

          <ScrollArea className="h-[500px] pr-4">
            <TabsContent value="general" className="space-y-6 pt-4">
              <div className="space-y-4">
                <h3 className="text-lg font-semibold">Reading</h3>
                
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label>Conversation view</Label>
                    <div className="text-sm text-muted-foreground">
                      Group emails in conversations
                    </div>
                  </div>
                  <Switch
                    checked={settings.conversationView || false}
                    onCheckedChange={(checked) =>
                      updateSettings({ conversationView: checked })
                    }
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label>Reading pane</Label>
                    <div className="text-sm text-muted-foreground">
                      Show email preview beside list
                    </div>
                  </div>
                  <Switch
                    checked={settings.readingPane || false}
                    onCheckedChange={(checked) =>
                      updateSettings({ readingPane: checked })
                    }
                  />
                </div>
              </div>

              <Separator />

              <div className="space-y-4">
                <h3 className="text-lg font-semibold">Behavior</h3>
                
                <div className="space-y-2">
                  <Label>Undo send</Label>
                  <Select
                    value={(settings.undoSendDelay || 10).toString()}
                    onValueChange={(value) =>
                      updateSettings({ undoSendDelay: parseInt(value) as 5 | 10 | 20 | 30 })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="5">5 seconds</SelectItem>
                      <SelectItem value="10">10 seconds</SelectItem>
                      <SelectItem value="20">20 seconds</SelectItem>
                      <SelectItem value="30">30 seconds</SelectItem>
                    </SelectContent>
                  </Select>
                  <div className="text-sm text-muted-foreground">
                    Set how long you have to cancel an email after sending
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>After archiving or deleting</Label>
                  <Select
                    value={settings.autoAdvance || 'archive'}
                    onValueChange={(value: 'archive' | 'delete' | 'none') =>
                      updateSettings({ autoAdvance: value })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="archive">Go to next email</SelectItem>
                      <SelectItem value="delete">Go to previous email</SelectItem>
                      <SelectItem value="none">Return to list</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Emails per page</Label>
                  <Select
                    value={(settings.emailsPerPage || 50).toString()}
                    onValueChange={(value) =>
                      updateSettings({ emailsPerPage: parseInt(value) })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="25">25</SelectItem>
                      <SelectItem value="50">50</SelectItem>
                      <SelectItem value="100">100</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </TabsContent>

            <TabsContent value="signature" className="space-y-4 pt-4">
              <div className="space-y-2">
                <Label htmlFor="signature">Email signature</Label>
                <div className="text-sm text-muted-foreground">
                  This will be automatically added to the end of your emails
                </div>
                <Textarea
                  id="signature"
                  placeholder="Your signature..."
                  value={settings.signature || ''}
                  onChange={(e) => updateSettings({ signature: e.target.value })}
                  className="min-h-[200px]"
                />
              </div>
            </TabsContent>

            <TabsContent value="vacation" className="space-y-4 pt-4">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label>Vacation responder</Label>
                    <div className="text-sm text-muted-foreground">
                      Send automatic replies while you're away
                    </div>
                  </div>
                  <Switch
                    checked={settings.vacationResponder?.enabled || false}
                    onCheckedChange={(checked) =>
                      updateSettings({
                        vacationResponder: {
                          ...(settings.vacationResponder || { enabled: false, subject: '', message: '' }),
                          enabled: checked
                        }
                      })
                    }
                  />
                </div>

                {settings.vacationResponder?.enabled && (
                  <>
                    <div className="space-y-2">
                      <Label htmlFor="vacation-subject">Subject</Label>
                      <Input
                        id="vacation-subject"
                        placeholder="Out of office"
                        value={settings.vacationResponder?.subject || ''}
                        onChange={(e) =>
                          updateSettings({
                            vacationResponder: {
                              ...(settings.vacationResponder || { enabled: true, subject: '', message: '' }),
                              subject: e.target.value
                            }
                          })
                        }
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="vacation-message">Message</Label>
                      <Textarea
                        id="vacation-message"
                        placeholder="I'm currently out of office..."
                        value={settings.vacationResponder?.message || ''}
                        onChange={(e) =>
                          updateSettings({
                            vacationResponder: {
                              ...(settings.vacationResponder || { enabled: true, subject: '', message: '' }),
                              message: e.target.value
                            }
                          })
                        }
                        className="min-h-[150px]"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="vacation-start">Start date</Label>
                        <Input
                          id="vacation-start"
                          type="date"
                          value={settings.vacationResponder?.startDate || ''}
                          onChange={(e) =>
                            updateSettings({
                              vacationResponder: {
                                ...(settings.vacationResponder || { enabled: true, subject: '', message: '' }),
                                startDate: e.target.value
                              }
                            })
                          }
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="vacation-end">End date</Label>
                        <Input
                          id="vacation-end"
                          type="date"
                          value={settings.vacationResponder?.endDate || ''}
                          onChange={(e) =>
                            updateSettings({
                              vacationResponder: {
                                ...(settings.vacationResponder || { enabled: true, subject: '', message: '' }),
                                endDate: e.target.value
                              }
                            })
                          }
                        />
                      </div>
                    </div>
                  </>
                )}
              </div>
            </TabsContent>

            <TabsContent value="display" className="space-y-4 pt-4">
              <div className="space-y-4">
                <h3 className="text-lg font-semibold">Display density</h3>
                
                <div className="space-y-2">
                  <Label>Inbox density</Label>
                  <Select
                    value={settings.displayDensity || 'comfortable'}
                    onValueChange={(value: 'comfortable' | 'compact' | 'spacious') =>
                      updateSettings({ displayDensity: value })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="comfortable">Comfortable</SelectItem>
                      <SelectItem value="compact">Compact</SelectItem>
                      <SelectItem value="spacious">Spacious</SelectItem>
                    </SelectContent>
                  </Select>
                  <div className="text-sm text-muted-foreground">
                    Control how much information is shown in the email list
                  </div>
                </div>
              </div>
            </TabsContent>
          </ScrollArea>

          <div className="flex justify-end pt-4">
            <Button onClick={onClose}>Done</Button>
          </div>
        </Tabs>
      </DialogContent>
    </Dialog>
  )
}
