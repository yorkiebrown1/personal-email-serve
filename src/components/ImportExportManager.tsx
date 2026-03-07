import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { 
  DownloadSimple, 
  UploadSimple, 
  FileArrowDown,
  FileArrowUp,
  CheckCircle,
  Warning
} from '@phosphor-icons/react'
import { Email, Label as EmailLabel } from '@/lib/types'
import { toast } from 'sonner'

interface ImportExportManagerProps {
  emails: Email[]
  labels: EmailLabel[]
  onImportEmails: (emails: Email[]) => Promise<{ imported: number }>
}

export function ImportExportManager({ 
  emails, 
  labels,
  onImportEmails 
}: ImportExportManagerProps) {
  const [importing, setImporting] = useState(false)

  const handleExport = () => {
    const exportData = {
      version: '1.0',
      exportDate: new Date().toISOString(),
      emails: emails,
      labels: labels,
      stats: {
        totalEmails: emails.length,
        unreadEmails: emails.filter(e => !e.read).length,
        starredEmails: emails.filter(e => e.starred).length
      }
    }

    const blob = new Blob([JSON.stringify(exportData, null, 2)], { 
      type: 'application/json' 
    })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `mailforge-backup-${new Date().toISOString().split('T')[0]}.json`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)

    toast.success('Export successful', {
      description: `Exported ${emails.length} emails and ${labels.length} labels`
    })
  }

  const handleImport = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return

    setImporting(true)

    const reader = new FileReader()
    reader.onload = async (e) => {
      try {
        const content = e.target?.result as string
        const importData = JSON.parse(content)

        if (!importData.emails || !Array.isArray(importData.emails)) {
          throw new Error('Invalid backup file format')
        }

        const result = await onImportEmails(importData.emails)

        toast.success('Import successful', {
          description: `Imported ${result.imported} email${result.imported === 1 ? '' : 's'}`,
        })
      } catch (error) {
        toast.error('Import failed', {
          description: error instanceof Error ? error.message : 'Invalid file format',
        })
      } finally {
        setImporting(false)
        event.target.value = ''
      }
    }

    reader.onerror = () => {
      toast.error('Failed to read file')
      setImporting(false)
    }

    reader.readAsText(file)
  }

  return (
    <div className="space-y-4">
      <Alert>
        <Warning className="h-4 w-4" />
        <AlertDescription>
          Importing will add emails to your existing collection. Use export regularly to backup your emails.
        </AlertDescription>
      </Alert>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <DownloadSimple className="text-accent" size={20} />
              <CardTitle className="text-base">Export Emails</CardTitle>
            </div>
            <CardDescription>
              Download all your emails and labels as JSON
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="rounded-lg bg-muted p-4 space-y-2 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Total Emails:</span>
                <span className="font-semibold">{emails.length}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Unread:</span>
                <span className="font-semibold">{emails.filter(e => !e.read).length}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Starred:</span>
                <span className="font-semibold">{emails.filter(e => e.starred).length}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Labels:</span>
                <span className="font-semibold">{labels.length}</span>
              </div>
            </div>

            <Button 
              onClick={handleExport} 
              className="w-full"
              disabled={emails.length === 0}
            >
              <FileArrowDown className="mr-2" size={16} />
              Export Backup
            </Button>

            <p className="text-xs text-muted-foreground">
              Creates a JSON file with all your emails, labels, and metadata
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <UploadSimple className="text-accent" size={20} />
              <CardTitle className="text-base">Import Emails</CardTitle>
            </div>
            <CardDescription>
              Restore from a previous backup file
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="rounded-lg border-2 border-dashed p-6 text-center space-y-3">
              <FileArrowUp className="mx-auto text-muted-foreground" size={32} />
              <div className="space-y-1">
                <div className="text-sm font-medium">
                  Select a backup file
                </div>
                <div className="text-xs text-muted-foreground">
                  JSON files exported from MailForge
                </div>
              </div>
            </div>

            <Label htmlFor="import-file">
              <Button 
                variant="outline" 
                className="w-full"
                disabled={importing}
                onClick={() => document.getElementById('import-file')?.click()}
              >
                {importing ? (
                  <>
                    <CheckCircle className="mr-2 animate-pulse" size={16} />
                    Importing...
                  </>
                ) : (
                  <>
                    <FileArrowUp className="mr-2" size={16} />
                    Choose File
                  </>
                )}
              </Button>
            </Label>
            <Input
              id="import-file"
              type="file"
              accept=".json"
              onChange={handleImport}
              className="hidden"
            />

            <p className="text-xs text-muted-foreground">
              Imported emails will be merged with your existing collection
            </p>
          </CardContent>
        </Card>
      </div>

      <Alert className="bg-blue-50 border-blue-200">
        <CheckCircle className="text-blue-600" size={16} weight="fill" />
        <AlertDescription className="text-blue-800">
          <strong>Tip:</strong> Export regularly to keep backups of your important emails. 
          When you deploy backend infrastructure, these backups can help migrate data.
        </AlertDescription>
      </Alert>
    </div>
  )
}
