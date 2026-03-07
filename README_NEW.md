# 📧 MailForge - Personal Email Service

<div align="center">

**A complete, production-ready personal email service with Gmail-like features**

![TypeScript](https://img.shields.io/badge/TypeScript-007ACC?style=flat-square&logo=typescript&logoColor=white)
![React](https://img.shields.io/badge/React-20232A?style=flat-square&logo=react&logoColor=61DAFB)
![Tailwind CSS](https://img.shields.io/badge/Tailwind-38B2AC?style=flat-square&logo=tailwind-css&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-339933?style=flat-square&logo=node.js&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-316192?style=flat-square&logo=postgresql&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-2496ED?style=flat-square&logo=docker&logoColor=white)

</div>

---

## 🌟 Features

### ✨ Complete Email Management
- **Full Email Client Interface** - Gmail-like UI with inbox, sent, drafts, trash, and archive
- **Email Composition** - Rich text editor with formatting, attachments, CC/BCC support
- **Email Threading** - Conversation view for related emails
- **Search & Filters** - Full-text search with advanced filtering
- **Labels & Organization** - Custom labels with color coding and bulk operations
- **Star & Important** - Flag priority emails for quick access

### 🤖 AI-Powered Features
- **Smart Labels** - Automatic email categorization using AI (Work, Finance, Shopping, Travel, etc.)
- **Intelligent Categorization** - OpenAI/Claude integration for content analysis
- **Confidence Scoring** - Only shows AI categories with >70% confidence
- **Custom Smart Labels** - Create your own AI-powered labels with keywords

### ⚙️ Advanced Settings
- **Display Preferences** - Comfortable/compact/spacious density, conversation view, reading pane
- **Undo Send** - Cancel emails within 5/10/20/30 seconds after sending
- **Email Signature** - Rich text signature with HTML formatting
- **Vacation Responder** - Auto-reply for out-of-office periods
- **Custom Domain** - Configure your own SMTP/IMAP mail servers
- **Import/Export** - Backup and restore emails as JSON

### 🔧 Filters & Rules
- **Automated Organization** - Create rules to auto-process incoming emails
- **Flexible Conditions** - Match by from, to, subject, body, attachments
- **Multiple Actions** - Mark read, star, archive, delete, apply labels, mark important
- **Match Logic** - AND/OR condition matching
- **Enable/Disable** - Toggle filters on/off without deleting

### 🔒 Security & Integration
- **Custom Domain Support** - Full SMTP/IMAP configuration with auth methods (Basic, OAuth2, API Key)
- **Connection Testing** - Test mail server connections before saving
- **Password Encryption** - AES-256 encryption for stored credentials
- **Auto-Detection** - Smart detection for Gmail, Yahoo, Outlook with setup hints
- **Validation** - Inline validation for domains, ports, email formats

### 📊 Mail Server Integration
- **SMTP/IMAP Configuration** - Complete mail server setup interface
- **Connection Testing** - Real-time validation of server credentials
- **Sync Status** - Monitor last sync time and status
- **Error Reporting** - Detailed error messages for troubleshooting

---

## 🚀 Quick Start

### Frontend Development (Current Environment)

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Build for production
npm run build
```

The frontend is fully functional with all features working using the Spark runtime SDK for persistence and AI features.

### Full Production Deployment (Backend + Frontend)

For a complete email service with real SMTP/IMAP integration, see the comprehensive guides:

1. **[Complete Backend Architecture](./COMPLETE_BACKEND_ARCHITECTURE.md)** - Full production deployment guide
2. **[Backend Integration](./BACKEND_INTEGRATION.md)** - API integration and security
3. **[Quick Setup Script](./setup.sh)** - Automated deployment

```bash
# Run automated setup
chmod +x setup.sh
./setup.sh
```

---

## ⚙️ Environment Setup

Two separate `.env` files are required — one for the frontend (Vite), one for the backend (Node.js).

### Frontend (`/.env.local`)

Copy from the root example and set the backend URL:

```bash
cp .env.example .env.local
```

| Variable | Description | Default |
|---|---|---|
| `VITE_API_URL` | Full URL of the backend API | `http://localhost:3000/api` |

> Vite only exposes variables prefixed with `VITE_` to the browser bundle. This is the only variable the frontend needs.

### Backend (`/backend/.env`)

Copy from the backend example and fill in every value:

```bash
cp backend/.env.example backend/.env
```

| Variable | Required | Description |
|---|---|---|
| `DATABASE_URL` | Yes | PostgreSQL connection string |
| `REDIS_URL` | Yes | Redis connection string |
| `JWT_SECRET` | Yes | 64-character hex string — generate with `node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"` |
| `ENCRYPTION_KEY` | Yes | 32-byte (64 hex chars) key for AES-256 — generate with `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` |
| `FRONTEND_URL` | Yes | URL of the frontend (for CORS) |
| `NODE_ENV` | Yes | `development` or `production` |
| `PORT` | No | Backend port (default `3000`) |
| `REDIS_PASSWORD` | No | Redis password if auth is enabled |
| `DEFAULT_SMTP_HOST` | No | Fallback SMTP host (default `smtp.gmail.com`) |
| `DEFAULT_IMAP_HOST` | No | Fallback IMAP host (default `imap.gmail.com`) |
| `OPENAI_API_KEY` | No | Enables AI email categorization worker |
| `LOG_LEVEL` | No | Winston log level: `error`, `warn`, `info`, `debug` (default `info`) |

---

## 📁 Project Structure

```
mailforge/
├── src/
│   ├── components/           # React components
│   │   ├── ui/              # Shadcn UI components (40+)
│   │   ├── EmailSidebar.tsx
│   │   ├── EmailListView.tsx
│   │   ├── EmailReader.tsx
│   │   ├── ComposeDialog.tsx
│   │   ├── SettingsDialog.tsx
│   │   ├── FilterManager.tsx
│   │   ├── SmartLabelManager.tsx
│   │   ├── MailServerDialog.tsx
│   │   └── ...
│   ├── lib/                 # Utilities and types
│   │   ├── types.ts         # TypeScript interfaces
│   │   ├── email-utils.ts   # Email operations
│   │   ├── filter-utils.ts  # Filter processing
│   │   ├── ai-categorization.ts
│   │   ├── domain-validation.ts
│   │   └── api-client.ts
│   ├── hooks/               # Custom React hooks
│   ├── App.tsx              # Main application
│   └── index.css            # Tailwind + theme
├── backend/                 # Backend services (for production)
│   ├── src/
│   │   ├── routes/         # API endpoints
│   │   ├── services/       # Business logic
│   │   ├── workers/        # Background jobs
│   │   └── models/         # Database models
│   └── prisma/             # Database schema
├── COMPLETE_BACKEND_ARCHITECTURE.md
├── BACKEND_INTEGRATION.md
├── PRD.md
├── setup.sh
└── docker-compose.yml
```

---

## 🛠 Technology Stack

### Frontend
- **React 19** - UI framework
- **TypeScript** - Type safety
- **Tailwind CSS 4** - Styling
- **Shadcn UI v4** - Component library (40+ components)
- **Framer Motion** - Animations
- **Phosphor Icons** - Icon system
- **Spark Runtime** - Persistence & AI features

### Backend (Production)
- **Node.js 20+** - Runtime
- **Express.js** - API framework
- **PostgreSQL 16** - Primary database
- **Redis 7** - Queue & cache
- **Prisma** - ORM
- **Bull** - Job queue for workers
- **Nodemailer** - SMTP sending
- **node-imap** - IMAP sync
- **OpenAI API** - AI categorization

### Infrastructure
- **Docker & Docker Compose** - Containerization
- **Caddy** - Reverse proxy + auto-HTTPS
- **PM2** - Process management
- **DigitalOcean** - Hosting platform

---

## 📖 Documentation

### User Guides
- **[Product Requirements Document (PRD)](./PRD.md)** - Complete feature specifications
- **[Security Guidelines](./SECURITY.md)** - Security best practices

### Developer Guides
- **[Complete Backend Architecture](./COMPLETE_BACKEND_ARCHITECTURE.md)** - System architecture, database schema, API endpoints, workers
- **[Backend Integration](./BACKEND_INTEGRATION.md)** - API client, authentication, encryption
- **[Setup Script Usage](./setup.sh)** - Automated deployment guide

### API Documentation
All API endpoints are documented in `COMPLETE_BACKEND_ARCHITECTURE.md` including:
- Authentication (`/api/auth/*`)
- Email operations (`/api/emails/*`)
- Labels (`/api/labels/*`)
- Filters (`/api/filters/*`)
- Settings (`/api/settings/*`)
- AI features (`/api/ai/*`)
- Import/Export (`/api/export/*`, `/api/import/*`)

---

## 🎨 Design Principles

### Visual Design
- **Modern & Professional** - Clean interface that conveys reliability
- **Distinctive Palette** - Deep teal primary, coral accents, off-white backgrounds
- **Typography** - Inter for UI, Outfit for branding
- **Generous Spacing** - Breathing room for comfortable reading
- **Subtle Animations** - Purposeful motion under 300ms

### User Experience
- **Familiar Patterns** - Gmail-like interface that users already understand
- **Progressive Enhancement** - Core features work without AI/backend
- **Mobile-First** - Responsive design from 320px to 4K
- **Keyboard Shortcuts** - Power user features
- **Error Forgiveness** - Clear error messages, undo options, autosave

---

## 🚀 Deployment Options

### Option 1: Frontend Only (Current State)
Deploy the React frontend as-is using the Spark runtime for persistence and AI features. Perfect for personal use without managing servers.

**Deploy to:**
- GitHub Pages
- Netlify
- Vercel
- Cloudflare Pages

### Option 2: Full Production Stack
Deploy complete backend with real SMTP/IMAP integration on your own server.

**Requirements:**
- DigitalOcean Droplet (2 vCPU, 4GB RAM, $24/month)
- Domain name with DNS access
- SMTP/IMAP server or email provider

**Follow the guide:**
```bash
./setup.sh
```

See `COMPLETE_BACKEND_ARCHITECTURE.md` for detailed instructions.

---

## 🔐 Security Features

- ✅ **Password Encryption** - AES-256-CBC encryption for stored credentials
- ✅ **JWT Authentication** - Secure API authentication with tokens
- ✅ **HTTPS/TLS** - Automatic SSL with Let's Encrypt via Caddy
- ✅ **Environment Variables** - Secrets stored securely, never committed
- ✅ **SQL Injection Prevention** - Prisma ORM with parameterized queries
- ✅ **XSS Protection** - React's built-in escaping + CSP headers
- ✅ **Rate Limiting** - API throttling to prevent abuse
- ✅ **Input Validation** - Zod schemas for all user inputs

---

## 🧪 Testing Features

### Generate Test Emails
Use the built-in sample email generator to create realistic test data:

1. Click "Generate Samples" in the sidebar
2. Select categories (Work, Personal, Shopping, etc.)
3. Choose quantity (10-100 emails)
4. AI generates realistic emails with proper threading

### Connection Testing
Test your mail server configuration before saving:

1. Navigate to Settings → Domain
2. Configure SMTP/IMAP settings
3. Click "Test Connection"
4. View detailed success/failure results

---

## 📱 iOS App Development

The backend API is designed to support mobile clients. To build the iOS app:

### Technology Options

**Option 1: React Native**
- Share code with web frontend
- Use same API client
- Faster development

**Option 2: Native Swift**
- Best performance
- Native iOS features
- SwiftUI for modern UI

### Required Features
- Push notifications for new emails
- Background sync
- Touch ID / Face ID authentication
- Swipe gestures (archive/delete)
- Share extension (send from other apps)
- Today widget (unread count)

See `COMPLETE_BACKEND_ARCHITECTURE.md` for iOS development guide.

---

## 🤝 Contributing

This is a personal email service project. If you'd like to use it for your own email:

1. Fork the repository
2. Follow the deployment guide
3. Configure with your domain and credentials
4. Customize to your needs

---

## 📄 License

MIT License - see [LICENSE](./LICENSE) file for details.

Copyright (c) 2024 MailForge

---

## 🙏 Acknowledgments

- **Shadcn UI** - Beautiful, accessible component library
- **Tailwind CSS** - Utility-first CSS framework
- **Phosphor Icons** - Flexible icon family
- **OpenAI** - AI categorization capabilities
- **Spark Runtime** - Persistence and AI features

---

## 📞 Support

For issues, questions, or feature requests:

1. Check the documentation in `COMPLETE_BACKEND_ARCHITECTURE.md`
2. Review `BACKEND_INTEGRATION.md` for API details
3. Read `PRD.md` for feature specifications
4. Open an issue with detailed information

---

<div align="center">

**Built with ❤️ for people who want control of their email**

⭐ Star this repo if you find it useful!

</div>
