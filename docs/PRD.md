# Planning Guide

A sophisticated email client interface that mirrors Gmail's functionality and features, providing a comprehensive email management experience with full settings control, optimized for web and mobile browsers.

**Experience Qualities**:
1. **Professional** - Clean, organized interface that conveys reliability and efficiency for managing important communications
2. **Responsive** - Seamlessly adapts from desktop to mobile with touch-optimized controls and gestures
3. **Intelligent** - Smart features like search, filters, labels, and organization that help users stay on top of their inbox

**Complexity Level**: Complex Application (advanced functionality, likely with multiple views)
This is a full-featured email client with multiple views (inbox, sent, drafts, settings), advanced state management (emails, labels, filters, settings), search functionality, composition tools, and extensive customization options that mirror Gmail's feature set.

## Essential Features

### Email List View
- **Functionality**: Display inbox with email previews showing sender, subject, snippet, and timestamp
- **Purpose**: Primary interface for browsing and managing emails efficiently
- **Trigger**: Default view on app load, or clicking inbox/folder in sidebar
- **Progression**: Load app → Display email list → Hover/select email → Preview highlights → Click to open full email
- **Success criteria**: Emails load instantly from KV storage, selection states are clear, bulk actions work smoothly

### Email Reader
- **Functionality**: Full email view with sender details, subject, body content, attachments, and action buttons
- **Purpose**: Read and interact with individual emails completely
- **Trigger**: Click on email from list view
- **Progression**: Click email → Slide/transition to reader → Display full content → Action buttons (reply/forward/delete/archive) available → Return to list or next/prev email
- **Success criteria**: Email content renders properly, navigation between emails is smooth, actions complete successfully

### Email Composition
- **Functionality**: Rich text editor for composing new emails with To/CC/BCC fields, subject, formatting tools, and attachments
- **Purpose**: Create and send new emails or reply to existing ones
- **Trigger**: Click "Compose" button, or Reply/Forward from email reader
- **Progression**: Click compose → Dialog/panel opens → Fill fields → Format content → Add attachments (simulated) → Send or save draft → Confirmation → Return to inbox
- **Success criteria**: Draft auto-saves to KV storage, all formatting options work, sent emails appear in sent folder

### Search & Filters
- **Functionality**: Search bar with advanced filters (from, to, subject, has attachment, date range, label)
- **Purpose**: Quickly find specific emails in large collections
- **Trigger**: Click search bar or use keyboard shortcut
- **Progression**: Click search → Enter query → See real-time results → Apply filters → Refined results → Click result to open
- **Success criteria**: Search is instant, filters combine logically, results are accurate

### Labels & Folders
- **Functionality**: Custom labels/folders for organizing emails, with color coding and management interface
- **Purpose**: Organize emails beyond basic inbox/sent/trash structure
- **Trigger**: Apply label from email actions, or manage in settings
- **Progression**: Select email → Click label button → Choose/create label → Email tagged → Appears in label folder → Label shows in sidebar
- **Success criteria**: Labels persist in KV storage, emails can have multiple labels, label colors are distinctive

### Settings Panel
- **Functionality**: Comprehensive settings matching Gmail (General, Labels, Filters, Forwarding, Accounts, Theme, Density, Custom Domain, etc.)
- **Purpose**: Customize every aspect of email client behavior and appearance, including custom domain configuration for connecting to personal mail servers
- **Trigger**: Click settings icon/gear in navigation
- **Progression**: Click settings → Tabs for categories → Modify preferences → Auto-save changes → Visual feedback → Apply immediately
- **Success criteria**: All settings persist in KV storage, changes apply immediately without reload, custom domain credentials stored securely

### Bulk Actions
- **Functionality**: Select multiple emails with checkboxes and perform actions (delete, archive, mark read/unread, apply label)
- **Purpose**: Efficiently manage multiple emails at once
- **Trigger**: Click checkbox on email(s)
- **Progression**: Select emails → Checkboxes appear → Action toolbar shows → Choose action → Confirmation (if needed) → Action applied → Selection clears
- **Success criteria**: Selection state is clear, actions apply to all selected, undo option available

### Star & Importance
- **Functionality**: Star emails for quick access, mark as important
- **Purpose**: Flag priority emails for easy retrieval
- **Trigger**: Click star icon on email row or in reader
- **Progression**: Click star → Icon fills → Email added to starred folder → Click again to unstar
- **Success criteria**: Star state persists, starred folder updates instantly

### Filters & Rules
- **Functionality**: Create custom filters with conditions (from, to, subject, body, attachments) and automated actions (mark read, star, label, archive, delete)
- **Purpose**: Automatically organize incoming emails based on user-defined rules
- **Trigger**: Click "Filters & Rules" in sidebar
- **Progression**: Open filter manager → Create new filter → Define conditions (match all/any) → Set actions → Save → Emails automatically processed → View/edit/disable filters
- **Success criteria**: Filters persist in KV storage, apply to new emails automatically, can be toggled on/off, conditions combine correctly (AND/OR logic)

### AI Smart Labels
- **Functionality**: AI-powered email categorization that automatically analyzes email content and applies intelligent smart labels (Work, Finance, Shopping, Travel, Newsletters, etc.)
- **Purpose**: Reduce manual organization by letting AI automatically categorize and label emails based on content analysis
- **Trigger**: Click "AI Smart Labels" in sidebar
- **Progression**: Open smart label manager → View/manage existing smart labels → Click "Categorize Now" → AI analyzes uncategorized emails → Progress indicator shows completion → Smart labels automatically applied → View categorized emails with AI badges
- **Success criteria**: AI categorizes emails with >70% confidence, smart labels persist in KV storage, can toggle auto-apply, custom smart labels can be created with keywords, categorized emails display AI badge with category and confidence level

### Custom Domain Configuration
- **Functionality**: Configure custom mail server settings (SMTP/IMAP) with advanced features including authentication method selection, auto-detection of popular email providers, inline validation, connection testing, and security warnings
- **Purpose**: Prepare comprehensive configuration for connecting to self-hosted or custom mail servers (DigitalOcean, Gmail, Outlook, etc.) when backend infrastructure is in place
- **Trigger**: Navigate to Settings → Domain tab
- **Progression**: Open settings → Click Domain tab → View security note about password storage → Enable custom domain → Enter domain and display name (with inline validation) → Select SMTP auth method (Basic/OAuth2/API Key) → Auto-detection fills in Gmail/Outlook server settings if detected → Configure SMTP settings with real-time validation → Configure IMAP settings with validation → Click "Test Connection" button → View success/failure results with details → Click Done → Validation runs → Settings saved with success toast → Domain badge displays
- **Success criteria**: All domain settings persist securely in KV storage with security warnings shown, Gmail/Yahoo/Outlook domains auto-detected with setup hints, port numbers validated (1-65535), email formats validated, inline error messages display before save, auth method dropdown works correctly, connection tests provide detailed feedback, save confirmation toast appears, domain badge shows when enabled

### Mail Server Integration
- **Functionality**: Test SMTP/IMAP connections with detailed feedback, simulate email synchronization, and monitor connection status
- **Purpose**: Provide interface for validating mail server configuration with real connection testing and detailed error messaging for future deployment
- **Trigger**: Click "Mail Server" in sidebar
- **Progression**: Open mail server dialog → View connection testing tab → Server credentials auto-loaded from settings → Click "Test SMTP", "Test IMAP", or "Test Both" → Loading indicators show → View connection results (success with green badge or failure with red badge and detailed error) → Results include server info and specific error messages → Switch to sync tab → Click sync → Watch progress indicator → View sync completion status
- **Success criteria**: Connection tests validate server settings with real timeout simulations, provide specific error messages (missing fields, invalid ports, bad host format), show loading states during tests, display color-coded success/failure alerts, tests prevent submission when fields are incomplete, last sync time persists in KV storage

## Backend Integration Requirements

For production deployment on DigitalOcean:
- **API Endpoint**: POST /api/settings with JSON payload containing domain configuration
- **Database Storage**: Credentials stored in PostgreSQL/MySQL with AES-256 encryption
- **Security**: Server-side password encryption, never store plaintext passwords
- **Environment Variables**: Encryption keys and secrets managed via .env or credential managers
- **OAuth2 Support**: Backend handles OAuth flow for Gmail/Microsoft accounts
- **Connection Testing**: Backend validates real SMTP/IMAP connections using nodemailer/imap libraries
- **Documentation**: See BACKEND_INTEGRATION.md for complete implementation guide

### Import/Export Emails
- **Functionality**: Export all emails and labels as JSON backup, import emails from backup files
- **Purpose**: Enable data backup and migration, support moving emails between environments when backend is deployed
- **Trigger**: Navigate to Settings → Backup tab
- **Progression**: Open settings → Click Backup tab → View current email statistics → Click Export Backup → JSON file downloads → Or click Choose File → Select backup JSON → Import completes → Emails added to collection
- **Success criteria**: Export creates valid JSON with all email data and metadata, import validates file format, displays success/error messages, imported emails merge with existing collection without duplicates

### Two-Factor Authentication (2FA)
- **Functionality**: Enhanced account security with time-based one-time password (TOTP) authentication using authenticator apps, backup codes for recovery, and security status monitoring
- **Purpose**: Protect user accounts from unauthorized access by requiring a second verification factor beyond password
- **Trigger**: Navigate to Settings → Security tab → Click "Enable 2FA"
- **Progression**: Open security settings → View security status (enabled/disabled) → Click Enable 2FA → View QR code and setup key → Scan with authenticator app (Google Authenticator, Authy, 1Password, etc.) → Enter 6-digit verification code → 2FA enabled → View backup codes → Download/copy backup codes → Confirmation toast → Login now requires 2FA code → Enter username/password → Enter 6-digit 2FA code → Successfully authenticated → Or use backup code if authenticator unavailable
- **Success criteria**: QR code generates correctly, authenticator apps scan successfully, verification codes validate with 30-second time window, backup codes work once and become invalidated, 2FA status persists in KV storage, login flow enforces 2FA when enabled, clear instructions guide users through setup, disable 2FA requires authentication code, security audit log tracks 2FA events

## Edge Case Handling

- **Empty States**: Show helpful illustrations and action prompts when inbox, sent, drafts, or search results are empty
- **No Selection**: Disable action buttons when no emails are selected in bulk mode
- **Draft Recovery**: Auto-save composition every few seconds to prevent loss
- **Invalid Email Format**: Validate email addresses in To/CC/BCC fields with clear error indicators
- **Large Email Lists**: Implement virtual scrolling or pagination for performance with 100+ emails
- **Rapid Actions**: Debounce search input, prevent double-sends with loading states
- **Mobile Gestures**: Swipe to archive/delete on mobile with visual feedback and undo option
- **Offline Indicators**: Show when data is being loaded or saved to KV storage
- **Filter Conflicts**: When multiple filters match, all actions are applied in order of filter creation
- **Empty Filter Conditions**: Require at least one condition and one action before saving a filter
- **Disabled Filters**: Clearly indicate disabled filters and allow quick toggle without editing
- **AI Categorization Errors**: If AI categorization fails, email remains uncategorized without blocking other operations
- **Low Confidence Categories**: Only display AI category badge when confidence is >70% to avoid misleading users
- **Invalid Domain Settings**: Inline validation prevents saving with invalid domains, ports outside 1-65535 range, or malformed email addresses
- **Missing Authentication Credentials**: Validation ensures required fields are filled based on auth method (password for Basic Auth, API key for API Key method)
- **Connection Test Failures**: Clear error messages explain why connection failed (invalid host, wrong port, authentication failure, etc.)
- **Gmail App Passwords**: Auto-detection shows prominent alert when Gmail/Yahoo is detected, with links to create app passwords
- **OAuth2 Without Backend**: Clear message explains OAuth2 requires backend infrastructure for authorization flow
- **Concurrent Saves**: Toast notifications prevent confusion by confirming when settings are successfully saved
- **Smart Label Conflicts**: When multiple smart labels match, all are applied to the email
- **Network Failures During AI Processing**: Show clear error message and allow retry without losing progress
- **Invalid Domain Configuration**: Validate domain and server addresses for proper format before saving
- **Missing Domain Credentials**: Allow partial configuration saving, warn about incomplete setup
- **Secure Storage**: Custom domain credentials stored in browser's secure KV storage, never exposed in UI after entry
- **Connection Test Failures**: Show specific error messages (authentication failed, wrong port, timeout) with troubleshooting hints
- **Sync Interruptions**: If sync is interrupted, show last successful folder and allow resume
- **Import Format Errors**: Validate JSON structure before importing, show clear error messages for invalid files
- **Export with No Data**: Disable export button when no emails exist, show appropriate message
- **2FA Code Validation**: Show clear error for invalid codes, allow retry without lockout, handle expired codes gracefully
- **2FA Setup Interruption**: Allow user to cancel setup and return later, preserve partial progress
- **Lost Authenticator Device**: Backup codes provide recovery method, clear instructions for account recovery process
- **Time Sync Issues**: Provide troubleshooting guidance if codes consistently fail (device time sync)
- **Backup Code Usage**: Used codes are invalidated immediately, warn when running low on backup codes, allow regeneration
- **2FA Disable Protection**: Require valid 2FA code or backup code to disable 2FA, prevent unauthorized disabling

## Design Direction

The design should evoke feelings of productivity, control, and sophistication. It should feel like a professional tool that's powerful yet approachable, with a modern aesthetic that stands apart from Gmail's standard look while maintaining familiar patterns. The interface should breathe with generous spacing, use subtle animations to guide attention, and employ a distinctive color palette that feels fresh and contemporary.

## Color Selection

A modern, vibrant palette with deep teals and warm accents that convey both professionalism and creativity.

- **Primary Color**: Deep Teal `oklch(0.45 0.12 210)` - Main brand color for primary actions, communicates trust and modern professionalism
- **Secondary Colors**: 
  - Light Teal Background `oklch(0.96 0.02 210)` - Subtle backgrounds for cards and hover states
  - Navy `oklch(0.25 0.08 240)` - Text and important UI elements, conveys depth
- **Accent Color**: Coral `oklch(0.68 0.18 25)` - Attention-grabbing for CTAs (compose button), starred items, and important notifications
- **Foreground/Background Pairings**: 
  - Background (Off-white #FAFBFC `oklch(0.99 0.002 210)`): Navy text `oklch(0.25 0.08 240)` - Ratio 13.2:1 ✓
  - Primary (Deep Teal `oklch(0.45 0.12 210)`): White text `oklch(1 0 0)` - Ratio 6.8:1 ✓
  - Accent (Coral `oklch(0.68 0.18 25)`): White text `oklch(1 0 0)` - Ratio 4.6:1 ✓
  - Card (Pure White `oklch(1 0 0)`): Navy text `oklch(0.25 0.08 240)` - Ratio 14.1:1 ✓

## Font Selection

Typography should convey modern professionalism with excellent readability for extended email reading sessions, using a clean geometric sans-serif for UI and a humanist sans for email content.

- **Typographic Hierarchy**:
  - Logo/App Title: Outfit Bold / 24px / tight letter-spacing (-0.02em)
  - Email Subject (List): Inter SemiBold / 14px / normal line-height (1.4)
  - Email Subject (Reader): Inter Bold / 22px / tight line-height (1.3)
  - Email Body: Inter Regular / 15px / relaxed line-height (1.6)
  - Sender Name: Inter Medium / 14px / normal
  - Timestamp: Inter Regular / 13px / tabular numbers
  - Labels/Badges: Inter Medium / 12px / uppercase / wide letter-spacing (0.05em)
  - Button Text: Inter Medium / 14px / normal
  - Settings Headers: Inter SemiBold / 16px / normal
  - Sidebar Items: Inter Medium / 14px / normal

## Animations

Animations should enhance spatial awareness and provide satisfying feedback while maintaining performance. Use subtle motion for state changes (hover, selection), smooth transitions for view changes (sliding between email list and reader), gentle micro-interactions for actions (starring, archiving), and purposeful loading states. Email list items should have a subtle hover lift, the compose dialog should slide in from bottom-right with backdrop blur, checkboxes should have a satisfying check animation, and navigation between emails should slide horizontally. Keep all animations under 300ms except view transitions (400ms) to maintain snappy feel.

## Component Selection

- **Components**: 
  - **Sidebar**: Custom sidebar with collapsible sections for primary navigation (Inbox, Starred, Sent, Drafts) and labels
  - **Button**: Primary actions (Compose), secondary (Reply, Forward), ghost (list actions)
  - **Sheet/Dialog**: Compose email interface (Sheet on mobile, Dialog on desktop), Filter manager
  - **Input**: Search bar with icon, email composition fields, filter condition values
  - **Textarea**: Email body composition
  - **Checkbox**: Email selection in list view, settings toggles
  - **Badge**: Labels, unread counts, filter status indicators
  - **Avatar**: Sender avatars with fallback initials
  - **Dropdown Menu**: Bulk actions menu, email actions (more options)
  - **Tabs**: Settings categories
  - **Switch**: Toggle settings, enable/disable filters
  - **Select**: Dropdown filters in search, filter condition types, filter actions
  - **Separator**: Visual division in sidebar and settings
  - **Scroll Area**: Email list and reader content, filter list
  - **Popover**: Label picker, quick actions
  - **Command**: Quick keyboard shortcuts dialog (Cmd+K)
  - **Tooltip**: Icon button explanations

- **Customizations**:
  - Custom email list item component with checkbox, avatar, metadata layout
  - Custom toolbar for bulk actions that slides in when selection active
  - Custom compose button (large, floating action button on mobile)
  - Rich text editor toolbar for email composition
  - Custom label color picker component
  - Mobile-optimized swipe gesture handler for archive/delete
  - Custom filter editor with dynamic condition and action builders

- **States**:
  - Buttons: Distinct hover (slight lift + color shift), active (press down), disabled (opacity 40%)
  - Email rows: Hover (background tint), selected (checkbox + background), unread (bold text + indicator)
  - Inputs: Focus (ring + border color), error (red ring + message)
  - Navigation items: Active (background + bold), hover (background tint)

- **Icon Selection**:
  - Compose: PencilSimple or PaperPlaneRight
  - Search: MagnifyingGlass
  - Inbox: Tray or Envelope
  - Starred: Star (filled/outline states)
  - Sent: PaperPlaneTilt
  - Drafts: File or Note
  - Archive: Archive
  - Delete: Trash
  - Reply: ArrowBendUpLeft
  - Forward: ArrowBendUpRight
  - More: DotsThree
  - Settings: Gear
  - Labels: Tag
  - Attachment: Paperclip
  - Mark Read/Unread: Envelope/EnvelopeOpen
  - Important: Warning or Exclamation
  - Filters: Funnel
  - AI/Smart: Sparkle (filled for active features)
  - Add: Plus
  - Remove: X or Trash
  - Confirm: Check
  - AI Actions: MagicWand
  - Domain/Globe: Globe (for custom domain features)
  - Server: HardDrives (for SMTP/IMAP configuration)
  - Security/Lock: Lock (for encryption settings)
  - Sync: ArrowsClockwise (for email synchronization)
  - Import: UploadSimple or FileArrowUp
  - Export: DownloadSimple or FileArrowDown
  - Connection: Lightning (for connection testing)
  - Security: ShieldCheck (for 2FA and security features)
  - QR Code: QrCode (for 2FA setup)
  - Key: Key (for backup codes)

- **Spacing**: 
  - Container padding: p-6 (desktop), p-4 (mobile)
  - Email list gap: gap-1
  - Sidebar items gap: gap-1
  - Section spacing: space-y-6
  - Form fields: space-y-4
  - Inline elements (badges, icons): gap-2

- **Mobile**: 
  - Sidebar transforms to bottom sheet on mobile
  - Compose becomes full-screen sheet
  - Email reader becomes full-screen view with back button
  - Bulk select toolbar sticks to top
  - Search expands to full-width when focused
  - Settings becomes full-screen with back navigation
  - Touch targets minimum 44px height
  - Swipe gestures enabled for archive/delete in email list
