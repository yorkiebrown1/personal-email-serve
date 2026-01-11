import { useState, useEffect, useRef } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { PaperPlaneRight, X, Paperclip, Globe } from '@phosphor-icons/react'
import { toast } from 'sonner'
import { UndoSendToast } from '@/components/UndoSendToast'
import { EmailSettings } from '@/lib/types'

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
  undoSendDelay?: number
  replyTo?: {
    to: string
    subject: string
  }
  settings?: EmailSettings
}

export function ComposeDialog({ open, onClose, onSend, undoSendDelay = 10, replyTo, settings }: ComposeDialogProps) {
  const [to, setTo] = useState('')
  const [cc, setCc] = useState('')
  const [bcc, setBcc] = useState('')
  const [subject, setSubject] = useState('')
  const [body, setBody] = useState('')
  const [showCc, setShowCc] = useState(false)
  const [showBcc, setShowBcc] = useState(false)
  const undoToastIdRef = useRef<string | number | undefined>(undefined)

  useEffect(() => {
    if (replyTo) {
      setTo(replyTo.to)
      setSubject(replyTo.subject.startsWith('Re:') ? replyTo.subject : `Re: ${replyTo.subject}`)
    }
  }, [replyTo])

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
    setShowCc(false)
    setShowBcc(false)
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

          <div>
            <Textarea
              id="body"
              placeholder="Write your message..."
              value={body}
              onChange={(e) => setBody(e.target.value)}
              className="min-h-[300px] resize-none"
            />
          </div>

          <div className="flex items-center justify-between">
            <div className="flex gap-2">
              <Button variant="outline" size="icon">
                <Paperclip size={18} />
              </Button>
            </div>

            <div className="flex gap-2">
              <Button variant="outline" onClick={handleClose}>
                Discard
              </Button>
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
