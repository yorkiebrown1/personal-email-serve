import express, { Response } from 'express';
import { authenticateToken, AuthRequest } from '../middleware/auth';
import { validate } from '../middleware/validation';
import { mailAccountSchema } from '../utils/validation';
import { encrypt, decrypt } from '../utils/encryption';
import prisma from '../config/database';
import { logger } from '../utils/logger';
import nodemailer from 'nodemailer';
import { ImapFlow } from 'imapflow';

const router = express.Router();

/**
 * GET /api/settings
 * Get settings for the authenticated user
 */
router.get(
  '/',
  authenticateToken,
  async (req: AuthRequest, res: Response) => {
    try {
      const userId = req.userId!;

      let settings = await prisma.settings.findUnique({
        where: { userId },
      });

      // Create default settings if they don't exist
      if (!settings) {
        settings = await prisma.settings.create({
          data: { userId },
        });
      }

      res.json({ settings });
    } catch (error) {
      logger.error('Get settings error:', error);
      res.status(500).json({ error: 'Failed to get settings' });
    }
  }
);

/**
 * PUT /api/settings
 * Update settings for the authenticated user
 */
router.put(
  '/',
  authenticateToken,
  async (req: AuthRequest, res: Response) => {
    try {
      const userId = req.userId!;
      const {
        displayDensity,
        conversationView,
        readingPane,
        emailsPerPage,
        autoAdvance,
        signature,
        undoSendDelay,
        vacationResponder,
      } = req.body;

      const updateData: any = {};
      if (displayDensity !== undefined) updateData.displayDensity = displayDensity;
      if (conversationView !== undefined) updateData.conversationView = conversationView;
      if (readingPane !== undefined) updateData.readingPane = readingPane;
      if (emailsPerPage !== undefined) updateData.emailsPerPage = emailsPerPage;
      if (autoAdvance !== undefined) updateData.autoAdvance = autoAdvance;
      if (signature !== undefined) updateData.signature = signature;
      if (undoSendDelay !== undefined) updateData.undoSendDelay = undoSendDelay;
      if (vacationResponder !== undefined) updateData.vacationResponder = vacationResponder;

      const settings = await prisma.settings.upsert({
        where: { userId },
        update: updateData,
        create: {
          userId,
          ...updateData,
        },
      });

      res.json({ settings });
    } catch (error) {
      logger.error('Update settings error:', error);
      res.status(500).json({ error: 'Failed to update settings' });
    }
  }
);

/**
 * GET /api/settings/mail-accounts
 * Get all mail accounts for the authenticated user
 */
router.get(
  '/mail-accounts',
  authenticateToken,
  async (req: AuthRequest, res: Response) => {
    try {
      const userId = req.userId!;

      const accounts = await prisma.mailAccount.findMany({
        where: { userId },
        select: {
          id: true,
          domain: true,
          displayName: true,
          smtpHost: true,
          smtpPort: true,
          smtpUsername: true,
          smtpEncryption: true,
          smtpAuthMethod: true,
          imapHost: true,
          imapPort: true,
          imapUsername: true,
          imapEncryption: true,
          enabled: true,
          lastSync: true,
          createdAt: true,
        },
      });

      res.json({ accounts });
    } catch (error) {
      logger.error('Get mail accounts error:', error);
      res.status(500).json({ error: 'Failed to get mail accounts' });
    }
  }
);

/**
 * POST /api/settings/mail-accounts
 * Add a new mail account
 */
router.post(
  '/mail-accounts',
  authenticateToken,
  validate(mailAccountSchema),
  async (req: AuthRequest, res: Response) => {
    try {
      const userId = req.userId!;
      const { domain, displayName, smtp, imap } = req.body;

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
          smtpAuthMethod: smtp.authMethod || 'basic',
          imapHost: imap.host,
          imapPort: imap.port,
          imapUsername: imap.username,
          imapPasswordEnc: encrypt(imap.password),
          imapEncryption: imap.encryption,
        },
      });

      logger.info(`Mail account added for user ${userId}: ${domain}`);

      res.status(201).json({
        account: {
          id: account.id,
          domain: account.domain,
          displayName: account.displayName,
          smtpHost: account.smtpHost,
          smtpPort: account.smtpPort,
          smtpUsername: account.smtpUsername,
          smtpEncryption: account.smtpEncryption,
          imapHost: account.imapHost,
          imapPort: account.imapPort,
          imapUsername: account.imapUsername,
          imapEncryption: account.imapEncryption,
          enabled: account.enabled,
        },
      });
    } catch (error) {
      logger.error('Add mail account error:', error);
      res.status(500).json({ error: 'Failed to add mail account' });
    }
  }
);

/**
 * DELETE /api/settings/mail-accounts/:id
 * Remove a mail account
 */
router.delete(
  '/mail-accounts/:id',
  authenticateToken,
  async (req: AuthRequest, res: Response) => {
    try {
      const userId = req.userId!;
      const accountId = parseInt(req.params.id);

      if (isNaN(accountId)) {
        return res.status(400).json({ error: 'Invalid account ID' });
      }

      const existing = await prisma.mailAccount.findFirst({
        where: { id: accountId, userId },
      });

      if (!existing) {
        return res.status(404).json({ error: 'Mail account not found' });
      }

      await prisma.mailAccount.delete({
        where: { id: accountId },
      });

      res.json({ success: true, message: 'Mail account removed' });
    } catch (error) {
      logger.error('Remove mail account error:', error);
      res.status(500).json({ error: 'Failed to remove mail account' });
    }
  }
);

/**
 * POST /api/settings/test-connection
 * Test SMTP or IMAP connection
 */
router.post(
  '/test-connection',
  authenticateToken,
  async (req: AuthRequest, res: Response) => {
    try {
      const { type, host, port, username, password, encryption } = req.body;

      if (!type || !host || !port || !username || !password) {
        return res.status(400).json({ error: 'Missing required connection parameters' });
      }

      const startTime = Date.now();

      if (type === 'smtp') {
        const transporter = nodemailer.createTransport({
          host,
          port,
          secure: encryption === 'ssl',
          auth: {
            user: username,
            pass: password,
          },
          connectionTimeout: 10000,
        });

        await transporter.verify();
        transporter.close();

        const latency = Date.now() - startTime;

        res.json({
          success: true,
          type: 'smtp',
          latency,
          message: 'SMTP connection successful',
        });
      } else if (type === 'imap') {
        const client = new ImapFlow({
          host,
          port,
          secure: encryption === 'ssl',
          auth: {
            user: username,
            pass: password,
          },
          logger: false,
        });

        await client.connect();
        await client.logout();

        const latency = Date.now() - startTime;

        res.json({
          success: true,
          type: 'imap',
          latency,
          message: 'IMAP connection successful',
        });
      } else {
        return res.status(400).json({ error: 'Type must be "smtp" or "imap"' });
      }
    } catch (error: any) {
      logger.error('Connection test error:', error);
      res.status(400).json({
        success: false,
        error: error.message || 'Connection failed',
      });
    }
  }
);

export default router;
