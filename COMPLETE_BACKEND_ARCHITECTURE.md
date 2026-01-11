# Complete Backend Architecture for MailForge Production Deployment

This document provides a comprehensive guide for implementing a full production-ready email service backend on DigitalOcean, including all the infrastructure, APIs, and services required.

## Table of Contents

1. [System Architecture](#system-architecture)
2. [Technology Stack](#technology-stack)
3. [Infrastructure Setup](#infrastructure-setup)
4. [Backend Services](#backend-services)
5. [Database Schema](#database-schema)
6. [API Endpoints](#api-endpoints)
7. [Email Workers](#email-workers)
8. [Security Implementation](#security-implementation)
9. [Docker Setup](#docker-setup)
10. [Deployment Guide](#deployment-guide)

---

## System Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                         Load Balancer (Nginx/Caddy)             │
│                         SSL/TLS Termination                      │
└───────────────────┬──────────────────────┬──────────────────────┘
                    │                       │
        ┌───────────▼─────────┐  ┌─────────▼──────────┐
        │   Frontend (React)  │  │  Backend API       │
        │   Nginx Static      │  │  Node.js/Express   │
        └─────────────────────┘  └──────┬─────────────┘
                                        │
                    ┌───────────────────┼───────────────────┐
                    │                   │                   │
         ┌──────────▼─────────┐  ┌─────▼──────┐  ┌───────▼────────┐
         │   PostgreSQL DB    │  │   Redis    │  │  Email Workers │
         │   User data        │  │   Queue    │  │  Bull/Agenda   │
         │   Emails           │  │   Cache    │  │  IMAP Sync     │
         └────────────────────┘  └────────────┘  └────────────────┘
                                                          │
                                                  ┌───────▼────────┐
                                                  │  Mail Servers  │
                                                  │  SMTP/IMAP     │
                                                  └────────────────┘
```

---

## Technology Stack

### Backend
- **Runtime**: Node.js 20+ LTS
- **Framework**: Express.js 4.x
- **Language**: TypeScript 5.x
- **Authentication**: Passport.js + JWT
- **Email**: Nodemailer + node-imap
- **Queue**: Bull (Redis-backed)
- **Validation**: Zod
- **ORM**: Prisma or TypeORM

### Database
- **Primary DB**: PostgreSQL 16
- **Cache/Queue**: Redis 7

### Infrastructure
- **Container**: Docker + Docker Compose
- **Reverse Proxy**: Caddy (auto HTTPS) or Nginx
- **Process Manager**: PM2
- **Platform**: DigitalOcean Droplet or App Platform

### Security
- **Encryption**: crypto (AES-256-CBC)
- **Password Hash**: bcrypt
- **SSL/TLS**: Let's Encrypt
- **Secrets**: Environment variables + Vault (optional)

---

## Infrastructure Setup

### 1. DigitalOcean Droplet Setup

**Recommended Specs:**
- Droplet: 2 vCPU, 4GB RAM ($24/month)
- Storage: 80GB SSD
- Region: Choose closest to your location
- OS: Ubuntu 22.04 LTS

**Initial Setup:**

```bash
# SSH into your droplet
ssh root@your-droplet-ip

# Update system
apt update && apt upgrade -y

# Install Docker
curl -fsSL https://get.docker.com -o get-docker.sh
sh get-docker.sh

# Install Docker Compose
apt install docker-compose-plugin -y

# Install Node.js (for local development)
curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
apt install -y nodejs

# Install PM2 globally
npm install -g pm2

# Create app user (security best practice)
adduser mailforge
usermod -aG docker mailforge
su - mailforge
```

### 2. DNS Configuration

**Required DNS Records:**

```
Type    Name                Value                   TTL
A       mail.yourdomain.com your-droplet-ip         300
A       @                   your-droplet-ip         300
MX      @                   mail.yourdomain.com     300 (Priority: 10)
TXT     @                   v=spf1 mx ~all          300
TXT     _dmarc              v=DMARC1; p=none        300
CNAME   www                 yourdomain.com          300
```

**DKIM Setup** (required for email deliverability):
```bash
# Generate DKIM keys
opendkim-genkey -t -s mail -d yourdomain.com

# Add public key to DNS as TXT record
# mail._domainkey.yourdomain.com
```

---

## Backend Services

### Project Structure

```
backend/
├── src/
│   ├── config/
│   │   ├── database.ts
│   │   ├── redis.ts
│   │   └── mail.ts
│   ├── middleware/
│   │   ├── auth.ts
│   │   ├── validation.ts
│   │   └── errorHandler.ts
│   ├── models/
│   │   ├── User.ts
│   │   ├── Email.ts
│   │   ├── Label.ts
│   │   └── Filter.ts
│   ├── routes/
│   │   ├── auth.ts
│   │   ├── emails.ts
│   │   ├── labels.ts
│   │   ├── filters.ts
│   │   └── settings.ts
│   ├── services/
│   │   ├── EmailService.ts
│   │   ├── IMAPService.ts
│   │   ├── SMTPService.ts
│   │   ├── AIService.ts
│   │   └── QueueService.ts
│   ├── workers/
│   │   ├── emailSync.worker.ts
│   │   ├── sendEmail.worker.ts
│   │   └── aiCategorization.worker.ts
│   ├── utils/
│   │   ├── encryption.ts
│   │   ├── validation.ts
│   │   └── logger.ts
│   └── app.ts
├── prisma/
│   └── schema.prisma
├── Dockerfile
├── docker-compose.yml
├── .env.example
└── package.json
```

---

## Database Schema

### Prisma Schema (schema.prisma)

```prisma
datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

generator client {
  provider = "prisma-client-js"
}

model User {
  id            Int       @id @default(autoincrement())
  email         String    @unique
  passwordHash  String
  name          String?
  createdAt     DateTime  @default(now())
  updatedAt     DateTime  @updatedAt
  
  emails        Email[]
  labels        Label[]
  filters       Filter[]
  settings      Settings?
  mailAccounts  MailAccount[]
  
  @@map("users")
}

model Email {
  id              Int       @id @default(autoincrement())
  userId          Int
  user            User      @relation(fields: [userId], references: [id], onDelete: Cascade)
  
  messageId       String    @unique
  from            Json      // {name: string, email: string}
  to              Json      // string[]
  cc              Json?     // string[]
  bcc             Json?     // string[]
  subject         String
  body            String    @db.Text
  snippet         String?
  timestamp       DateTime
  
  read            Boolean   @default(false)
  starred         Boolean   @default(false)
  important       Boolean   @default(false)
  folder          String    @default("inbox")
  
  hasAttachments  Boolean   @default(false)
  attachments     Json?     // Attachment[]
  
  aiCategory      String?
  aiConfidence    Float?
  
  labels          EmailLabel[]
  
  createdAt       DateTime  @default(now())
  updatedAt       DateTime  @updatedAt
  
  @@index([userId, folder])
  @@index([userId, timestamp])
  @@index([userId, read])
  @@map("emails")
}

model Label {
  id          Int       @id @default(autoincrement())
  userId      Int
  user        User      @relation(fields: [userId], references: [id], onDelete: Cascade)
  
  name        String
  color       String
  isSmart     Boolean   @default(false)
  description String?
  
  emails      EmailLabel[]
  
  createdAt   DateTime  @default(now())
  updatedAt   DateTime  @updatedAt
  
  @@unique([userId, name])
  @@map("labels")
}

model EmailLabel {
  emailId     Int
  email       Email     @relation(fields: [emailId], references: [id], onDelete: Cascade)
  labelId     Int
  label       Label     @relation(fields: [labelId], references: [id], onDelete: Cascade)
  
  @@id([emailId, labelId])
  @@map("email_labels")
}

model Filter {
  id          Int       @id @default(autoincrement())
  userId      Int
  user        User      @relation(fields: [userId], references: [id], onDelete: Cascade)
  
  name        String
  enabled     Boolean   @default(true)
  conditions  Json      // FilterCondition[]
  matchAll    Boolean   @default(true)
  actions     Json      // FilterAction[]
  
  createdAt   DateTime  @default(now())
  updatedAt   DateTime  @updatedAt
  
  @@map("filters")
}

model Settings {
  id              Int       @id @default(autoincrement())
  userId          Int       @unique
  user            User      @relation(fields: [userId], references: [id], onDelete: Cascade)
  
  displayDensity  String    @default("comfortable")
  conversationView Boolean  @default(true)
  readingPane     Boolean   @default(false)
  emailsPerPage   Int       @default(50)
  autoAdvance     String    @default("archive")
  signature       String?   @db.Text
  undoSendDelay   Int       @default(10)
  
  vacationResponder Json?   // VacationResponder config
  
  createdAt       DateTime  @default(now())
  updatedAt       DateTime  @updatedAt
  
  @@map("settings")
}

model MailAccount {
  id              Int       @id @default(autoincrement())
  userId          Int
  user            User      @relation(fields: [userId], references: [id], onDelete: Cascade)
  
  domain          String
  displayName     String?
  
  smtpHost        String
  smtpPort        Int
  smtpUsername    String
  smtpPasswordEnc String    // Encrypted password
  smtpEncryption  String
  smtpAuthMethod  String    @default("basic")
  
  imapHost        String
  imapPort        Int
  imapUsername    String
  imapPasswordEnc String    // Encrypted password
  imapEncryption  String
  
  enabled         Boolean   @default(true)
  lastSync        DateTime?
  
  createdAt       DateTime  @default(now())
  updatedAt       DateTime  @updatedAt
  
  @@map("mail_accounts")
}

model SyncLog {
  id            Int       @id @default(autoincrement())
  accountId     Int
  status        String    // success, error
  emailsSynced  Int       @default(0)
  errorMessage  String?   @db.Text
  syncedAt      DateTime  @default(now())
  
  @@index([accountId, syncedAt])
  @@map("sync_logs")
}
```

---

## API Endpoints

### Authentication

```typescript
// POST /api/auth/register
{
  "email": "user@example.com",
  "password": "secure-password",
  "name": "John Doe"
}

// POST /api/auth/login
{
  "email": "user@example.com",
  "password": "secure-password"
}
// Returns: { token: "jwt-token", user: {...} }

// POST /api/auth/refresh
// Authorization: Bearer <refresh-token>

// POST /api/auth/logout
```

### Emails

```typescript
// GET /api/emails
// Query params: folder, labelId, page, limit, search, unread, starred
// Returns: { emails: Email[], total: number, page: number }

// GET /api/emails/:id
// Returns: Email with full body content

// POST /api/emails
// Send new email or save draft
{
  "to": ["recipient@example.com"],
  "cc": ["cc@example.com"],
  "bcc": ["bcc@example.com"],
  "subject": "Subject line",
  "body": "<p>HTML content</p>",
  "isDraft": false,
  "attachments": [...]
}

// PATCH /api/emails/:id
// Update email properties (read, starred, folder, labels)
{
  "read": true,
  "starred": false,
  "folder": "archive",
  "labels": ["label-id-1", "label-id-2"]
}

// DELETE /api/emails/:id
// Permanently delete email

// POST /api/emails/bulk
// Bulk operations
{
  "emailIds": ["id1", "id2"],
  "action": "archive" | "delete" | "markRead" | "markUnread" | "addLabel",
  "value": "label-id" // Optional, for addLabel action
}

// GET /api/emails/search
// Query params: q (search query)
// Full-text search across from, to, subject, body
```

### Labels

```typescript
// GET /api/labels
// Returns: Label[]

// POST /api/labels
{
  "name": "Work",
  "color": "#FF5733",
  "isSmart": false,
  "description": "Work-related emails"
}

// PUT /api/labels/:id
{
  "name": "Updated Name",
  "color": "#00FF00"
}

// DELETE /api/labels/:id
```

### Filters

```typescript
// GET /api/filters
// Returns: Filter[]

// POST /api/filters
{
  "name": "Auto-archive newsletters",
  "enabled": true,
  "matchAll": false,
  "conditions": [
    {
      "type": "from",
      "matchType": "contains",
      "value": "newsletter"
    }
  ],
  "actions": [
    {
      "type": "archive"
    },
    {
      "type": "addLabel",
      "value": "label-id"
    }
  ]
}

// PUT /api/filters/:id
// Update filter

// DELETE /api/filters/:id

// PATCH /api/filters/:id/toggle
{
  "enabled": true
}
```

### Settings

```typescript
// GET /api/settings
// Returns: Settings

// PUT /api/settings
{
  "displayDensity": "comfortable",
  "conversationView": true,
  "signature": "<p>Best regards,<br>John</p>",
  "undoSendDelay": 10
}

// POST /api/settings/domain
{
  "domain": "yourdomain.com",
  "displayName": "John Doe",
  "smtp": {
    "host": "smtp.yourdomain.com",
    "port": 587,
    "username": "john@yourdomain.com",
    "password": "encrypted-password",
    "encryption": "tls",
    "authMethod": "basic"
  },
  "imap": {
    "host": "imap.yourdomain.com",
    "port": 993,
    "username": "john@yourdomain.com",
    "password": "encrypted-password",
    "encryption": "ssl"
  }
}

// POST /api/settings/test-connection
// Test SMTP/IMAP credentials
{
  "type": "smtp" | "imap" | "both",
  "config": { ... }
}
```

### AI Features

```typescript
// POST /api/ai/categorize
// Categorize single or multiple emails
{
  "emailIds": ["id1", "id2", ...]
}
// Returns: { results: AICategorization[] }

// POST /api/ai/smart-labels/create
{
  "name": "Receipts",
  "description": "Purchase receipts and invoices",
  "keywords": ["receipt", "invoice", "purchase"],
  "color": "#4CAF50"
}

// POST /api/ai/smart-labels/:id/apply
// Apply smart label to all matching emails
```

### Testing

```typescript
// POST /api/test/generate-emails
{
  "count": 50,
  "categories": ["work", "personal", "newsletters", "shopping"]
}
// Generates realistic fake emails for testing
```

### Import/Export

```typescript
// GET /api/export/emails
// Query params: format (json|mbox)
// Downloads backup file

// POST /api/import/emails
// Multipart form data with file upload
// Imports emails from JSON or MBOX format
```

---

## Email Workers

### 1. IMAP Sync Worker

```typescript
// src/workers/emailSync.worker.ts
import Queue from 'bull';
import { ImapFlow } from 'imapflow';
import { prisma } from '../config/database';
import { decrypt } from '../utils/encryption';

const syncQueue = new Queue('email-sync', process.env.REDIS_URL!);

interface SyncJob {
  userId: number;
  accountId: number;
}

syncQueue.process(async (job) => {
  const { userId, accountId } = job.data as SyncJob;
  
  // Get mail account credentials
  const account = await prisma.mailAccount.findUnique({
    where: { id: accountId }
  });
  
  if (!account || !account.enabled) {
    return { status: 'skipped', reason: 'Account disabled or not found' };
  }
  
  const client = new ImapFlow({
    host: account.imapHost,
    port: account.imapPort,
    secure: account.imapEncryption === 'ssl',
    auth: {
      user: account.imapUsername,
      pass: decrypt(account.imapPasswordEnc)
    }
  });
  
  try {
    await client.connect();
    
    // Select INBOX
    await client.mailboxOpen('INBOX');
    
    // Fetch new emails (last 7 days)
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    
    const messages = client.fetch(
      { since: sevenDaysAgo },
      { 
        envelope: true, 
        bodyStructure: true,
        source: true 
      }
    );
    
    let syncedCount = 0;
    
    for await (const message of messages) {
      const envelope = message.envelope;
      
      // Check if email already exists
      const existingEmail = await prisma.email.findUnique({
        where: { messageId: envelope.messageId }
      });
      
      if (existingEmail) continue;
      
      // Parse and save email
      await prisma.email.create({
        data: {
          userId,
          messageId: envelope.messageId,
          from: {
            name: envelope.from[0].name || '',
            email: envelope.from[0].address || ''
          },
          to: envelope.to?.map(t => t.address) || [],
          cc: envelope.cc?.map(c => c.address) || [],
          subject: envelope.subject || '(No Subject)',
          body: message.source.toString(),
          snippet: extractSnippet(message.source.toString()),
          timestamp: envelope.date,
          read: message.flags?.has('\\Seen') || false,
          starred: message.flags?.has('\\Flagged') || false,
          folder: 'inbox',
          hasAttachments: hasAttachments(message.bodyStructure)
        }
      });
      
      syncedCount++;
    }
    
    await client.logout();
    
    // Update last sync time
    await prisma.mailAccount.update({
      where: { id: accountId },
      data: { lastSync: new Date() }
    });
    
    // Log sync
    await prisma.syncLog.create({
      data: {
        accountId,
        status: 'success',
        emailsSynced: syncedCount
      }
    });
    
    return { status: 'success', emailsSynced: syncedCount };
    
  } catch (error) {
    console.error('IMAP sync error:', error);
    
    await prisma.syncLog.create({
      data: {
        accountId,
        status: 'error',
        emailsSynced: 0,
        errorMessage: error.message
      }
    });
    
    throw error;
  }
});

// Schedule sync every 30 seconds for all active accounts
syncQueue.add('sync-all-accounts', {}, {
  repeat: { every: 30000 }
});

export default syncQueue;
```

### 2. Send Email Worker (with Undo Send)

```typescript
// src/workers/sendEmail.worker.ts
import Queue from 'bull';
import nodemailer from 'nodemailer';
import { prisma } from '../config/database';
import { decrypt } from '../utils/encryption';

const sendQueue = new Queue('send-email', process.env.REDIS_URL!);

interface SendEmailJob {
  userId: number;
  emailData: {
    to: string[];
    cc?: string[];
    bcc?: string[];
    subject: string;
    html: string;
    attachments?: any[];
  };
  delaySeconds: number;
}

sendQueue.process(async (job) => {
  const { userId, emailData, delaySeconds } = job.data as SendEmailJob;
  
  // Check if job was cancelled (undo send)
  const jobState = await job.getState();
  if (jobState === 'failed' || jobState === 'completed') {
    return { status: 'cancelled' };
  }
  
  // Get mail account
  const account = await prisma.mailAccount.findFirst({
    where: { userId, enabled: true }
  });
  
  if (!account) {
    throw new Error('No active mail account found');
  }
  
  // Create transporter
  const transporter = nodemailer.createTransport({
    host: account.smtpHost,
    port: account.smtpPort,
    secure: account.smtpEncryption === 'ssl',
    auth: {
      user: account.smtpUsername,
      pass: decrypt(account.smtpPasswordEnc)
    }
  });
  
  try {
    // Send email
    const info = await transporter.sendMail({
      from: `"${account.displayName}" <${account.smtpUsername}>`,
      ...emailData
    });
    
    // Save to sent folder
    await prisma.email.create({
      data: {
        userId,
        messageId: info.messageId,
        from: {
          name: account.displayName || '',
          email: account.smtpUsername
        },
        to: emailData.to,
        cc: emailData.cc || [],
        bcc: emailData.bcc || [],
        subject: emailData.subject,
        body: emailData.html,
        snippet: emailData.html.substring(0, 100).replace(/<[^>]*>/g, ''),
        timestamp: new Date(),
        read: true,
        folder: 'sent',
        hasAttachments: (emailData.attachments?.length || 0) > 0
      }
    });
    
    return { status: 'sent', messageId: info.messageId };
    
  } catch (error) {
    console.error('Send email error:', error);
    throw error;
  }
});

// Helper function to schedule email with delay (undo send)
export async function scheduleEmail(
  userId: number,
  emailData: any,
  delaySeconds: number
): Promise<Queue.Job> {
  return sendQueue.add(
    'send-email',
    { userId, emailData, delaySeconds },
    { delay: delaySeconds * 1000 }
  );
}

// Helper function to cancel scheduled email (undo send)
export async function cancelScheduledEmail(jobId: string): Promise<boolean> {
  const job = await sendQueue.getJob(jobId);
  if (job) {
    await job.remove();
    return true;
  }
  return false;
}

export default sendQueue;
```

### 3. AI Categorization Worker

```typescript
// src/workers/aiCategorization.worker.ts
import Queue from 'bull';
import OpenAI from 'openai';
import { prisma } from '../config/database';

const aiQueue = new Queue('ai-categorization', process.env.REDIS_URL!);

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

interface CategorizeJob {
  emailId: number;
}

aiQueue.process(async (job) => {
  const { emailId } = job.data as CategorizeJob;
  
  const email = await prisma.email.findUnique({
    where: { id: emailId }
  });
  
  if (!email) {
    throw new Error('Email not found');
  }
  
  // Use OpenAI to categorize
  const prompt = `Analyze this email and categorize it. Return JSON with category and confidence.

From: ${email.from.email}
Subject: ${email.subject}
Body: ${email.snippet}

Categories: Work, Personal, Finance, Shopping, Travel, Newsletter, Social, Spam

Return format: { "category": "Work", "confidence": 0.95 }`;

  try {
    const response = await openai.chat.completions.create({
      model: 'gpt-4',
      messages: [{ role: 'user', content: prompt }],
      response_format: { type: 'json_object' }
    });
    
    const result = JSON.parse(response.choices[0].message.content || '{}');
    
    // Update email with AI category
    await prisma.email.update({
      where: { id: emailId },
      data: {
        aiCategory: result.category,
        aiConfidence: result.confidence
      }
    });
    
    // Apply smart label if confidence is high
    if (result.confidence > 0.7) {
      const label = await prisma.label.findFirst({
        where: {
          userId: email.userId,
          name: result.category,
          isSmart: true
        }
      });
      
      if (label) {
        await prisma.emailLabel.create({
          data: {
            emailId: email.id,
            labelId: label.id
          }
        });
      }
    }
    
    return { category: result.category, confidence: result.confidence };
    
  } catch (error) {
    console.error('AI categorization error:', error);
    throw error;
  }
});

export default aiQueue;
```

---

## Security Implementation

### Password Encryption

```typescript
// src/utils/encryption.ts
import crypto from 'crypto';

const ALGORITHM = 'aes-256-cbc';
const ENCRYPTION_KEY = Buffer.from(process.env.ENCRYPTION_KEY!, 'hex'); // Must be 32 bytes
const IV_LENGTH = 16;

export function encrypt(text: string): string {
  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv(ALGORITHM, ENCRYPTION_KEY, iv);
  
  let encrypted = cipher.update(text, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  
  return iv.toString('hex') + ':' + encrypted;
}

export function decrypt(text: string): string {
  const parts = text.split(':');
  const iv = Buffer.from(parts[0], 'hex');
  const encryptedText = parts[1];
  
  const decipher = crypto.createDecipheriv(ALGORITHM, ENCRYPTION_KEY, iv);
  
  let decrypted = decipher.update(encryptedText, 'hex', 'utf8');
  decrypted += decipher.final('utf8');
  
  return decrypted;
}
```

### JWT Authentication

```typescript
// src/middleware/auth.ts
import jwt from 'jsonwebtoken';
import { Request, Response, NextFunction } from 'express';

const JWT_SECRET = process.env.JWT_SECRET!;

export interface AuthRequest extends Request {
  userId?: number;
}

export function authenticateToken(
  req: AuthRequest,
  res: Response,
  next: NextFunction
) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  
  if (!token) {
    return res.status(401).json({ error: 'Access token required' });
  }
  
  try {
    const decoded = jwt.verify(token, JWT_SECRET) as { userId: number };
    req.userId = decoded.userId;
    next();
  } catch (error) {
    return res.status(403).json({ error: 'Invalid or expired token' });
  }
}

export function generateToken(userId: number): string {
  return jwt.sign({ userId }, JWT_SECRET, { expiresIn: '7d' });
}
```

---

## Docker Setup

### Dockerfile

```dockerfile
# Backend Dockerfile
FROM node:20-alpine AS builder

WORKDIR /app

COPY package*.json ./
COPY prisma ./prisma/

RUN npm ci

COPY . .

RUN npm run build
RUN npx prisma generate

FROM node:20-alpine

WORKDIR /app

COPY --from=builder /app/dist ./dist
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/prisma ./prisma
COPY --from=builder /app/package.json ./

ENV NODE_ENV=production

EXPOSE 3000

CMD ["npm", "start"]
```

### docker-compose.yml

```yaml
version: '3.8'

services:
  postgres:
    image: postgres:16-alpine
    restart: unless-stopped
    environment:
      POSTGRES_USER: mailforge
      POSTGRES_PASSWORD: ${DB_PASSWORD}
      POSTGRES_DB: mailforge_db
    volumes:
      - postgres_data:/var/lib/postgresql/data
    ports:
      - "5432:5432"
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U mailforge"]
      interval: 10s
      timeout: 5s
      retries: 5

  redis:
    image: redis:7-alpine
    restart: unless-stopped
    command: redis-server --requirepass ${REDIS_PASSWORD}
    volumes:
      - redis_data:/data
    ports:
      - "6379:6379"
    healthcheck:
      test: ["CMD", "redis-cli", "ping"]
      interval: 10s
      timeout: 5s
      retries: 5

  backend:
    build:
      context: ./backend
      dockerfile: Dockerfile
    restart: unless-stopped
    depends_on:
      postgres:
        condition: service_healthy
      redis:
        condition: service_healthy
    environment:
      NODE_ENV: production
      DATABASE_URL: postgresql://mailforge:${DB_PASSWORD}@postgres:5432/mailforge_db
      REDIS_URL: redis://:${REDIS_PASSWORD}@redis:6379
      JWT_SECRET: ${JWT_SECRET}
      ENCRYPTION_KEY: ${ENCRYPTION_KEY}
      OPENAI_API_KEY: ${OPENAI_API_KEY}
    ports:
      - "3000:3000"
    volumes:
      - ./backend/uploads:/app/uploads

  frontend:
    build:
      context: ./frontend
      dockerfile: Dockerfile
    restart: unless-stopped
    ports:
      - "80:80"
    depends_on:
      - backend

  caddy:
    image: caddy:2-alpine
    restart: unless-stopped
    ports:
      - "443:443"
      - "80:80"
    volumes:
      - ./Caddyfile:/etc/caddy/Caddyfile
      - caddy_data:/data
      - caddy_config:/config

volumes:
  postgres_data:
  redis_data:
  caddy_data:
  caddy_config:
```

### Caddyfile (Auto HTTPS)

```
yourdomain.com {
    reverse_proxy frontend:80
}

api.yourdomain.com {
    reverse_proxy backend:3000
}

mail.yourdomain.com {
    reverse_proxy backend:3000
}
```

---

## Deployment Guide

### 1. Clone and Setup

```bash
# On your DigitalOcean droplet
cd /home/mailforge
git clone https://github.com/yourusername/mailforge.git
cd mailforge

# Copy environment template
cp .env.example .env

# Generate encryption key
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
# Paste into .env as ENCRYPTION_KEY

# Generate JWT secret
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
# Paste into .env as JWT_SECRET
```

### 2. Configure .env

```bash
# .env
NODE_ENV=production

# Database
DATABASE_URL=postgresql://mailforge:your-db-password@postgres:5432/mailforge_db
DB_PASSWORD=your-db-password

# Redis
REDIS_URL=redis://:your-redis-password@redis:6379
REDIS_PASSWORD=your-redis-password

# Security
JWT_SECRET=your-jwt-secret-here
ENCRYPTION_KEY=your-32-byte-hex-key-here

# OpenAI (for AI features)
OPENAI_API_KEY=sk-your-openai-key

# Domain
FRONTEND_URL=https://yourdomain.com
BACKEND_URL=https://api.yourdomain.com
```

### 3. Deploy with Docker

```bash
# Build and start all services
docker compose up -d --build

# Run database migrations
docker compose exec backend npx prisma migrate deploy

# Check logs
docker compose logs -f backend
```

### 4. Setup Script

```bash
#!/bin/bash
# setup.sh

set -e

echo "🚀 MailForge Production Setup"
echo "=============================="

# Check if running as root
if [ "$EUID" -eq 0 ]; then 
  echo "Please don't run as root"
  exit 1
fi

# Check if Docker is installed
if ! command -v docker &> /dev/null; then
    echo "❌ Docker is not installed. Installing..."
    curl -fsSL https://get.docker.com -o get-docker.sh
    sudo sh get-docker.sh
    sudo usermod -aG docker $USER
    echo "✅ Docker installed. Please log out and log back in."
    exit 1
fi

# Check if .env exists
if [ ! -f .env ]; then
    echo "❌ .env file not found. Creating from template..."
    cp .env.example .env
    
    # Generate keys
    ENCRYPTION_KEY=$(node -e "console.log(require('crypto').randomBytes(32).toString('hex'))")
    JWT_SECRET=$(node -e "console.log(require('crypto').randomBytes(64).toString('hex'))")
    DB_PASSWORD=$(node -e "console.log(require('crypto').randomBytes(16).toString('hex'))")
    REDIS_PASSWORD=$(node -e "console.log(require('crypto').randomBytes(16).toString('hex'))")
    
    # Update .env
    sed -i "s/ENCRYPTION_KEY=.*/ENCRYPTION_KEY=$ENCRYPTION_KEY/" .env
    sed -i "s/JWT_SECRET=.*/JWT_SECRET=$JWT_SECRET/" .env
    sed -i "s/DB_PASSWORD=.*/DB_PASSWORD=$DB_PASSWORD/" .env
    sed -i "s/REDIS_PASSWORD=.*/REDIS_PASSWORD=$REDIS_PASSWORD/" .env
    
    echo "✅ .env file created with secure keys"
    echo "⚠️  Please update your domain and OpenAI key in .env"
    exit 0
fi

# Build and start services
echo "📦 Building Docker containers..."
docker compose build

echo "🚀 Starting services..."
docker compose up -d

# Wait for database
echo "⏳ Waiting for database to be ready..."
sleep 10

# Run migrations
echo "📊 Running database migrations..."
docker compose exec -T backend npx prisma migrate deploy

# Create default user (optional)
echo "👤 Creating default admin user..."
docker compose exec -T backend node -e "
const bcrypt = require('bcrypt');
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function createAdmin() {
  const hash = await bcrypt.hash('admin123', 10);
  await prisma.user.create({
    data: {
      email: 'admin@mailforge.com',
      passwordHash: hash,
      name: 'Admin'
    }
  });
  console.log('Admin user created: admin@mailforge.com / admin123');
}

createAdmin().catch(console.error).finally(() => prisma.\$disconnect());
"

echo ""
echo "✅ Setup complete!"
echo ""
echo "📝 Next steps:"
echo "1. Update your DNS records to point to this server"
echo "2. Update domain in Caddyfile"
echo "3. Restart Caddy: docker compose restart caddy"
echo "4. Access your app at https://yourdomain.com"
echo ""
echo "🔍 Check status: docker compose ps"
echo "📋 View logs: docker compose logs -f"
```

### 5. Monitoring and Maintenance

```bash
# View logs
docker compose logs -f backend

# Check service status
docker compose ps

# Restart a service
docker compose restart backend

# Backup database
docker compose exec postgres pg_dump -U mailforge mailforge_db > backup-$(date +%Y%m%d).sql

# Update application
git pull
docker compose build
docker compose up -d
docker compose exec backend npx prisma migrate deploy
```

---

## Production Checklist

### Security
- [ ] HTTPS enabled with valid SSL certificate
- [ ] Passwords encrypted in database (AES-256)
- [ ] JWT tokens with secure secret
- [ ] Environment variables for all secrets
- [ ] Rate limiting on API endpoints
- [ ] CORS properly configured
- [ ] SQL injection prevention (using Prisma)
- [ ] XSS protection headers
- [ ] CSRF protection

### Email Deliverability
- [ ] SPF record configured
- [ ] DKIM keys generated and DNS record added
- [ ] DMARC policy set
- [ ] PTR (reverse DNS) record configured
- [ ] Domain reputation monitored

### Performance
- [ ] Database indexes on frequently queried columns
- [ ] Redis caching for frequently accessed data
- [ ] CDN for static assets
- [ ] Image optimization
- [ ] Gzip compression enabled
- [ ] Connection pooling configured

### Monitoring
- [ ] Application logs centralized
- [ ] Error tracking (Sentry)
- [ ] Uptime monitoring
- [ ] Performance monitoring (New Relic/DataDog)
- [ ] Disk space alerts
- [ ] Database backup automated

### Backup
- [ ] Daily database backups
- [ ] Email backups (IMAP sync)
- [ ] Configuration backups
- [ ] Disaster recovery plan documented

---

## iOS App Development

For the iOS app requirement, you'll need to develop a native iOS application using:

### Technology Options

**Option 1: React Native**
```bash
npx react-native init MailForge
# Share API client code with web frontend
# Use same authentication flow
```

**Option 2: Swift (Native)**
```swift
// iOS app with SwiftUI
// Connects to same backend API
// Push notifications for new emails
```

### Key Features for iOS App
- Push notifications for new emails
- Background sync
- Touch ID / Face ID authentication
- Swipe gestures for archive/delete
- Share extension for sending emails from other apps
- Today widget showing unread count

### App Store Submission
1. Apple Developer Account ($99/year)
2. App Icon and Screenshots
3. Privacy Policy
4. App Store listing
5. TestFlight beta testing

---

## Conclusion

This architecture provides a complete, production-ready email service backend that can be deployed on DigitalOcean. The system includes:

✅ Full IMAP/SMTP integration
✅ Real-time email sync (every 30 seconds)
✅ AI-powered categorization
✅ Filters and rules engine
✅ Undo send functionality
✅ Complete API for all features
✅ Secure password storage
✅ Docker deployment
✅ Auto-HTTPS with Caddy
✅ Database migrations
✅ Background workers
✅ Import/export functionality

The frontend (already built in this Spark project) will connect to these backend APIs. You'll need to update the API client to point to your production backend URL.

For questions or issues, refer to the BACKEND_INTEGRATION.md file or consult the deployment logs.
