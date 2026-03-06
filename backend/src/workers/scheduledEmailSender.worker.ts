import Queue from 'bull';
import { sendEmail } from '../services/SMTPService';
import prisma from '../config/database';
import { logger } from '../utils/logger';

const scheduledEmailQueue = new Queue('scheduled-emails', process.env.REDIS_URL!);

// Check every minute for emails to send
(async () => {
  try {
    const existingJobs = await scheduledEmailQueue.getRepeatableJobs();
    const alreadyScheduled = existingJobs.some(j => j.name === 'check-scheduled');
    if (!alreadyScheduled) {
      await scheduledEmailQueue.add(
        'check-scheduled',
        {},
        {
          repeat: { cron: '* * * * *' },
        }
      );
      logger.info('Registered check-scheduled repeating job');
    }
  } catch (error) {
    logger.error('Failed to register check-scheduled repeating job:', error);
  }
})();

scheduledEmailQueue.process('check-scheduled', async () => {
  const now = new Date();

  try {
    const emailsToSend = await prisma.scheduledEmail.findMany({
      where: {
        status: 'pending',
        scheduledFor: { lte: now },
      },
      include: {
        user: {
          include: {
            settings: true,
            mailAccounts: {
              where: { enabled: true },
              take: 1,
            },
          },
        },
      },
    });

    logger.info(`Scheduled email check: ${emailsToSend.length} emails to send`);

    for (const scheduledEmail of emailsToSend) {
      try {
        const activeAccount = scheduledEmail.user.mailAccounts[0];
        if (!activeAccount) {
          logger.warn(`No active mail account for user ${scheduledEmail.userId}, skipping scheduled email ${scheduledEmail.id}`);
          await prisma.scheduledEmail.update({
            where: { id: scheduledEmail.id },
            data: { status: 'failed', error: 'No active mail account' },
          });
          continue;
        }

        await sendEmail({
          userId: scheduledEmail.userId,
          to: scheduledEmail.to,
          cc: scheduledEmail.cc.length > 0 ? scheduledEmail.cc : undefined,
          bcc: scheduledEmail.bcc.length > 0 ? scheduledEmail.bcc : undefined,
          subject: scheduledEmail.subject,
          html: scheduledEmail.body,
        });

        await prisma.scheduledEmail.update({
          where: { id: scheduledEmail.id },
          data: { status: 'sent', sentAt: new Date() },
        });

        logger.info(`Sent scheduled email ${scheduledEmail.id} for user ${scheduledEmail.userId}`);
      } catch (error) {
        logger.error(`Failed to send scheduled email ${scheduledEmail.id}:`, error);
        await prisma.scheduledEmail.update({
          where: { id: scheduledEmail.id },
          data: {
            status: 'failed',
            error: error instanceof Error ? error.message : String(error),
          },
        });
      }
    }
  } catch (error) {
    logger.error('Scheduled email sender error:', error);
    throw error;
  }
});

export default scheduledEmailQueue;
