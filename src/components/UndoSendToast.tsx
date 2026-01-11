import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
interface UndoSendToastProps {

interface UndoSendToastProps {
  duration: number
  onUndo: () => void
  onComplete: () => void
 

      setTimeLeft((prev) => {
          clearInterval(timer)

      })

  }, [timeLeft, on
  const hand
  }

      <div className="flex flex-col g
      setTimeLeft((prev) => {
        </div>
          clearInterval(timer)
        size="sm"
        c
        <ArrowCounterCl
      })
  )




  const handleUndo = () => {
    onUndo()
  }

  return (
    <div className="flex items-center justify-between gap-4 w-full">
      <div className="flex flex-col gap-0.5">
        <div className="font-medium">Sending email...</div>
        <div className="text-sm text-muted-foreground">
          {timeLeft} second{timeLeft !== 1 ? 's' : ''} remaining
        </div>
      </div>
      <Button
        variant="secondary"
        size="sm"
        onClick={handleUndo}
        className="gap-2 shrink-0"
      >
        <ArrowCounterClockwise size={16} />
        Undo
      </Button>
    </div>
  )
}
