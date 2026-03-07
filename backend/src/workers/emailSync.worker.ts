import Queue from 'bull';
import { ImapFlow } from 'imapflow';
import { simpleParser } from 'mailparser';
import prisma from '../config/database';
import { decrypt } from '../utils/encryption';
import { logger } from '../utils/logger';

const syncQueue = new Queue('email-sync', process.env.REDIS_URL!);

const EMAIL_SNIPPET_MAX_LENGTH = 200;

interface SyncJob {
  userId: number;
  accountId: number;
}

syncQueue.process(async (job) => {
  const { userId, accountId } = job.data as SyncJob;

  try {
    const account = await prisma.mailAccount.findUnique({
      where: { id: accountId },
    });

    if (!account || !account.enabled) {
      logger.info(`Skipping sync for account ${accountId}: disabled or not found`);
      return { status: 'skipped', reason: 'Account disabled or not found' };
    }

    const client = new ImapFlow({
      host: account.imapHost,
      port: account.imapPort,
      secure: account.imapEncryption === 'ssl',
      auth: {
        user: account.imapUsername,
        pass: decrypt(account.imapPasswordEnc),
      },
      logger: false,
    });

    await client.connect();

    const since = new Date();
    since.setDate(since.getDate() - 7);

    let syncedCount = 0;

    const lock = await client.getMailboxLock('INBOX');
    try {
      for await (const msg of client.fetch(
        { since },
        { envelope: true, flags: true, source: true }
      )) {
        const messageId = msg.envelope?.messageId;
        if (!messageId) continue;

        // Skip if already in DB
        const existing = await prisma.email.findUnique({ where: { messageId } });
        if (existing) continue;

        const fromAddr = msg.envelope?.from?.[0];
        const toAddrs = (msg.envelope?.to ?? []).map(
          (a: { address?: string }) => a.address ?? ''
        );
        const ccAddrs = (msg.envelope?.cc ?? []).map(
          (a: { address?: string }) => a.address ?? ''
        );

        const isRead = msg.flags?.has('\\Seen') ?? false;

        // Parse the raw email source for body content and attachments
        let body = '';
        let snippet = '';
        let hasAttachments = false;
        if (msg.source) {
          try {
            const parsed = await simpleParser(msg.source);
            body = parsed.html || parsed.textAsHtml || parsed.text || '';
            const plainText = parsed.text || '';
            snippet = plainText.slice(0, EMAIL_SNIPPET_MAX_LENGTH).replace(/\s+/g, ' ').trim();
            hasAttachments = (parsed.attachments ?? []).length > 0;
          } catch (parseErr) {
            logger.warn(`Failed to parse email source for ${messageId}:`, parseErr);
          }
        }

        await prisma.email.create({
          data: {
            userId,
            messageId,
            from: {
              name: fromAddr?.name ?? '',
              email: fromAddr?.address ?? '',
            },
            to: toAddrs,
            cc: ccAddrs.length > 0 ? ccAddrs : undefined,
            subject: msg.envelope?.subject ?? '(no subject)',
            body,
            snippet,
            timestamp: msg.envelope?.date ?? new Date(),
            read: isRead,
            folder: 'inbox',
            hasAttachments,
          },
        });

        syncedCount++;
      }
    } finally {
      lock.release();
    }

    await client.logout();

    // Update lastSync timestamp
    await prisma.mailAccount.update({
      where: { id: accountId },
      data: { lastSync: new Date() },
    });

    // Record successful sync
    await prisma.syncLog.create({
      data: {
        accountId,
        status: 'success',
        emailsSynced: syncedCount,
      },
    });

    logger.info(`IMAP sync complete for account ${accountId}: ${syncedCount} emails synced`);
    return { status: 'success', emailsSynced: syncedCount };
  } catch (error) {
    logger.error(`IMAP sync error for account ${accountId}:`, error);

    await prisma.syncLog.create({
      data: {
        accountId,
        status: 'error',
        emailsSynced: 0,
        errorMessage: error instanceof Error ? error.message : String(error),
      },
    });

    throw error;
  }
});

// Trigger sync for all active accounts every 30 seconds
syncQueue.add(
  'sync-all-accounts',
  {},
  {
    repeat: { every: 30000 },
  }
);

syncQueue.process('sync-all-accounts', async () => {
  try {
    const accounts = await prisma.mailAccount.findMany({
      where: { enabled: true },
    });

    for (const account of accounts) {
      await triggerSync(account.userId, account.id);
    }

    logger.info(`Triggered sync for ${accounts.length} accounts`);
  } catch (error) {
    logger.error('Failed to trigger sync for all accounts:', error);
    throw error;
  }
});

/**
 * Manually trigger an IMAP sync for a specific account.
 */
export async function triggerSync(userId: number, accountId: number): Promise<void> {
  try {
    await syncQueue.add(
      { userId, accountId },
      {
        attempts: 3,
        backoff: { type: 'exponential', delay: 2000 },
      }
    );
    logger.info(`Sync triggered for account ${accountId}`);
  } catch (error) {
    logger.error(`Failed to trigger sync for account ${accountId}:`, error);
  }
}

export default syncQueue;
