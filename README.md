# MailForge — Personal Email Server

A full-stack personal email server built with React + TypeScript (frontend) and Node.js + Express + Prisma (backend).

## Architecture

- **Frontend**: React 19, Vite, Tailwind CSS v4, shadcn/ui, TanStack Query
- **Backend**: Express, Prisma (PostgreSQL), Redis (Bull queues), JWT auth
- **Infrastructure**: Docker Compose (Postgres, Redis, backend)

## Quick Start

```bash
# 1. Clone the repo
git clone https://github.com/YorkieB/personal-email-serve.git
cd personal-email-serve

# 2. Copy environment template
cp .env.example .env
# Edit .env with your secrets (JWT_SECRET, ENCRYPTION_KEY, POSTGRES_PASSWORD)

# 3. Start with Docker Compose
docker compose up -d

# 4. Run database migrations
cd backend && npx prisma migrate deploy
```

## Development

```bash
# Frontend
npm install
npm run dev          # Vite dev server on :5173

# Backend
cd backend
npm install
npx prisma generate
npm run dev          # Express dev server on :3000
```

## Security

- **User passwords**: Hashed with bcrypt (12 rounds)
- **Mail account credentials**: Encrypted with AES-256-CBC at rest
- **Auth**: JWT access tokens (7d) + refresh tokens (30d)
- **Middleware**: Helmet, CORS, rate limiting, Zod input validation

## Project Structure

```
├── src/                  # React frontend
│   ├── api/              # API client
│   ├── components/       # UI components
│   ├── contexts/         # Auth context
│   ├── hooks/            # Custom hooks
│   └── lib/              # Utilities & types
├── backend/
│   ├── src/
│   │   ├── config/       # DB, Redis, mail config
│   │   ├── middleware/    # Auth, rate limiting, validation
│   │   ├── routes/       # API routes
│   │   ├── services/     # SMTP, IMAP, threading
│   │   └── workers/      # Background job processors
│   └── prisma/           # Database schema & migrations
├── docker-compose.yml
└── .github/workflows/    # CI pipeline
```

## License

MIT — see [LICENSE](LICENSE)
