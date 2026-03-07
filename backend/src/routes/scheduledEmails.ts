import express, { Response } from 'express';
import { z } from 'zod';
import { authenticateToken, AuthRequest } from '../middleware/auth';
import prisma from '../config/database';
import { logger } from '../utils/logger';

const router = express.Router();

const createScheduledEmailSchema = z.object({
  to: z.array(z.string().email()).min(1),
  cc: z.array(z.string().email()).optional(),
  bcc: z.array(z.string().email()).optional(),
  subject: z.string().min(1),
  body: z.string(),
  scheduledFor: z.string().datetime(),
  timezone: z.string().min(1),
});

/**
 * GET /api/scheduled-emails
 * List all scheduled emails for the authenticated user.
 */
router.get('/', authenticateToken, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.userId!;
    const status = (req.query.status as string) || 'pending';

    const emails = await prisma.scheduledEmail.findMany({
      where: { userId, status },
      orderBy: { scheduledFor: 'asc' },
    });

    res.json(emails);
  } catch (error) {
    logger.error('Get scheduled emails error:', error);
    res.status(500).json({ error: 'Failed to get scheduled emails' });
  }
});

/**
 * POST /api/scheduled-emails
 * Schedule an email to be sent at a future date/time.
 */
router.post('/', authenticateToken, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.userId!;

    const parsed = createScheduledEmailSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid input', details: parsed.error.errors });
      return;
    }

    const { to, cc, bcc, subject, body, scheduledFor, timezone } = parsed.data;

    const scheduledAt = new Date(scheduledFor);
    if (scheduledAt <= new Date()) {
      res.status(400).json({ error: 'scheduledFor must be in the future' });
      return;
    }

    const email = await prisma.scheduledEmail.create({
      data: {
        userId,
        to,
        cc: cc ?? [],
        bcc: bcc ?? [],
        subject,
        body,
        scheduledFor: scheduledAt,
        timezone,
        status: 'pending',
      },
    });

    res.status(201).json(email);
  } catch (error) {
    logger.error('Create scheduled email error:', error);
    res.status(500).json({ error: 'Failed to schedule email' });
  }
});

/**
 * DELETE /api/scheduled-emails/:id
 * Cancel a pending scheduled email.
 */
router.delete(
  '/:id',
  authenticateToken,
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const userId = req.userId!;
      const { id } = req.params;

      const email = await prisma.scheduledEmail.findFirst({
        where: { id, userId },
      });

      if (!email) {
        res.status(404).json({ error: 'Scheduled email not found' });
        return;
      }

      if (email.status !== 'pending') {
        res.status(409).json({ error: `Cannot cancel a scheduled email with status '${email.status}'` });
        return;
      }

      await prisma.scheduledEmail.update({
        where: { id },
        data: { status: 'cancelled' },
      });

      res.json({ cancelled: true });
    } catch (error) {
      logger.error('Cancel scheduled email error:', error);
      res.status(500).json({ error: 'Failed to cancel scheduled email' });
    }
  }
);

export default router;
