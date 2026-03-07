import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Email } from '@/lib/types';
import { Sparkle } from '@phosphor-icons/react';
import { toast } from 'sonner';

interface SampleEmailGeneratorProps {
  open: boolean
  onClose: () => void
  onGenerateEmails: (emails: Email[]) => void
}

export function SampleEmailGenerator({ open, onClose, onGenerateEmails }: SampleEmailGeneratorProps) {
  const handleGenerate = () => {
    const sampleEmails: Email[] = [
      {
        id: `sample-${Date.now()}-1`,
        from: { name: 'Newsletter Daily', email: 'news@newsletter.com' },
        to: ['me@mailforge.app'],
        subject: 'Your Daily Tech Digest',
        body: 'Here are today\'s top tech stories...',
        snippet: 'Here are today\'s top tech stories...',
        timestamp: Date.now() - 3600000,
        read: false,
        starred: false,
        important: false,
        labels: [],
        folder: 'inbox',
        hasAttachments: false,
      },
      {
        id: `sample-${Date.now()}-2`,
        from: { name: 'Sarah Johnson', email: 'sarah@company.com' },
        to: ['me@mailforge.app'],
        subject: 'Project Update - Q4 Review',
        body: 'Hi team, I wanted to share the latest updates on our Q4 project...',
        snippet: 'Hi team, I wanted to share the latest updates...',
        timestamp: Date.now() - 7200000,
        read: false,
        starred: false,
        important: false,
        labels: [],
        folder: 'inbox',
        hasAttachments: true,
        attachments: [
          { id: 'att-1', name: 'Q4_Report.pdf', size: 524288, type: 'application/pdf' }
        ]
      },
      {
        id: `sample-${Date.now()}-3`,
        from: { name: 'Marketing Team', email: 'marketing@shop.com' },
        to: ['me@mailforge.app'],
        subject: '50% OFF - Flash Sale Ends Today!',
        body: 'Don\'t miss out on our biggest sale of the year...',
        snippet: 'Don\'t miss out on our biggest sale...',
        timestamp: Date.now() - 10800000,
        read: false,
        starred: false,
        important: false,
        labels: [],
        folder: 'inbox',
        hasAttachments: false,
      },
      {
        id: `sample-${Date.now()}-4`,
        from: { name: 'GitHub', email: 'noreply@github.com' },
        to: ['me@mailforge.app'],
        subject: '[Project] New pull request #42',
        body: 'A new pull request has been opened by @contributor...',
        snippet: 'A new pull request has been opened...',
        timestamp: Date.now() - 14400000,
        read: false,
        starred: false,
        important: false,
        labels: [],
        folder: 'inbox',
        hasAttachments: false,
      },
      {
        id: `sample-${Date.now()}-5`,
        from: { name: 'John Smith', email: 'john@client.com' },
        to: ['me@mailforge.app'],
        subject: 'Meeting Request: Discuss Proposal',
        body: 'Hi, I\'d like to schedule a meeting to discuss the proposal we sent last week...',
        snippet: 'Hi, I\'d like to schedule a meeting...',
        timestamp: Date.now() - 18000000,
        read: false,
        starred: false,
        important: false,
        labels: [],
        folder: 'inbox',
        hasAttachments: false,
      },
      {
        id: `sample-${Date.now()}-6`,
        from: { name: 'LinkedIn', email: 'jobs@linkedin.com' },
        to: ['me@mailforge.app'],
        subject: '10 new jobs match your preferences',
        body: 'Based on your profile, we found these opportunities...',
        snippet: 'Based on your profile, we found...',
        timestamp: Date.now() - 21600000,
        read: false,
        starred: false,
        important: false,
        labels: [],
        folder: 'inbox',
        hasAttachments: false,
      },
    ];

    onGenerateEmails(sampleEmails);
    toast.success(`Generated ${sampleEmails.length} sample emails`);
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkle className="h-5 w-5" />
            Generate Sample Emails
          </DialogTitle>
          <DialogDescription>
            Generate sample emails to test your filters and organization rules.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <p className="text-sm text-muted-foreground">
            This will create 6 sample emails in your inbox with different senders, subjects, and content types:
          </p>
          <ul className="text-sm text-muted-foreground space-y-1 list-disc list-inside">
            <li>Newsletter from newsletter.com</li>
            <li>Work email from company.com with attachment</li>
            <li>Marketing email from shop.com</li>
            <li>GitHub notification from noreply@github.com</li>
            <li>Client meeting request</li>
            <li>LinkedIn job alerts</li>
          </ul>
          <p className="text-sm text-muted-foreground">
            Perfect for testing filters like "Archive emails from newsletter.com" or "Star emails with attachments."
          </p>
        </div>

        <div className="flex gap-3">
          <Button onClick={handleGenerate} className="flex-1">
            Generate Emails
          </Button>
          <Button variant="outline" onClick={onClose} className="flex-1">
            Cancel
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
