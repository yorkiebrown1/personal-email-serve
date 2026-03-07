# Backend & Frontend Integration Guide

This guide explains how to run the MailForge backend and integrate it with the frontend.

## Quick Start

### 1. Backend Setup

```bash
cd backend

# Install dependencies
npm install

# Configure environment
cp .env.example .env
# Edit .env with your database and Redis credentials

# Generate encryption key (required)
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
# Copy output to ENCRYPTION_KEY in .env

# Generate JWT secret (required)
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
# Copy output to JWT_SECRET in .env

# Setup database
npm run prisma:generate
npm run prisma:migrate

# Start development server
npm run dev
```

Backend will start on http://localhost:3000

### 2. Frontend Setup

```bash
cd ..

# Install dependencies (if not already done)
npm install

# Configure API URL
echo "VITE_API_URL=http://localhost:3000/api" > .env

# Start development server
npm run dev
```

Frontend will start on http://localhost:5173

## Architecture Overview

```
┌─────────────────────────────────────────────────────────────┐
│                    Frontend (React/Vite)                     │
│                  http://localhost:5173                       │
│                                                               │
│  ┌──────────────────────────────────────────────────────┐   │
│  │          frontend/src/api/client.ts                   │   │
│  │  - Complete TypeScript API client                    │   │
│  │  - Automatic token refresh                           │   │
│  │  - Error handling                                    │   │
│  └──────────────────┬───────────────────────────────────┘   │
└────────────────────┼────────────────────────────────────────┘
                     │ HTTP/REST
                     │
┌────────────────────▼────────────────────────────────────────┐
│                Backend (Node.js/Express)                     │
│               http://localhost:3000                          │
│                                                               │
│  ┌──────────────────────────────────────────────────────┐   │
│  │  Middleware Stack                                     │   │
│  │  - CORS                                               │   │
│  │  - Helmet (Security)                                 │   │
│  │  - Rate Limiting (Redis-backed)                      │   │
│  │    * Auth: 5 req/min                                 │   │
│  │    * API: 100 req/min                                │   │
│  │  - JWT Authentication                                │   │
│  │  - Error Handler                                     │   │
│  └──────────────────────────────────────────────────────┘   │
│                                                               │
│  ┌──────────────────────────────────────────────────────┐   │
│  │  Core Services                                        │   │
│  │  - AttachmentService (Multer, file upload)           │   │
│  │  - ThreadingService (email threading)                │   │
│  └──────────────────────────────────────────────────────┘   │
│                                                               │
│  ┌──────────────────────────────────────────────────────┐   │
│  │  Workers (Bull/Redis)                                 │   │
│  │  - Vacation Responder (auto-reply)                   │   │
│  └──────────────────────────────────────────────────────┘   │
│                                                               │
└─────────────┬──────────────────┬──────────────────┬──────────┘
              │                  │                  │
       ┌──────▼──────┐   ┌──────▼──────┐   ┌──────▼──────┐
       │ PostgreSQL  │   │    Redis    │   │  File       │
       │   Database  │   │   Cache +   │   │  Storage    │
       │             │   │   Queue     │   │  (uploads)  │
       └─────────────┘   └─────────────┘   └─────────────┘
```

## API Endpoints

### Attachments
- `POST /api/attachments/upload` - Upload files
- `GET /api/attachments/:id/download` - Download file
- `DELETE /api/attachments/:id` - Delete file
- `GET /api/attachments/email/:emailId` - Get email attachments

### Emails & Threading
- `GET /api/emails` - List emails (with filtering)
- `GET /api/emails/:id` - Get email by ID
- `PATCH /api/emails/:id` - Update email
- `DELETE /api/emails/:id` - Delete email
- `POST /api/emails/bulk` - Bulk operations
- `GET /api/emails/threads` - List email threads
- `GET /api/emails/threads/:threadId` - Get thread details

## Key Features Implemented

### 1. Attachment Service
- **Multer Integration**: Handles multipart/form-data uploads
- **File Storage**: Stores files in `backend/uploads/` directory
- **Security**: Validates file types and enforces 25MB size limit
- **Metadata**: Tracks filename, MIME type, size in database
- **Download**: Streams files with proper Content-Type headers
- **MIME Support**: Formats attachments for email sending

**Usage Example:**
```typescript
// Frontend
const files = [file1, file2];
const { attachments } = await apiClient.uploadAttachments(files);

// Backend auto-generates unique filenames and stores metadata
```

### 2. Threading Service
- **Header Parsing**: Extracts In-Reply-To and References headers
- **Thread Grouping**: Groups related emails into conversations
- **Subject Matching**: Falls back to subject-based threading
- **Thread Metadata**: Tracks participants, unread count, starred status
- **Endpoints**: 
  - `GET /api/emails/threads` - List all threads
  - `GET /api/emails/threads/:threadId` - Get specific thread

**Threading Algorithm:**
1. Check In-Reply-To header → find parent email's thread
2. Check References header → find any referenced email's thread
3. Fallback to normalized subject matching (remove Re:, Fwd:)
4. Create new thread if no match found

### 3. Vacation Responder Worker
- **Bull Queue**: Processes auto-reply jobs asynchronously
- **Date Range**: Only replies during vacation period (startDate - endDate)
- **Once Per Sender**: Tracks replies to prevent spam
- **Settings Integration**: Reads from Settings.vacationResponder
- **Transactional**: Uses user's SMTP account to send replies

**Configuration:**
```typescript
await apiClient.updateSettings({
  vacationResponder: {
    enabled: true,
    startDate: '2024-12-20',
    endDate: '2024-12-30',
    message: 'I am currently out of office...',
    subject: 'Out of Office Auto-Reply'
  }
});
```

### 4. Rate Limiter
- **Redis-Backed**: Distributed rate limiting
- **Dual Limits**:
  - Auth endpoints (`/api/auth/*`): 5 requests/minute
  - API endpoints (`/api/*`): 100 requests/minute
- **Global Application**: Applied to all routes via middleware
- **Response**: Returns 429 with retry-after header

## Database Schema

The Prisma schema includes:

- **User**: User accounts with authentication
- **Email**: Email messages with threading support
- **Label**: Custom labels for organization
- **Filter**: Automated email rules
- **Settings**: User preferences and vacation responder config
- **MailAccount**: SMTP/IMAP account credentials (encrypted)
- **Attachment**: File metadata
- **VacationReply**: Tracks vacation auto-replies
- **SyncLog**: Email sync history

## Security Features

### Encryption
- **AES-256-CBC**: Used for storing email passwords
- **Initialization Vector**: Unique IV for each encryption
- **Environment Key**: 32-byte key stored in environment variable

### Authentication
- **JWT Tokens**: Signed with HS256
- **Access Token**: 7-day expiry
- **Refresh Token**: 30-day expiry (optional)
- **Automatic Refresh**: Frontend handles 401 responses

### Rate Limiting
- **Redis Store**: Persistent rate limit tracking
- **Per-IP**: Limits applied per client IP address
- **Configurable**: Easy to adjust limits in middleware

### Headers
- **Helmet**: Sets security headers (CSP, XSS protection, etc.)
- **CORS**: Configured for frontend origin
- **Content-Type**: Validated on all requests

## Development Workflow

### Adding a New Endpoint

1. **Define Route** in `backend/src/routes/`:
```typescript
router.post('/my-endpoint', authenticateToken, async (req, res) => {
  // Implementation
});
```

2. **Add to App** in `backend/src/app.ts`:
```typescript
import myRouter from './routes/my-route';
app.use('/api/my-route', myRouter);
```

3. **Update API Client** in `frontend/src/api/client.ts`:
```typescript
async myEndpoint(data: MyData): Promise<MyResponse> {
  return this.request('/my-route/my-endpoint', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}
```

4. **Add Type Definitions** in client:
```typescript
export interface MyData { /* ... */ }
export interface MyResponse { /* ... */ }
```

### Testing

```bash
# Backend
cd backend
npm run build  # Check for TypeScript errors
npm run dev    # Start server

# Test endpoints
curl http://localhost:3000/health

# Frontend
cd ..
npm run dev    # Start frontend

# Test in browser at http://localhost:5173
```

## Production Deployment

### Docker

```bash
# Build backend image
cd backend
docker build -t mailforge-backend .

# Run with environment variables
docker run -p 3000:3000 \
  -e DATABASE_URL="postgresql://..." \
  -e REDIS_URL="redis://..." \
  -e JWT_SECRET="..." \
  -e ENCRYPTION_KEY="..." \
  mailforge-backend
```

### Environment Variables

Required for production:
- `NODE_ENV=production`
- `DATABASE_URL` - PostgreSQL connection string
- `REDIS_URL` - Redis connection string
- `JWT_SECRET` - 64+ character random string
- `ENCRYPTION_KEY` - 64 hex character string (32 bytes)
- `FRONTEND_URL` - Frontend URL for CORS

Optional:
- `PORT` - Server port (default: 3000)
- `LOG_LEVEL` - Logging level (default: info)
- `OPENAI_API_KEY` - For AI features

## Troubleshooting

### Backend won't start
- Check PostgreSQL is running
- Check Redis is running
- Verify .env file has all required variables
- Run `npm run prisma:generate` if Prisma client errors

### Rate limiting not working
- Ensure Redis is connected
- Check Redis connection in logs
- Verify REDIS_URL is correct

### File uploads fail
- Check `backend/uploads/` directory exists
- Verify write permissions
- Check file size (max 25MB)

### Frontend can't connect
- Verify backend is running on correct port
- Check VITE_API_URL in frontend .env
- Check CORS configuration in backend
- Open browser console for detailed errors

## Next Steps

1. Add authentication routes (login, register, logout)
2. Implement remaining CRUD routes (labels, filters, settings)
3. Add IMAP/SMTP services for email sync and sending
4. Integrate AI categorization worker
5. Add real-time updates with WebSockets
6. Implement search functionality
7. Add email composition and sending

## Resources

- Backend README: `backend/README.md`
- API Client Usage: `frontend/API_CLIENT_USAGE.md`
- Architecture Doc: `COMPLETE_BACKEND_ARCHITECTURE.md`
- Security Guide: `SECURITY.md`
