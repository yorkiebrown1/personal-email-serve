# MailForge Backend

Production-ready Node.js/Express backend for MailForge email service.

## Features

- **Attachment Service**: Multer-based file upload with multipart MIME support
- **Email Threading**: Parse In-Reply-To and References headers to group emails into conversations
- **Vacation Responder**: Auto-reply worker with date ranges and sender tracking
- **Rate Limiting**: Redis-backed rate limiter (5 req/min for auth, 100 req/min for API)
- **Security**: JWT authentication, bcrypt password hashing, AES-256 encryption for mail credentials, Helmet, CORS
- **TypeScript**: Full type safety with Zod validation
- **Database**: PostgreSQL with Prisma ORM
- **Queue**: Bull for background jobs with Redis
- **Logging**: Winston for structured logging

## Prerequisites

- Node.js 20+
- PostgreSQL 16+
- Redis 7+

## Installation

```bash
cd backend
npm install
```

## Configuration

Copy `.env.example` to `.env` and configure:

```bash
cp .env.example .env
```

Required environment variables:

- `DATABASE_URL`: PostgreSQL connection string
- `REDIS_URL`: Redis connection string
- `JWT_SECRET`: JWT access token signing secret (64+ characters)
- `JWT_REFRESH_SECRET`: JWT refresh token signing secret (64+ characters, should differ from JWT_SECRET)
- `ENCRYPTION_KEY`: AES-256-CBC key for encrypting stored mail credentials (64 hex characters = 32 bytes)

Generate secure keys:

```bash
# Generate JWT secret
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"

# Generate encryption key
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

## Database Setup

```bash
# Generate Prisma client
npm run prisma:generate

# Run migrations
npm run prisma:migrate

# Or for production
npm run prisma:deploy
```

## Development

```bash
npm run dev
```

Server will start on http://localhost:3000

## Production

```bash
# Build
npm run build

# Start
npm start
```

## Docker

```bash
# Build image
docker build -t mailforge-backend .

# Run container
docker run -p 3000:3000 --env-file .env mailforge-backend
```

## API Endpoints

### Attachments

- `POST /api/attachments/upload` - Upload attachments
- `GET /api/attachments/:id/download` - Download attachment
- `DELETE /api/attachments/:id` - Delete attachment
- `GET /api/attachments/email/:emailId` - Get email attachments

### Emails & Threading

- `GET /api/emails` - List emails
- `GET /api/emails/:id` - Get email by ID
- `PATCH /api/emails/:id` - Update email
- `DELETE /api/emails/:id` - Delete email
- `POST /api/emails/bulk` - Bulk operations
- `GET /api/emails/threads` - List email threads
- `GET /api/emails/threads/:threadId` - Get thread by ID

## Architecture

```
backend/
├── src/
│   ├── config/          # Database, Redis, Mail config
│   ├── middleware/      # Auth, rate limiting, validation, error handling
│   ├── models/          # Prisma models (defined in schema.prisma)
│   ├── routes/          # API route handlers
│   ├── services/        # Business logic (Attachment, Threading)
│   ├── workers/         # Background jobs (Vacation responder)
│   ├── utils/           # Encryption, logging, validation
│   └── app.ts           # Express app entry point
├── prisma/
│   └── schema.prisma    # Database schema
├── uploads/             # Uploaded files (gitignored)
├── logs/                # Application logs (gitignored)
└── Dockerfile
```

## Rate Limiting

- Auth endpoints (`/api/auth/*`): 5 requests/minute
- API endpoints (`/api/*`): 100 requests/minute
- Backed by Redis for distributed rate limiting

## Security Features

- User passwords hashed with **bcrypt** (12 rounds)
- Mail account IMAP/SMTP credentials encrypted with **AES-256-CBC** at rest
- JWT access tokens (7d) signed with `JWT_SECRET`
- JWT refresh tokens (30d) signed with separate `JWT_REFRESH_SECRET`
- Refresh token blacklisting via Redis on logout
- Rate limiting to prevent abuse
- Helmet.js for HTTP security headers
- CORS configuration
- Input validation with Zod
- Secure file upload with type validation

## License

MIT
