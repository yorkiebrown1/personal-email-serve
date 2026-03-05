import express, { Response } from 'express';
import { z } from 'zod';
import nodemailer from 'nodemailer';
import { ImapFlow } from 'imapflow';
import { authenticateToken, AuthRequest } from '../middleware/auth';
import prisma from '../config/database';
import { encrypt } from '../utils/encryption';
import { logger } from '../utils/logger';

const router = express.Router();

const updateSettingsSchema = z.object({
  displayDensity: z.string().optional(),
  conversationView: z.boolean().optional(),
  readingPane: z.boolean().optional(),
  emailsPerPage: z.number().int().positive().optional(),
  autoAdvance: z.string().optional(),
  signature: z.string().optional(),
  undoSendDelay: z.number().int().min(0).optional(),
  vacationResponder: z.object({
    enabled: z.boolean(),
    startDate: z.string().optional(),
    endDate: z.string().optional(),
    message: z.string().optional(),
  }).optional(),
});

const addMailAccountSchema = z.object({
  domain: z.string().min(1),
  displayName: z.string().optional(),
  smtp: z.object({
    host: z.string().min(1),
    port: z.number().int().positive(),
    username: z.string().min(1),
    password: z.string().min(1),
    encryption: z.string().min(1),
    authMethod: z.string().optional(),
  }),
  imap: z.object({
    host: z.string().min(1),
    port: z.number().int().positive(),
    username: z.string().min(1),
    password: z.string().min(1),
    encryption: z.string().min(1),
  }),
});

const testConnectionSchema = z.object({
  type: z.enum(['smtp', 'imap', 'both']),
  config: z.object({
    host: z.string().min(1),
    port: z.number().int().positive(),
    username: z.string().min(1),
    password: z.string().min(1),
    encryption: z.string().min(1),
  }),
});

/**
 * GET /api/settings
 * Return settings for the authenticated user, creating defaults if none exist
 */
router.get('/', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId!;

    let settings = await prisma.settings.findUnique({
      where: { userId },
    });

    if (!settings) {
      settings = await prisma.settings.create({
        data: { userId },
      });
    }

    res.json(settings);
  } catch (error) {
    logger.error('Get settings error:', error);
    res.status(500).json({ error: 'Failed to get settings' });
  }
});

/**
 * PUT /api/settings
 * Update settings for the authenticated user
 */
router.put('/', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId!;

    const parsed = updateSettingsSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid input', details: parsed.error.errors });
    }

    const settings = await prisma.settings.upsert({
      where: { userId },
      create: { userId, ...parsed.data },
      update: parsed.data,
    });

    res.json(settings);
  } catch (error) {
    logger.error('Update settings error:', error);
    res.status(500).json({ error: 'Failed to update settings' });
  }
});

/**
 * POST /api/settings/domain
 * Add a mail account
 */
router.post('/domain', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId!;

    const parsed = addMailAccountSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid input', details: parsed.error.errors });
    }

    const { domain, displayName, smtp, imap } = parsed.data;

    const account = await prisma.mailAccount.create({
      data: {
        userId,
        domain,
        displayName,
        smtpHost: smtp.host,
        smtpPort: smtp.port,
        smtpUsername: smtp.username,
        smtpPasswordEnc: encrypt(smtp.password),
        smtpEncryption: smtp.encryption,
        smtpAuthMethod: smtp.authMethod ?? 'basic',
        imapHost: imap.host,
        imapPort: imap.port,
        imapUsername: imap.username,
        imapPasswordEnc: encrypt(imap.password),
        imapEncryption: imap.encryption,
      },
    });

    // Return account without decrypted passwords
    const { smtpPasswordEnc: _smtp, imapPasswordEnc: _imap, ...accountData } = account;

    res.status(201).json(accountData);
  } catch (error) {
    logger.error('Add mail account error:', error);
    res.status(500).json({ error: 'Failed to add mail account' });
  }
});

/**
 * POST /api/settings/test-connection
 * Test SMTP or IMAP connection
 */
router.post('/test-connection', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const parsed = testConnectionSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid input', details: parsed.error.errors });
    }

    const { type, config } = parsed.data;
    const secure = config.encryption === 'ssl' || config.encryption === 'tls';

    if (type === 'smtp' || type === 'both') {
      const transporter = nodemailer.createTransport({
        host: config.host,
        port: config.port,
        secure,
        auth: {
          user: config.username,
          pass: config.password,
        },
      });

      try {
        await transporter.verify();
      } catch (err) {
        return res.json({ success: false, message: `SMTP connection failed: ${(err as Error).message}` });
      }
    }

    if (type === 'imap' || type === 'both') {
      const client = new ImapFlow({
        host: config.host,
        port: config.port,
        secure,
        auth: {
          user: config.username,
          pass: config.password,
        },
        logger: false,
      });

      try {
        await client.connect();
        await client.logout();
      } catch (err) {
        return res.json({ success: false, message: `IMAP connection failed: ${(err as Error).message}` });
      }
    }

    res.json({ success: true, message: 'Connection successful' });
  } catch (error) {
    logger.error('Test connection error:', error);
    res.status(500).json({ error: 'Failed to test connection' });
  }
});

export default router;
