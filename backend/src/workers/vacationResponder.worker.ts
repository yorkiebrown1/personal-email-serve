import Queue from 'bull';
import prisma from '../config/database';
import nodemailer from 'nodemailer';
import { decrypt } from '../utils/encryption';
import { logger } from '../utils/logger';

const vacationQueue = new Queue('vacation-responder', process.env.REDIS_URL!);

interface VacationResponderConfig {
  enabled: boolean;
  startDate: string;
  endDate: string;
  message: string;
  subject?: string;
}

interface VacationJob {
  userId: number;
  emailId: number;
  senderEmail: string;
  senderName?: string;
}

vacationQueue.process(async (job) => {
  const { userId, emailId, senderEmail, senderName: _senderName } = job.data as VacationJob;

  try {
    // Get user settings
    const settings = await prisma.settings.findUnique({
      where: { userId },
    });

    if (!settings?.vacationResponder) {
      logger.info(`No vacation responder configured for user ${userId}`);
      return { status: 'skipped', reason: 'Not configured' };
    }

    const config = settings.vacationResponder as unknown as VacationResponderConfig;

    // Check if vacation responder is enabled
    if (!config.enabled) {
      return { status: 'skipped', reason: 'Not enabled' };
    }

    // Check if current date is within vacation period
    const now = new Date();
    const startDate = new Date(config.startDate);
    const endDate = new Date(config.endDate);

    if (now < startDate || now > endDate) {
      return { status: 'skipped', reason: 'Outside vacation period' };
    }

    // Check if we've already replied to this sender
    const existingReply = await prisma.vacationReply.findUnique({
      where: {
        userId_senderEmail: {
          userId,
          senderEmail,
        },
      },
    });

    if (existingReply) {
      // Check if reply was sent within the vacation period
      if (existingReply.repliedAt >= startDate && existingReply.repliedAt <= endDate) {
        logger.info(`Already sent vacation reply to ${senderEmail} for user ${userId}`);
        return { status: 'skipped', reason: 'Already replied to this sender' };
      }
    }

    // Get user's mail account to send reply
    const mailAccount = await prisma.mailAccount.findFirst({
      where: { userId, enabled: true },
    });

    if (!mailAccount) {
      logger.warn(`No active mail account found for user ${userId}`);
      return { status: 'error', reason: 'No active mail account' };
    }

    // Create transporter
    const transporter = nodemailer.createTransport({
      host: mailAccount.smtpHost,
      port: mailAccount.smtpPort,
      secure: mailAccount.smtpEncryption === 'ssl',
      auth: {
        user: mailAccount.smtpUsername,
        pass: decrypt(mailAccount.smtpPasswordEnc),
      },
    });

    // Get the original email to reply to
    const originalEmail = await prisma.email.findUnique({
      where: { id: emailId },
    });

    if (!originalEmail) {
      return { status: 'error', reason: 'Original email not found' };
    }

    // Prepare vacation reply
    const subject = config.subject || `Re: ${originalEmail.subject}`;
    const message = config.message;

    // Send vacation reply
    const info = await transporter.sendMail({
      from: `"${mailAccount.displayName || ''}" <${mailAccount.smtpUsername}>`,
      to: senderEmail,
      subject,
      text: message,
      html: `<p>${message.replace(/\n/g, '<br>')}</p>`,
      inReplyTo: originalEmail.messageId,
      references: originalEmail.messageId,
    });

    logger.info(`Sent vacation reply to ${senderEmail} for user ${userId}`);

    // Record that we've replied to this sender
    await prisma.vacationReply.upsert({
      where: {
        userId_senderEmail: {
          userId,
          senderEmail,
        },
      },
      update: {
        repliedAt: new Date(),
      },
      create: {
        userId,
        senderEmail,
        repliedAt: new Date(),
      },
    });

    // Save sent vacation reply to sent folder
    await prisma.email.create({
      data: {
        userId,
        messageId: info.messageId,
        from: {
          name: mailAccount.displayName || '',
          email: mailAccount.smtpUsername,
        },
        to: [senderEmail],
        subject,
        body: message,
        snippet: message.substring(0, 100),
        timestamp: new Date(),
        read: true,
        folder: 'sent',
        hasAttachments: false,
      },
    });

    return { status: 'sent', to: senderEmail, messageId: info.messageId };
  } catch (error) {
    logger.error('Vacation responder error:', error);
    throw error;
  }
});

/**
 * Schedule vacation reply for a received email
 */
export async function scheduleVacationReply(
  userId: number,
  emailId: number,
  senderEmail: string,
  senderName?: string
): Promise<void> {
  try {
    await vacationQueue.add(
      'vacation-reply',
      {
        userId,
        emailId,
        senderEmail,
        senderName,
      },
      {
        attempts: 3,
        backoff: {
          type: 'exponential',
          delay: 2000,
        },
      }
    );

    logger.info(`Scheduled vacation reply check for ${senderEmail}`);
  } catch (error) {
    logger.error('Failed to schedule vacation reply:', error);
  }
}

/**
 * Clean up old vacation replies (older than 30 days)
 */
export async function cleanupOldVacationReplies(): Promise<void> {
  try {
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const result = await prisma.vacationReply.deleteMany({
      where: {
        repliedAt: {
          lt: thirtyDaysAgo,
        },
      },
    });

    logger.info(`Cleaned up ${result.count} old vacation replies`);
  } catch (error) {
    logger.error('Failed to cleanup old vacation replies:', error);
  }
}

// Schedule cleanup every day
vacationQueue.add(
  'cleanup-old-replies',
  {},
  {
    repeat: { cron: '0 0 * * *' }, // Daily at midnight
  }
);

export default vacationQueue;
