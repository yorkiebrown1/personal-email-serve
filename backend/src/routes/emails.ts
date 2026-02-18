import express, { Request, Response } from 'express';
import { authenticateToken, AuthRequest } from '../middleware/auth';
import { validate } from '../middleware/validation';
import { emailSchema } from '../utils/validation';
import { ThreadingService } from '../services/ThreadingService';
import { queueEmail, cancelEmail } from '../workers/sendEmail.worker';
import { scheduleSyncForUser } from '../workers/imapSync.worker';
import prisma from '../config/database';
import { logger } from '../utils/logger';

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

      const where: any = {
        userId,
        folder,
      };

      if (unread) {
        where.read = false;
      }

      if (starred) {
        where.starred = true;
      }

      if (labelId) {
        where.labels = {
          some: {
            labelId,
          },
        };
      }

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

/**
 * GET /api/emails/:id
 * Get a specific email by ID
 */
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

      const updateData: any = {};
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

/**
 * POST /api/emails/send
 * Send an email (with optional undo-send delay)
 */
router.post(
  '/send',
  authenticateToken,
  validate(emailSchema),
  async (req: AuthRequest, res: Response) => {
    try {
      const userId = req.userId!;
      const { to, cc, bcc, subject, body, attachments, inReplyTo, references } = req.body;

      // Get user's undo send delay preference
      const settings = await prisma.settings.findUnique({
        where: { userId },
      });
      const undoDelay = settings?.undoSendDelay || 0;

      const result = await queueEmail(
        {
          userId,
          to,
          cc,
          bcc,
          subject,
          body,
          htmlBody: body,
          attachmentIds: attachments,
          inReplyTo,
          references,
        },
        undoDelay
      );

      res.json({
        success: true,
        jobId: result.jobId,
        undoable: result.undoable,
        undoDelay,
        message: result.undoable
          ? `Email queued. You have ${undoDelay} seconds to undo.`
          : 'Email is being sent.',
      });
    } catch (error) {
      logger.error('Send email error:', error);
      res.status(500).json({ error: 'Failed to send email' });
    }
  }
);

/**
 * POST /api/emails/undo-send
 * Cancel a queued email (undo send)
 */
router.post(
  '/undo-send',
  authenticateToken,
  async (req: AuthRequest, res: Response) => {
    try {
      const userId = req.userId!;
      const { jobId } = req.body;

      if (!jobId) {
        return res.status(400).json({ error: 'jobId is required' });
      }

      const cancelled = await cancelEmail(jobId, userId);

      if (cancelled) {
        res.json({ success: true, message: 'Email send cancelled' });
      } else {
        res.status(400).json({ error: 'Unable to cancel. Email may have already been sent.' });
      }
    } catch (error) {
      logger.error('Undo send error:', error);
      res.status(500).json({ error: 'Failed to undo send' });
    }
  }
);

/**
 * GET /api/emails/search
 * Search emails
 */
router.get(
  '/search',
  authenticateToken,
  async (req: AuthRequest, res: Response) => {
    try {
      const userId = req.userId!;
      const query = req.query.q as string;
      const folder = req.query.folder as string;
      const from = req.query.from as string;
      const to = req.query.to as string;
      const hasAttachment = req.query.hasAttachment === 'true';
      const isUnread = req.query.isUnread === 'true';
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 50;

      if (!query && !from && !to) {
        return res.status(400).json({ error: 'Search query is required' });
      }

      const skip = (page - 1) * limit;

      const where: any = { userId };

      if (folder) where.folder = folder;
      if (hasAttachment) where.hasAttachments = true;
      if (isUnread) where.read = false;

      // Build OR conditions for text search
      const orConditions: any[] = [];

      if (query) {
        orConditions.push(
          { subject: { contains: query, mode: 'insensitive' } },
          { body: { contains: query, mode: 'insensitive' } },
          { snippet: { contains: query, mode: 'insensitive' } }
        );
      }

      if (from) {
        where.from = { path: ['email'], string_contains: from };
      }

      if (orConditions.length > 0) {
        where.OR = orConditions;
      }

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
      logger.error('Search emails error:', error);
      res.status(500).json({ error: 'Failed to search emails' });
    }
  }
);

/**
 * POST /api/emails/sync
 * Trigger email sync for the authenticated user
 */
router.post(
  '/sync',
  authenticateToken,
  async (req: AuthRequest, res: Response) => {
    try {
      const userId = req.userId!;
      const { fullSync } = req.body;

      await scheduleSyncForUser(userId);

      res.json({
        success: true,
        message: fullSync ? 'Full sync started' : 'Incremental sync started',
      });
    } catch (error) {
      logger.error('Sync trigger error:', error);
      res.status(500).json({ error: 'Failed to start sync' });
    }
  }
);

export default router;
