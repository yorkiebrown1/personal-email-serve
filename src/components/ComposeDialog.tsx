import { useState, useEffect, useRef } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Calendar } from '@/components/ui/calendar'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { PaperPlaneRight, X, Paperclip, Globe, Clock, CalendarBlank, File } from '@phosphor-icons/react'
import { toast } from 'sonner'
import { UndoSendToast } from '@/components/UndoSendToast'
import { EmailSettings, ScheduledEmail } from '@/lib/types'
import { format } from 'date-fns'

interface Attachment {
  id: string
  name: string
  size: number
  type: string
  data: string
}

interface ComposeDialogProps {
  open: boolean
  onClose: () => void
  onSend: (email: {
    to: string[]
    cc: string[]
    bcc: string[]
    subject: string
    body: string
  }) => void
  onSchedule?: (email: {
    to: string[]
    cc: string[]
    bcc: string[]
    subject: string
    body: string
    scheduledFor: number
    timezone: string
  }) => void
  undoSendDelay?: number
  replyTo?: {
    to: string
    subject: string
  }
  settings?: EmailSettings
  editingScheduled?: ScheduledEmail
}

export function ComposeDialog({ 
  open, 
  onClose, 
  onSend, 
  onSchedule,
  undoSendDelay = 10, 
  replyTo, 
  settings,
  editingScheduled 
}: ComposeDialogProps) {
  const [to, setTo] = useState('')
  const [cc, setCc] = useState('')
  const [bcc, setBcc] = useState('')
  const [subject, setSubject] = useState('')
  const [body, setBody] = useState('')
  const [showCc, setShowCc] = useState(false)
  const [showBcc, setShowBcc] = useState(false)
  const [showSchedule, setShowSchedule] = useState(false)
  const [scheduledDate, setScheduledDate] = useState<Date | undefined>()
  const [scheduledTime, setScheduledTime] = useState('09:00')
  const [timezone, setTimezone] = useState(Intl.DateTimeFormat().resolvedOptions().timeZone)
  const [attachments, setAttachments] = useState<Attachment[]>([])
  const fileInputRef = useRef<HTMLInputElement>(null)
  const undoToastIdRef = useRef<string | number | undefined>(undefined)

  useEffect(() => {
    if (replyTo) {
      setTo(replyTo.to)
      setSubject(replyTo.subject.startsWith('Re:') ? replyTo.subject : `Re: ${replyTo.subject}`)
    }
  }, [replyTo])

  useEffect(() => {
    if (editingScheduled) {
      setTo(editingScheduled.to.join(', '))
      setCc(editingScheduled.cc?.join(', ') || '')
      setBcc(editingScheduled.bcc?.join(', ') || '')
      setSubject(editingScheduled.subject)
      setBody(editingScheduled.body)
      setShowSchedule(true)
      const date = new Date(editingScheduled.scheduledFor)
      setScheduledDate(date)
      setScheduledTime(format(date, 'HH:mm'))
      setTimezone(editingScheduled.timezone)
    }
  }, [editingScheduled])

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (!files || files.length === 0) return

    const maxSize = 25 * 1024 * 1024

    Array.from(files).forEach((file) => {
      if (file.size > maxSize) {
        toast.error(`${file.name} is too large. Maximum size is 25MB.`)
        return
      }

      const reader = new FileReader()
      reader.onload = (event) => {
        const newAttachment: Attachment = {
          id: `attachment-${Date.now()}-${Math.random()}`,
          name: file.name,
          size: file.size,
          type: file.type,
          data: event.target?.result as string
        }
        setAttachments((prev) => [...prev, newAttachment])
      }
      reader.onerror = () => {
        toast.error(`Failed to read ${file.name}`)
      }
      reader.readAsDataURL(file)
    })

    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  const handleRemoveAttachment = (id: string) => {
    setAttachments((prev) => prev.filter((a) => a.id !== id))
  }

  const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return bytes + ' B'
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB'
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB'
  }

  const handleSend = () => {
    if (!to.trim()) {
      toast.error('Please add at least one recipient')
      return
    }

    if (!subject.trim()) {
      toast.error('Please add a subject')
      return
    }

    const emailData = {
      to: to.split(',').map((e) => e.trim()).filter(Boolean),
      cc: cc.split(',').map((e) => e.trim()).filter(Boolean),
      bcc: bcc.split(',').map((e) => e.trim()).filter(Boolean),
      subject: subject.trim(),
      body: body.trim()
    }

    setTo('')
    setCc('')
    setBcc('')
    setSubject('')
    setBody('')
    setAttachments([])
    setShowCc(false)
    setShowBcc(false)
    setShowSchedule(false)
    setScheduledDate(undefined)
    onClose()

    let cancelled = false

    undoToastIdRef.current = toast.custom(
      (toastId) => (
        <UndoSendToast
          duration={undoSendDelay}
          onUndo={() => {
            cancelled = true
            toast.dismiss(toastId)
            toast.info('Email cancelled')
          }}
          onComplete={() => {
            if (!cancelled) {
              onSend(emailData)
              toast.success('Email sent successfully')
            }
            toast.dismiss(toastId)
          }}
        />
      ),
      {
        duration: undoSendDelay * 1000,
        position: 'bottom-center'
      }
    )
  }

  const handleSchedule = () => {
    if (!to.trim()) {
      toast.error('Please add at least one recipient')
      return
    }

    if (!subject.trim()) {
      toast.error('Please add a subject')
      return
    }

    if (!scheduledDate || !scheduledTime) {
      toast.error('Please select a date and time')
      return
    }

    const [hours, minutes] = scheduledTime.split(':').map(Number)
    const scheduledDateTime = new Date(scheduledDate)
    scheduledDateTime.setHours(hours, minutes, 0, 0)

    if (scheduledDateTime.getTime() <= Date.now()) {
      toast.error('Scheduled time must be in the future')
      return
    }

    const emailData = {
      to: to.split(',').map((e) => e.trim()).filter(Boolean),
      cc: cc.split(',').map((e) => e.trim()).filter(Boolean),
      bcc: bcc.split(',').map((e) => e.trim()).filter(Boolean),
      subject: subject.trim(),
      body: body.trim(),
      scheduledFor: scheduledDateTime.getTime(),
      timezone
    }

    if (onSchedule) {
      onSchedule(emailData)
      toast.success(`Email scheduled for ${format(scheduledDateTime, 'PPp')}`)
    }

    setTo('')
    setCc('')
    setBcc('')
    setSubject('')
    setBody('')
    setAttachments([])
    setShowCc(false)
    setShowBcc(false)
    setShowSchedule(false)
    setScheduledDate(undefined)
    onClose()
  }

  const handleClose = () => {
    if (to || subject || body) {
      if (confirm('Discard draft?')) {
        onClose()
      }
    } else {
      onClose()
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            New Message
            {settings?.customDomain?.enabled && settings.customDomain.domain && (
              <Badge variant="secondary" className="flex items-center gap-1 text-xs">
                <Globe size={10} />
                {settings.customDomain.displayName || settings.customDomain.domain}
              </Badge>
            )}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <Label htmlFor="to" className="w-12 text-sm text-muted-foreground">
                To
              </Label>
              <Input
                id="to"
                placeholder="Recipients"
                value={to}
                onChange={(e) => setTo(e.target.value)}
                className="flex-1"
              />
              {!showCc && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowCc(true)}
                >
                  Cc
                </Button>
              )}
              {!showBcc && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowBcc(true)}
                >
                  Bcc
                </Button>
              )}
            </div>

            {showCc && (
              <div className="flex items-center gap-2">
                <Label htmlFor="cc" className="w-12 text-sm text-muted-foreground">
                  Cc
                </Label>
                <Input
                  id="cc"
                  placeholder="Carbon copy"
                  value={cc}
                  onChange={(e) => setCc(e.target.value)}
                  className="flex-1"
                />
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8"
                  onClick={() => {
                    setShowCc(false)
                    setCc('')
                  }}
                >
                  <X size={16} />
                </Button>
              </div>
            )}

            {showBcc && (
              <div className="flex items-center gap-2">
                <Label htmlFor="bcc" className="w-12 text-sm text-muted-foreground">
                  Bcc
                </Label>
                <Input
                  id="bcc"
                  placeholder="Blind carbon copy"
                  value={bcc}
                  onChange={(e) => setBcc(e.target.value)}
                  className="flex-1"
                />
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8"
                  onClick={() => {
                    setShowBcc(false)
                    setBcc('')
                  }}
                >
                  <X size={16} />
                </Button>
              </div>
            )}
          </div>

          <div>
            <Input
              id="subject"
              placeholder="Subject"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
            />
          </div>

          {showSchedule && (
            <div className="border rounded-lg p-4 space-y-3 bg-muted/50">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4" />
                <span className="text-sm font-medium">Schedule Send</span>
              </div>
              
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label className="text-xs">Date</Label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button variant="outline" className="w-full justify-start text-left font-normal">
                        <CalendarBlank className="mr-2 h-4 w-4" />
                        {scheduledDate ? format(scheduledDate, 'PP') : 'Pick a date'}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0">
                      <Calendar
                        mode="single"
                        selected={scheduledDate}
                        onSelect={setScheduledDate}
                        disabled={(date) => date < new Date()}
                        initialFocus
                      />
                    </PopoverContent>
                  </Popover>
                </div>

                <div className="space-y-2">
                  <Label className="text-xs">Time</Label>
                  <Input
                    type="time"
                    value={scheduledTime}
                    onChange={(e) => setScheduledTime(e.target.value)}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label className="text-xs">Timezone</Label>
                <Select value={timezone} onValueChange={setTimezone}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="America/New_York">Eastern Time (ET)</SelectItem>
                    <SelectItem value="America/Chicago">Central Time (CT)</SelectItem>
                    <SelectItem value="America/Denver">Mountain Time (MT)</SelectItem>
                    <SelectItem value="America/Los_Angeles">Pacific Time (PT)</SelectItem>
                    <SelectItem value="Europe/London">London (GMT)</SelectItem>
                    <SelectItem value="Europe/Paris">Paris (CET)</SelectItem>
                    <SelectItem value="Asia/Tokyo">Tokyo (JST)</SelectItem>
                    <SelectItem value={Intl.DateTimeFormat().resolvedOptions().timeZone}>
                      System Default ({Intl.DateTimeFormat().resolvedOptions().timeZone})
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          )}

          <div>
            <Textarea
              id="body"
              placeholder="Write your message..."
              value={body}
              onChange={(e) => setBody(e.target.value)}
              className="min-h-[300px] resize-none"
            />
          </div>

            <div className="border rounded-lg p-3 space-y-2 bg-muted/30">
              <Label className="text-xs font-medium">Attachments</Label>
              <div className="space-y-2">
                {attachments.map((attachment) => (
                  <div
                    key={attachment.id}
                    className="flex items-center gap-2 p-2 bg-background rounded-md border"
                  >
                    <File size={16} className="text-muted-foreground shrink-0" />
                    <div className="flex-1 min-w-0">
                      <div className="text-sm truncate">{attachment.name}</div>
                      <div className="text-xs text-muted-foreground">
                        {formatFileSize(attachment.size)}
                      </div>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-6 w-6 shrink-0"
                      onClick={() => handleRemoveAttachment(attachment.id)}
                    >
                      <X size={14} />
                    </Button>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="flex items-center justify-between">
          <div className="flex items-center justify-between">
            <div className="flex gap-2">
                ref={fileInputRef}
                type="file"
                multiple
                className="hidden"
                onChange={handleFileSelect}
                accept="*/*"
              />
              <Button 
                variant="outline" 
                size="icon"
                onClick={() => fileInputRef.current?.click()}
              >
                <Paperclip size={18} />
                <Paperclip size={18} />
              </Button>
              <Button 
                variant={showSchedule ? "default" : "outline"}
                size="icon"
                onClick={() => setShowSchedule(!showSchedule)}
              >
                <Clock size={18} />
              </Button>
            </div>

            <div className="flex gap-2">
              <Button variant="outline" onClick={handleClose}>
                Discard
              </Button>
              {showSchedule && onSchedule && (
                <Button onClick={handleSchedule} className="gap-2 bg-blue-600 hover:bg-blue-700">
                  <Clock size={18} />
                  Schedule
                </Button>
              )}
              <Button onClick={handleSend} className="gap-2 bg-accent hover:bg-accent/90">
                <PaperPlaneRight size={18} weight="fill" />
                Send
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
              </Button>
              <Button 
                variant={showSchedule ? "default" : "outline"}
                size="icon"
                onClick={() => setShowSchedule(!showSchedule)}
              >
                <Clock size={18} />
              </Button>
            </div>

            <div className="flex gap-2">
              <Button variant="outline" onClick={handleClose}>
                Discard
              </Button>
              {showSchedule && onSchedule && (
                <Button onClick={handleSchedule} className="gap-2 bg-blue-600 hover:bg-blue-700">
                  <Clock size={18} />
                  Schedule
                </Button>
              )}
              <Button onClick={handleSend} className="gap-2 bg-accent hover:bg-accent/90">
                <PaperPlaneRight size={18} weight="fill" />
                Send
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
