import Queue from 'bull';
import nodemailer from 'nodemailer';
import prisma from '../config/database';
import { decrypt } from '../utils/encryption';
import { logger } from '../utils/logger';
import { ThreadingService } from '../services/ThreadingService';
import { AttachmentService } from '../services/AttachmentService';
import { v4 as uuidv4 } from 'uuid';

const sendQueue = new Queue('send-email', process.env.REDIS_URL!);

interface SendEmailJob {
  userId: number;
  accountId?: number;
  to: string[];
  cc?: string[];
  bcc?: string[];
  subject: string;
  body: string;
  htmlBody?: string;
  attachmentIds?: number[];
  inReplyTo?: string;
  references?: string;
  isDraft?: boolean;
  scheduledAt?: string;
}

interface UndoableJob {
  jobId: string;
  userId: number;
  cancelledAt?: Date;
}

// Track undo-able emails (in-memory for simplicity, could use Redis)
const undoableEmails = new Map<string, UndoableJob>();

/**
 * Process send email jobs
 */
sendQueue.process(async (job) => {
  const data = job.data as SendEmailJob;
  const {
    userId,
    accountId,
    to,
    cc,
    bcc,
    subject,
    body,
    htmlBody,
    attachmentIds,
    inReplyTo,
    references,
    isDraft,
  } = data;

  try {
    // Check if this email was cancelled (undo send)
    const undoKey = job.id?.toString();
    if (undoKey && undoableEmails.has(undoKey)) {
      const undoInfo = undoableEmails.get(undoKey)!;
      if (undoInfo.cancelledAt) {
        undoableEmails.delete(undoKey);
        logger.info(`Email send cancelled (undo) for job ${undoKey}`);
        return { status: 'cancelled', reason: 'User cancelled send' };
      }
    }

    // If it's a draft, just save it
    if (isDraft) {
      const messageId = `draft-${uuidv4()}@mailforge.local`;

      await prisma.email.create({
        data: {
          userId,
          messageId,
          from: { name: '', email: '' }, // Will be filled from account
          to,
          cc,
          bcc,
          subject,
          body,
          snippet: body.replace(/<[^>]*>/g, '').substring(0, 200),
          timestamp: new Date(),
          read: true,
          folder: 'drafts',
          hasAttachments: (attachmentIds?.length || 0) > 0,
        },
      });

      return { status: 'draft_saved', messageId };
    }

    // Get the mail account to send from
    let account;
    if (accountId) {
      account = await prisma.mailAccount.findFirst({
        where: { id: accountId, userId, enabled: true },
      });
    } else {
      // Use first enabled account
      account = await prisma.mailAccount.findFirst({
        where: { userId, enabled: true },
      });
    }

    if (!account) {
      throw new Error('No active mail account found. Please configure a mail account in settings.');
    }

    // Create transporter
    const transporter = nodemailer.createTransport({
      host: account.smtpHost,
      port: account.smtpPort,
      secure: account.smtpEncryption === 'ssl',
      auth: {
        user: account.smtpUsername,
        pass: decrypt(account.smtpPasswordEnc),
      },
    });

    // Prepare attachments
    let mailAttachments: any[] = [];
    if (attachmentIds && attachmentIds.length > 0) {
      mailAttachments = await AttachmentService.prepareAttachmentsForEmail(attachmentIds);
    }

    // Build mail options
    const mailOptions: nodemailer.SendMailOptions = {
      from: `"${account.displayName || ''}" <${account.smtpUsername}>`,
      to: to.join(', '),
      subject,
      text: body.replace(/<[^>]*>/g, ''),
      html: htmlBody || body,
      attachments: mailAttachments,
    };

    if (cc && cc.length > 0) {
      mailOptions.cc = cc.join(', ');
    }

    if (bcc && bcc.length > 0) {
      mailOptions.bcc = bcc.join(', ');
    }

    if (inReplyTo) {
      mailOptions.inReplyTo = inReplyTo;
    }

    if (references) {
      mailOptions.references = references;
    }

    // Send the email
    const info = await transporter.sendMail(mailOptions);

    logger.info(`Email sent: ${info.messageId} to ${to.join(', ')}`);

    // Generate thread ID for sent email
    const threadId = await ThreadingService.generateThreadId(
      info.messageId,
      inReplyTo || null,
      references || null,
      subject
    );

    // Save to sent folder
    await prisma.email.create({
      data: {
        userId,
        messageId: info.messageId,
        threadId,
        inReplyTo: inReplyTo || null,
        references: references || null,
        from: {
          name: account.displayName || '',
          email: account.smtpUsername,
        },
        to,
        cc,
        bcc,
        subject,
        body: htmlBody || body,
        snippet: body.replace(/<[^>]*>/g, '').substring(0, 200),
        timestamp: new Date(),
        read: true,
        folder: 'sent',
        hasAttachments: mailAttachments.length > 0,
      },
    });

    // Clean up undo tracking
    if (undoKey) {
      undoableEmails.delete(undoKey);
    }

    return { status: 'sent', messageId: info.messageId };
  } catch (error: any) {
    logger.error('Send email error:', error);
    throw error;
  }
});

/**
 * Queue an email for sending (with undo-send delay support)
 */
export async function queueEmail(
  data: SendEmailJob,
  undoDelaySeconds = 0
): Promise<{ jobId: string; undoable: boolean }> {
  const job = await sendQueue.add('send', data, {
    delay: undoDelaySeconds > 0 ? undoDelaySeconds * 1000 : 0,
    attempts: 3,
    backoff: {
      type: 'exponential',
      delay: 2000,
    },
    removeOnComplete: 100,
    removeOnFail: 50,
  });

  const jobId = job.id.toString();

  if (undoDelaySeconds > 0) {
    undoableEmails.set(jobId, {
      jobId,
      userId: data.userId,
    });

    // Clean up undo tracking after delay expires
    setTimeout(() => {
      undoableEmails.delete(jobId);
    }, (undoDelaySeconds + 5) * 1000);
  }

  logger.info(`Email queued for sending: job ${jobId}, delay: ${undoDelaySeconds}s`);

  return {
    jobId,
    undoable: undoDelaySeconds > 0,
  };
}

/**
 * Cancel a queued email (undo send)
 */
export async function cancelEmail(jobId: string, userId: number): Promise<boolean> {
  try {
    const job = await sendQueue.getJob(jobId);

    if (!job) {
      return false;
    }

    // Verify ownership
    const jobData = job.data as SendEmailJob;
    if (jobData.userId !== userId) {
      return false;
    }

    // Check if job is still delayed (not yet processed)
    const state = await job.getState();
    if (state === 'delayed' || state === 'waiting') {
      await job.remove();
      undoableEmails.delete(jobId);
      logger.info(`Email send cancelled: job ${jobId}`);
      return true;
    }

    // If currently being processed, mark for cancellation
    if (undoableEmails.has(jobId)) {
      undoableEmails.set(jobId, {
        ...undoableEmails.get(jobId)!,
        cancelledAt: new Date(),
      });
      return true;
    }

    return false;
  } catch (error) {
    logger.error('Cancel email error:', error);
    return false;
  }
}

/**
 * Save a draft email
 */
export async function saveDraft(data: SendEmailJob): Promise<{ jobId: string }> {
  return queueEmail({ ...data, isDraft: true });
}

export default sendQueue;
