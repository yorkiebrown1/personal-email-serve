import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { ArrowCounterClockwise } from '@phosphor-icons/react';

interface UndoSendToastProps {
  duration: number
  onUndo: () => void
  onComplete: () => void
}

export function UndoSendToast({ duration, onUndo, onComplete }: UndoSendToastProps) {
  const [timeLeft, setTimeLeft] = useState(duration);

  useEffect(() => {
    if (timeLeft <= 0) {
      onComplete();
      return;
    }

    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [timeLeft, onComplete]);

  const handleUndo = () => {
    onUndo();
  };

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
  );
}
