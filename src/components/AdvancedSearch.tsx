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
import { Calendar } from '@/components/ui/calendar'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { MagnifyingGlass, CalendarBlank, X, FloppyDisk, Trash } from '@phosphor-icons/react'
import { SearchFilters, SavedSearch } from '@/lib/types'
import { toast } from 'sonner'
import { format } from 'date-fns'

interface AdvancedSearchProps {
  open: boolean
  onClose: () => void
  onSearch: (filters: SearchFilters) => void
  savedSearches: SavedSearch[]
  onSaveSearch: (name: string, filters: SearchFilters) => void
  onDeleteSearch: (id: string) => void
  onLoadSearch: (search: SavedSearch) => void
}

export function AdvancedSearch({
  open,
  onClose,
  onSearch,
  savedSearches,
  onSaveSearch,
  onDeleteSearch,
  onLoadSearch,
}: AdvancedSearchProps) {
  const [query, setQuery] = useState('')
  const [dateFrom, setDateFrom] = useState<Date | undefined>()
  const [dateTo, setDateTo] = useState<Date | undefined>()
  const [hasAttachments, setHasAttachments] = useState<boolean | undefined>()
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [folder, setFolder] = useState<string | undefined>()
  const [isRead, setIsRead] = useState<boolean | undefined>()
  const [isStarred, setIsStarred] = useState<boolean | undefined>()
  const [showSaveDialog, setShowSaveDialog] = useState(false)
  const [searchName, setSearchName] = useState('')

  const handleSearch = () => {
    const filters: SearchFilters = {
      query: query || undefined,
      dateFrom: dateFrom?.getTime(),
      dateTo: dateTo?.getTime(),
      hasAttachments,
      from: from || undefined,
      to: to || undefined,
      folder,
      isRead,
      isStarred,
    }
    onSearch(filters)
    onClose()
    toast.success('Search applied')
  }

  const handleClear = () => {
    setQuery('')
    setDateFrom(undefined)
    setDateTo(undefined)
    setHasAttachments(undefined)
    setFrom('')
    setTo('')
    setFolder(undefined)
    setIsRead(undefined)
    setIsStarred(undefined)
  }

  const handleSaveSearch = () => {
    if (!searchName.trim()) {
      toast.error('Please enter a name for this search')
      return
    }

    const filters: SearchFilters = {
      query: query || undefined,
      dateFrom: dateFrom?.getTime(),
      dateTo: dateTo?.getTime(),
      hasAttachments,
      from: from || undefined,
      to: to || undefined,
      folder,
      isRead,
      isStarred,
    }

    onSaveSearch(searchName, filters)
    setSearchName('')
    setShowSaveDialog(false)
    toast.success('Search saved')
  }

  const loadSavedSearch = (search: SavedSearch) => {
    setQuery(search.filters.query || '')
    setDateFrom(search.filters.dateFrom ? new Date(search.filters.dateFrom) : undefined)
    setDateTo(search.filters.dateTo ? new Date(search.filters.dateTo) : undefined)
    setHasAttachments(search.filters.hasAttachments)
    setFrom(search.filters.from || '')
    setTo(search.filters.to || '')
    setFolder(search.filters.folder)
    setIsRead(search.filters.isRead)
    setIsStarred(search.filters.isStarred)
    onLoadSearch(search)
    toast.success(`Loaded: ${search.name}`)
  }

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-3xl max-h-[90vh]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <MagnifyingGlass className="h-5 w-5" />
            Advanced Search
          </DialogTitle>
          <DialogDescription>
            Search emails with multiple criteria and save your searches
          </DialogDescription>
        </DialogHeader>

        <div className="grid grid-cols-3 gap-6">
          <div className="col-span-2 space-y-4">
            <div className="space-y-2">
              <Label htmlFor="search-query">Search Query</Label>
              <Input
                id="search-query"
                placeholder="Keywords in subject or body..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Date From</Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button variant="outline" className="w-full justify-start text-left font-normal">
                      <CalendarBlank className="mr-2 h-4 w-4" />
                      {dateFrom ? format(dateFrom, 'PPP') : 'Pick a date'}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0">
                    <Calendar
                      mode="single"
                      selected={dateFrom}
                      onSelect={setDateFrom}
                      initialFocus
                    />
                  </PopoverContent>
                </Popover>
              </div>

              <div className="space-y-2">
                <Label>Date To</Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button variant="outline" className="w-full justify-start text-left font-normal">
                      <CalendarBlank className="mr-2 h-4 w-4" />
                      {dateTo ? format(dateTo, 'PPP') : 'Pick a date'}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0">
                    <Calendar
                      mode="single"
                      selected={dateTo}
                      onSelect={setDateTo}
                      initialFocus
                    />
                  </PopoverContent>
                </Popover>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="from-email">From Email</Label>
              <Input
                id="from-email"
                placeholder="sender@example.com"
                value={from}
                onChange={(e) => setFrom(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="to-email">To Email</Label>
              <Input
                id="to-email"
                placeholder="recipient@example.com"
                value={to}
                onChange={(e) => setTo(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="folder">Folder</Label>
              <Select value={folder || ''} onValueChange={(val) => setFolder(val || undefined)}>
                <SelectTrigger>
                  <SelectValue placeholder="All folders" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">All folders</SelectItem>
                  <SelectItem value="inbox">Inbox</SelectItem>
                  <SelectItem value="sent">Sent</SelectItem>
                  <SelectItem value="drafts">Drafts</SelectItem>
                  <SelectItem value="archive">Archive</SelectItem>
                  <SelectItem value="trash">Trash</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-center justify-between space-y-2">
              <Label>Has Attachments</Label>
              <div className="flex gap-2">
                <Button
                  variant={hasAttachments === true ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setHasAttachments(hasAttachments === true ? undefined : true)}
                >
                  Yes
                </Button>
                <Button
                  variant={hasAttachments === false ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setHasAttachments(hasAttachments === false ? undefined : false)}
                >
                  No
                </Button>
                <Button
                  variant={hasAttachments === undefined ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setHasAttachments(undefined)}
                >
                  Any
                </Button>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <Label>Read Status</Label>
              <div className="flex gap-2">
                <Button
                  variant={isRead === true ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setIsRead(isRead === true ? undefined : true)}
                >
                  Read
                </Button>
                <Button
                  variant={isRead === false ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setIsRead(isRead === false ? undefined : false)}
                >
                  Unread
                </Button>
                <Button
                  variant={isRead === undefined ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setIsRead(undefined)}
                >
                  Any
                </Button>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <Label>Starred</Label>
              <div className="flex gap-2">
                <Button
                  variant={isStarred === true ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setIsStarred(isStarred === true ? undefined : true)}
                >
                  Starred
                </Button>
                <Button
                  variant={isStarred === false ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setIsStarred(isStarred === false ? undefined : false)}
                >
                  Not Starred
                </Button>
                <Button
                  variant={isStarred === undefined ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setIsStarred(undefined)}
                >
                  Any
                </Button>
              </div>
            </div>

            <div className="flex gap-2 pt-4">
              <Button onClick={handleSearch} className="flex-1">
                <MagnifyingGlass className="mr-2 h-4 w-4" />
                Search
              </Button>
              <Button variant="outline" onClick={() => setShowSaveDialog(true)}>
                <FloppyDisk className="mr-2 h-4 w-4" />
                Save
              </Button>
              <Button variant="outline" onClick={handleClear}>
                <X className="mr-2 h-4 w-4" />
                Clear
              </Button>
            </div>

            {showSaveDialog && (
              <div className="flex gap-2 pt-2">
                <Input
                  placeholder="Search name..."
                  value={searchName}
                  onChange={(e) => setSearchName(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSaveSearch()}
                />
                <Button onClick={handleSaveSearch}>Save</Button>
                <Button variant="outline" onClick={() => setShowSaveDialog(false)}>Cancel</Button>
              </div>
            )}
          </div>

          <div className="border-l pl-6">
            <h3 className="font-semibold mb-3">Saved Searches</h3>
            <ScrollArea className="h-[500px]">
              {savedSearches.length === 0 ? (
                <p className="text-sm text-muted-foreground">No saved searches yet</p>
              ) : (
                <div className="space-y-2">
                  {savedSearches.map((search) => (
                    <div
                      key={search.id}
                      className="flex items-center justify-between p-2 rounded hover:bg-muted cursor-pointer group"
                    >
                      <div className="flex-1" onClick={() => loadSavedSearch(search)}>
                        <p className="text-sm font-medium">{search.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {new Date(search.lastUsed).toLocaleDateString()}
                        </p>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="opacity-0 group-hover:opacity-100"
                        onClick={() => onDeleteSearch(search.id)}
                      >
                        <Trash className="h-4 w-4" />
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
  )
}
