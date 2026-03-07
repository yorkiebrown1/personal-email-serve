# MailForge

A self-hosted, full-featured email client built with React and Node.js. Manage multiple email accounts, compose and receive mail via SMTP/IMAP, and enjoy AI-powered categorisation — all in a clean, responsive UI.

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 19, TypeScript, TailwindCSS v4, Radix UI, TanStack Query |
| Backend | Node.js, Express, Prisma ORM |
| Database | PostgreSQL 16 |
| Cache / Queue | Redis 7, BullMQ |
| Reverse Proxy | Nginx (dev) · Caddy (production, TLS) |
| Container | Docker / Docker Compose |

## Quick Start

### Development

```bash
# 1. Install frontend dependencies
npm install

# 2. Copy environment template and fill in your values
cp .env.example .env

# 3. Start backing services (PostgreSQL + Redis)
docker compose up postgres redis -d

# 4. Start the backend
cd backend && npm install && npm run dev

# 5. Start the frontend dev server (in a separate terminal)
npm run dev
```

The Vite dev server proxies `/api/*` requests to the backend on `localhost:3000`.

### Docker (all-in-one)

```bash
cp .env.example .env        # edit values
docker compose up --build
```

Exposes the app on `http://localhost:80`.

### Production (TLS via Caddy)

```bash
cp .env.example .env
# Set DOMAIN, JWT_SECRET, ENCRYPTION_KEY, POSTGRES_PASSWORD in .env
docker compose -f docker-compose.prod.yml up --build -d
```

Caddy automatically obtains a Let's Encrypt certificate for `$DOMAIN` and serves the app over HTTPS.

## Environment Variables

See [`.env.example`](.env.example) for the full reference. Key variables:

| Variable | Description |
|----------|-------------|
| `POSTGRES_PASSWORD` | PostgreSQL password |
| `REDIS_PASSWORD` | Redis password (leave empty to disable auth) |
| `JWT_SECRET` | 64-char hex string for signing JWTs |
| `ENCRYPTION_KEY` | 32-byte hex string for encrypting SMTP/IMAP credentials |
| `FRONTEND_URL` | Publicly accessible app URL (used for CORS) |
| `DOMAIN` | Domain name for Caddy TLS (prod only) |
| `OPENAI_API_KEY` | Optional — enables AI email categorisation |

## Architecture

```
Browser
  └─▶ Caddy (TLS termination, :443)
        ├─▶ /api/*  ──▶ Backend (Express :3000)
        │                  ├─▶ PostgreSQL  (accounts, emails, labels)
        │                  ├─▶ Redis       (session cache, job queue)
        │                  └─▶ BullMQ workers (SMTP send, IMAP sync)
        └─▶ /*      ──▶ Frontend (Nginx static files)
```

## License

MIT
