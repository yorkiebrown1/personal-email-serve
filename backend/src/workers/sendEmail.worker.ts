import Queue from 'bull';
import nodemailer from 'nodemailer';
import type Mail from 'nodemailer/lib/mailer';
import prisma from '../config/database';
import { decrypt } from '../utils/encryption';
import { logger } from '../utils/logger';

const sendEmailQueue = new Queue('send-email', process.env.REDIS_URL!);

interface EmailData {
  to: string[];
  cc?: string[];
  bcc?: string[];
  subject: string;
  html: string;
  attachments?: Mail.Attachment[];
  inReplyTo?: string;
  references?: string;
}

interface SendEmailJob {
  userId: number;
  emailData: EmailData;
  delaySeconds: number;
}

sendEmailQueue.process(async (job) => {
  const { userId, emailData } = job.data as SendEmailJob;

  try {
    const mailAccount = await prisma.mailAccount.findFirst({
      where: { userId, enabled: true },
    });

    if (!mailAccount) {
      throw new Error(`No active mail account found for user ${userId}`);
    }

    const transporter = nodemailer.createTransport({
      host: mailAccount.smtpHost,
      port: mailAccount.smtpPort,
      secure: mailAccount.smtpEncryption === 'ssl',
      auth: {
        user: mailAccount.smtpUsername,
        pass: decrypt(mailAccount.smtpPasswordEnc),
      },
    });

    const info = await transporter.sendMail({
      from: `"${mailAccount.displayName || ''}" <${mailAccount.smtpUsername}>`,
      to: emailData.to,
      cc: emailData.cc,
      bcc: emailData.bcc,
      subject: emailData.subject,
      html: emailData.html,
      attachments: emailData.attachments,
      inReplyTo: emailData.inReplyTo,
      references: emailData.references,
    });

    logger.info(`Email sent for user ${userId}`, { messageId: info.messageId });

    // Save a copy to the sent folder
    await prisma.email.create({
      data: {
        userId,
        messageId: info.messageId,
        from: {
          name: mailAccount.displayName || '',
          email: mailAccount.smtpUsername,
        },
        to: emailData.to,
        cc: emailData.cc,
        bcc: emailData.bcc,
        subject: emailData.subject,
        body: emailData.html,
        snippet: emailData.subject.substring(0, 100),
        timestamp: new Date(),
        read: true,
        folder: 'sent',
        hasAttachments: (emailData.attachments?.length ?? 0) > 0,
      },
    });

    return { status: 'sent', messageId: info.messageId };
  } catch (error) {
    logger.error(`Send email error for user ${userId}:`, error);
    throw error;
  }
});

/**
 * Schedule an email to be sent after a delay (supports undo-send).
 * Returns the Bull job so the caller can store the job ID for cancellation.
 */
export async function scheduleEmail(
  userId: number,
  emailData: EmailData,
  delaySeconds: number
): Promise<Queue.Job> {
  const job = await sendEmailQueue.add(
    { userId, emailData, delaySeconds },
    {
      delay: delaySeconds * 1000,
      attempts: 3,
      backoff: { type: 'exponential', delay: 2000 },
    }
  );

  logger.info(`Email scheduled for user ${userId} with delay ${delaySeconds}s`, {
    jobId: job.id,
  });

  return job;
}

/**
 * Cancel a scheduled (not yet sent) email by job ID.
 */
export async function cancelScheduledEmail(jobId: string): Promise<boolean> {
  try {
    const job = await sendEmailQueue.getJob(jobId);
    if (!job) {
      logger.warn(`Job ${jobId} not found for cancellation`);
      return false;
    }
    await job.remove();
    logger.info(`Cancelled scheduled email job ${jobId}`);
    return true;
  } catch (error) {
    logger.error(`Failed to cancel job ${jobId}:`, error);
    return false;
  }
}

export default sendEmailQueue;
