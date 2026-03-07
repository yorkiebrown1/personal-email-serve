import express, { Response } from 'express';
import { z } from 'zod';
import { Prisma } from '@prisma/client';
import { v4 as uuidv4 } from 'uuid';
import { authenticateToken, AuthRequest } from '../middleware/auth';
import { ThreadingService } from '../services/ThreadingService';
import prisma from '../config/database';
import { logger } from '../utils/logger';
import { scheduleEmail } from '../workers/sendEmail.worker';

const router = express.Router();

/**
 * GET /api/emails/threads
 * Get all email threads for the authenticated user
 */
router.get(
  '/threads',
  authenticateToken,
  async (req: AuthRequest, res: Response) => {
    try {
      const userId = req.userId!;
      const folder = (req.query.folder as string) || 'inbox';
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 50;

      const result = await ThreadingService.getThreads(userId, folder, page, limit);

      res.json(result);
    } catch (error) {
      logger.error('Get threads error:', error);
      res.status(500).json({ error: 'Failed to get threads' });
    }
  }
);

/**
 * GET /api/emails/threads/:threadId
 * Get a specific thread with all its emails
 */
router.get(
  '/threads/:threadId',
  authenticateToken,
  async (req: AuthRequest, res: Response) => {
    try {
      const userId = req.userId!;
      const threadId = req.params.threadId;

      const thread = await ThreadingService.getThreadById(userId, threadId);

      if (!thread) {
        return res.status(404).json({ error: 'Thread not found' });
      }

      res.json(thread);
    } catch (error) {
      logger.error('Get thread error:', error);
      res.status(500).json({ error: 'Failed to get thread' });
    }
  }
);

/**
 * GET /api/emails
 * Get all emails for the authenticated user
 */
router.get(
  '/',
  authenticateToken,
  async (req: AuthRequest, res: Response) => {
    try {
      const userId = req.userId!;
      const folder = (req.query.folder as string) || 'inbox';
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 50;
      const unread = req.query.unread === 'true';
      const starred = req.query.starred === 'true';
      const labelId = req.query.labelId ? parseInt(req.query.labelId as string) : undefined;

      const skip = (page - 1) * limit;

      const where: Prisma.EmailWhereInput = {
        userId,
        folder,
        ...(unread && { read: false }),
        ...(starred && { starred: true }),
        ...(labelId && { labels: { some: { labelId } } }),
      };

      const [emails, total] = await Promise.all([
        prisma.email.findMany({
          where,
          skip,
          take: limit,
          orderBy: { timestamp: 'desc' },
          include: {
            labels: {
              include: {
                label: true,
              },
            },
          },
        }),
        prisma.email.count({ where }),
      ]);

      res.json({
        emails,
        total,
        page,
        limit,
      });
    } catch (error) {
      logger.error('Get emails error:', error);
      res.status(500).json({ error: 'Failed to get emails' });
    }
  }
);

const attachmentSchema = z.object({
  filename: z.string(),
  mimeType: z.string(),
  size: z.number(),
  path: z.string().optional(),
  url: z.string().optional(),
});

const sendEmailSchema = z.object({
  to: z.array(z.string().email()),
  cc: z.array(z.string().email()).optional(),
  bcc: z.array(z.string().email()).optional(),
  subject: z.string().min(1),
  body: z.string(),
  isDraft: z.boolean().optional(),
  attachments: z.array(attachmentSchema).optional(),
  inReplyTo: z.string().optional(),
  references: z.string().optional(),
});

/**
 * POST /api/emails
 * Send a new email or save as draft
 */
router.post(
  '/',
  authenticateToken,
  async (req: AuthRequest, res: Response) => {
    try {
      const userId = req.userId!;

      const parsed = sendEmailSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: 'Invalid input', details: parsed.error.errors });
      }

      const { to, cc, bcc, subject, body, isDraft, attachments, inReplyTo, references } =
        parsed.data;

      if (isDraft) {
        const email = await prisma.email.create({
          data: {
            userId,
            messageId: uuidv4(),
            from: { name: '', email: '' },
            to,
            cc: cc ?? [],
            bcc: bcc ?? [],
            subject,
            body,
            snippet: body.substring(0, 200),
            timestamp: new Date(),
            folder: 'drafts',
            attachments: attachments ?? [],
          },
        });
        return res.status(201).json(email);
      }

      // Map stored attachment paths to nodemailer format; skip attachments without a path
      const mailAttachments = (attachments ?? [])
        .filter((a) => Boolean(a.path))
        .map((a) => ({ filename: a.filename, contentType: a.mimeType, path: a.path! }));

      const job = await scheduleEmail(
        userId,
        {
          to,
          cc,
          bcc,
          subject,
          html: body,
          attachments: mailAttachments,
          inReplyTo,
          references,
        },
        0, // delay 0 = send immediately; wire to user undoSendDelay setting in a future phase
      );

      res.status(202).json({ status: 'queued', jobId: job.id });
    } catch (error) {
      logger.error('Send email error:', error);
      res.status(500).json({ error: 'Failed to send email' });
    }
  }
);

/**
 * GET /api/emails/search
 * Full-text search across emails for the authenticated user
 */
router.get(
  '/search',
  authenticateToken,
  async (req: AuthRequest, res: Response) => {
    try {
      const userId = req.userId!;
      const q = (req.query.q as string) || '';
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 50;
      const skip = (page - 1) * limit;

      if (!q) {
        return res.status(400).json({ error: 'Search query is required' });
      }

      const where = {
        userId,
        OR: [
          { subject: { contains: q, mode: 'insensitive' as const } },
          { body: { contains: q, mode: 'insensitive' as const } },
          { snippet: { contains: q, mode: 'insensitive' as const } },
        ],
      };

      const [emails, total] = await Promise.all([
        prisma.email.findMany({
          where,
          skip,
          take: limit,
          orderBy: { timestamp: 'desc' },
          include: {
            labels: {
              include: {
                label: true,
              },
            },
          },
        }),
        prisma.email.count({ where }),
      ]);

      res.json({ emails, total, page, limit });
    } catch (error) {
      logger.error('Search emails error:', error);
      res.status(500).json({ error: 'Failed to search emails' });
    }
  }
);


router.get(
  '/:id',
  authenticateToken,
  async (req: AuthRequest, res: Response) => {
    try {
      const userId = req.userId!;
      const emailId = parseInt(req.params.id);

      if (isNaN(emailId)) {
        return res.status(400).json({ error: 'Invalid email ID' });
      }

      const email = await prisma.email.findFirst({
        where: {
          id: emailId,
          userId,
        },
        include: {
          labels: {
            include: {
              label: true,
            },
          },
        },
      });

      if (!email) {
        return res.status(404).json({ error: 'Email not found' });
      }

      res.json(email);
    } catch (error) {
      logger.error('Get email error:', error);
      res.status(500).json({ error: 'Failed to get email' });
    }
  }
);

/**
 * PATCH /api/emails/:id
 * Update email properties
 */
router.patch(
  '/:id',
  authenticateToken,
  async (req: AuthRequest, res: Response) => {
    try {
      const userId = req.userId!;
      const emailId = parseInt(req.params.id);

      if (isNaN(emailId)) {
        return res.status(400).json({ error: 'Invalid email ID' });
      }

      const { read, starred, folder, important } = req.body;

      // Verify email belongs to user
      const email = await prisma.email.findFirst({
        where: { id: emailId, userId },
      });

      if (!email) {
        return res.status(404).json({ error: 'Email not found' });
      }

      const updateData: Prisma.EmailUpdateInput = {};
      if (typeof read === 'boolean') updateData.read = read;
      if (typeof starred === 'boolean') updateData.starred = starred;
      if (typeof important === 'boolean') updateData.important = important;
      if (folder) updateData.folder = folder;

      const updatedEmail = await prisma.email.update({
        where: { id: emailId },
        data: updateData,
      });

      res.json(updatedEmail);
    } catch (error) {
      logger.error('Update email error:', error);
      res.status(500).json({ error: 'Failed to update email' });
    }
  }
);

/**
 * DELETE /api/emails/:id
 * Delete an email
 */
router.delete(
  '/:id',
  authenticateToken,
  async (req: AuthRequest, res: Response) => {
    try {
      const userId = req.userId!;
      const emailId = parseInt(req.params.id);

      if (isNaN(emailId)) {
        return res.status(400).json({ error: 'Invalid email ID' });
      }

      // Verify email belongs to user
      const email = await prisma.email.findFirst({
        where: { id: emailId, userId },
      });

      if (!email) {
        return res.status(404).json({ error: 'Email not found' });
      }

      await prisma.email.delete({
        where: { id: emailId },
      });

      res.json({ success: true, message: 'Email deleted' });
    } catch (error) {
      logger.error('Delete email error:', error);
      res.status(500).json({ error: 'Failed to delete email' });
    }
  }
);

const importEmailItemSchema = z.object({
  from: z.object({ name: z.string(), email: z.string() }),
  to: z.array(z.string()),
  cc: z.array(z.string()).optional(),
  bcc: z.array(z.string()).optional(),
  subject: z.string(),
  body: z.string(),
  snippet: z.string().optional(),
  timestamp: z.number(),
  read: z.boolean().default(false),
  starred: z.boolean().default(false),
  important: z.boolean().default(false),
  folder: z.string().default('inbox'),
  hasAttachments: z.boolean().default(false),
  attachments: z.array(z.unknown()).optional(),
  aiCategory: z.string().optional(),
  aiConfidence: z.number().optional(),
});

const importEmailsSchema = z.object({
  emails: z.array(importEmailItemSchema).min(1).max(1000),
});

/**
 * POST /api/emails/import
 * Bulk-import emails from a MailForge backup file.
 * Silently skips duplicates (matching messageId).
 */
router.post(
  '/import',
  authenticateToken,
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const userId = req.userId!;

      const parsed = importEmailsSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: 'Invalid input', details: parsed.error.errors });
        return;
      }

      const { emails } = parsed.data;

      const result = await prisma.email.createMany({
        data: emails.map((e) => ({
          userId,
          messageId: `import-${uuidv4()}`,
          from: e.from as Prisma.InputJsonValue,
          to: e.to,
          cc: e.cc ?? [],
          bcc: e.bcc ?? [],
          subject: e.subject,
          body: e.body,
          snippet: e.snippet ?? e.body.substring(0, 200),
          timestamp: new Date(e.timestamp),
          read: e.read,
          starred: e.starred,
          important: e.important,
          folder: e.folder,
          hasAttachments: e.hasAttachments,
          attachments: (e.attachments ?? []) as Prisma.InputJsonValue,
          aiCategory: e.aiCategory,
          aiConfidence: e.aiConfidence,
        })),
        skipDuplicates: true,
      });

      res.status(201).json({ imported: result.count });
    } catch (error) {
      logger.error('Import emails error:', error);
      res.status(500).json({ error: 'Failed to import emails' });
    }
  }
);

/**
 * POST /api/emails/bulk
 * Perform bulk operations on emails
 */
router.post(
  '/bulk',
  authenticateToken,
  async (req: AuthRequest, res: Response) => {
    try {
      const userId = req.userId!;
      const { emailIds, action, value } = req.body;

      if (!emailIds || !Array.isArray(emailIds)) {
        return res.status(400).json({ error: 'emailIds array is required' });
      }

      if (!action) {
        return res.status(400).json({ error: 'action is required' });
      }

      // Verify all emails belong to user
      const emails = await prisma.email.findMany({
        where: {
          id: { in: emailIds },
          userId,
        },
      });

      if (emails.length !== emailIds.length) {
        return res.status(403).json({ error: 'Some emails not found or unauthorized' });
      }

      let result;

      switch (action) {
        case 'archive':
          result = await prisma.email.updateMany({
            where: { id: { in: emailIds } },
            data: { folder: 'archive' },
          });
          break;

        case 'delete':
          result = await prisma.email.deleteMany({
            where: { id: { in: emailIds } },
          });
          break;

        case 'markRead':
          result = await prisma.email.updateMany({
            where: { id: { in: emailIds } },
            data: { read: true },
          });
          break;

        case 'markUnread':
          result = await prisma.email.updateMany({
            where: { id: { in: emailIds } },
            data: { read: false },
          });
          break;

        case 'addLabel':
          if (!value) {
            return res.status(400).json({ error: 'labelId required for addLabel action' });
          }
          // Add label to all emails
          for (const emailId of emailIds) {
            await prisma.emailLabel.upsert({
              where: {
                emailId_labelId: {
                  emailId,
                  labelId: parseInt(value),
                },
              },
              create: {
                emailId,
                labelId: parseInt(value),
              },
              update: {},
            });
          }
          result = { count: emailIds.length };
          break;

        default:
          return res.status(400).json({ error: 'Invalid action' });
      }

      res.json({
        success: true,
        affected: result.count || emailIds.length,
      });
    } catch (error) {
      logger.error('Bulk operation error:', error);
      res.status(500).json({ error: 'Failed to perform bulk operation' });
    }
  }
);

export default router;
