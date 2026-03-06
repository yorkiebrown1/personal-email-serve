import nodemailer from 'nodemailer';
import type { SentMessageInfo } from 'nodemailer';
import prisma from '../config/database';
import { decrypt } from '../utils/encryption';
import { logger } from '../utils/logger';

interface SendEmailOptions {
  userId: number;
  to: string[];
  cc?: string[];
  bcc?: string[];
  subject: string;
  html: string;
  text?: string;
  attachments?: any[];
  inReplyTo?: string;
  references?: string;
}

/**
 * Send an email using the user's active mail account SMTP settings.
 */
export async function sendEmail(options: SendEmailOptions): Promise<SentMessageInfo> {
  const { userId, to, cc, bcc, subject, html, text, attachments, inReplyTo, references } = options;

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

  let info: SentMessageInfo;
  try {
    info = await transporter.sendMail({
      from: `"${mailAccount.displayName || ''}" <${mailAccount.smtpUsername}>`,
      to,
      cc,
      bcc,
      subject,
      html,
      text,
      attachments,
      inReplyTo,
      references,
    });
  } finally {
    transporter.close();
  }

  logger.info(`Email sent via SMTP for user ${userId}`, { messageId: info.messageId });

  return info;
}

/**
 * Test the SMTP connection for a user's active mail account.
 */
export async function testSMTPConnection(userId: number): Promise<{ success: boolean; message: string }> {
  try {
    const mailAccount = await prisma.mailAccount.findFirst({
      where: { userId, enabled: true },
    });

    if (!mailAccount) {
      return { success: false, message: 'No active mail account found' };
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

    await transporter.verify();
    logger.info(`SMTP connection verified for user ${userId}`);
    return { success: true, message: 'SMTP connection successful' };
  } catch (error) {
    logger.error(`SMTP connection test failed for user ${userId}:`, error);
    return { success: false, message: error instanceof Error ? error.message : 'Unknown error' };
  }
}
