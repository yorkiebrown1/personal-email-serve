import Queue from 'bull';
import { ImapFlow } from 'imapflow';
import { simpleParser, ParsedMail, AddressObject } from 'mailparser';
import prisma from '../config/database';
import { decrypt } from '../utils/encryption';
import { logger } from '../utils/logger';
import { ThreadingService } from '../services/ThreadingService';
import { scheduleVacationReply } from './vacationResponder.worker';

const syncQueue = new Queue('imap-sync', process.env.REDIS_URL!);

const SYNC_INTERVAL = parseInt(process.env.SYNC_INTERVAL || '30000', 10);

interface SyncJob {
  accountId: number;
  userId: number;
  fullSync?: boolean;
}

/**
 * Parse an email source buffer into a ParsedMail object
 */
async function parseEmail(source: Buffer): Promise<ParsedMail> {
  return new Promise((resolve, reject) => {
    simpleParser(source, (err: any, parsed: ParsedMail) => {
      if (err) reject(err);
      else resolve(parsed);
    });
  });
}

/**
 * Process IMAP sync jobs
 */
syncQueue.process(async (job) => {
  const { accountId, userId, fullSync } = job.data as SyncJob;

  let emailsSynced = 0;

  try {
    // Get the mail account
    const account = await prisma.mailAccount.findFirst({
      where: { id: accountId, userId, enabled: true },
    });

    if (!account) {
      logger.warn(`Mail account ${accountId} not found or disabled`);
      return { status: 'skipped', reason: 'Account not found or disabled' };
    }

    // Connect to IMAP server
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

    // Define folders to sync
    const folders = ['INBOX', 'Sent', 'Drafts', 'Trash', 'Spam'];
    const folderMap: Record<string, string> = {
      'INBOX': 'inbox',
      'Sent': 'sent',
      '[Gmail]/Sent Mail': 'sent',
      'Drafts': 'drafts',
      '[Gmail]/Drafts': 'drafts',
      'Trash': 'trash',
      '[Gmail]/Trash': 'trash',
      'Spam': 'spam',
      '[Gmail]/Spam': 'spam',
      'Junk': 'spam',
    };

    for (const folder of folders) {
      try {
        const lock = await client.getMailboxLock(folder);

        try {
          // Determine which messages to fetch
          let searchCriteria: any;

          if (fullSync || !account.lastSync) {
            // Full sync: get last 500 messages
            const mailbox = client.mailbox;
            const totalMessages = mailbox ? (mailbox as any).exists || 0 : 0;
            const startSeq = Math.max(1, totalMessages - 499);
            searchCriteria = `${startSeq}:*`;
          } else {
            // Incremental sync: get messages since last sync
            searchCriteria = { since: account.lastSync };
          }

          const messages = client.fetch(searchCriteria, {
            envelope: true,
            source: true,
            uid: true,
            flags: true,
          });

          for await (const msg of messages) {
            try {
              if (!msg.source) continue;

              const parsed = await parseEmail(msg.source);

              const messageId = parsed.messageId || `${msg.uid}@${account.domain}`;

              // Skip if we already have this message
              const existing = await prisma.email.findUnique({
                where: { messageId },
              });

              if (existing) continue;

              // Build the from object
              const fromAddress = parsed.from?.value?.[0];
              const from = {
                name: fromAddress?.name || '',
                email: fromAddress?.address || '',
              };

              // Build recipient lists
              const toAddresses: AddressObject[] = parsed.to
                ? (Array.isArray(parsed.to) ? parsed.to : [parsed.to]) as AddressObject[]
                : [];
              const to = toAddresses
                .flatMap((addr: AddressObject) => addr.value.map((v) => v.address || ''))
                .filter(Boolean);

              const ccAddresses: AddressObject[] = parsed.cc
                ? (Array.isArray(parsed.cc) ? parsed.cc : [parsed.cc]) as AddressObject[]
                : [];
              const cc = ccAddresses.length > 0
                ? ccAddresses
                    .flatMap((addr: AddressObject) => addr.value.map((v) => v.address || ''))
                    .filter(Boolean)
                : undefined;

              // Build references string
              const refsValue = parsed.references;
              const refsString = refsValue
                ? (Array.isArray(refsValue) ? refsValue.join(' ') : String(refsValue))
                : null;

              // Generate thread ID
              const threadId = await ThreadingService.generateThreadId(
                messageId,
                parsed.inReplyTo || null,
                refsString,
                parsed.subject || '(no subject)'
              );

              // Determine folder name
              const dbFolder = folderMap[folder] || folder.toLowerCase();

              // Extract text content
              const body = parsed.html || parsed.textAsHtml || parsed.text || '';
              const textBody = parsed.text || '';
              const snippet = textBody.substring(0, 200).replace(/\s+/g, ' ').trim();

              // Check if message has attachments
              const hasAttachments = (parsed.attachments?.length || 0) > 0;

              // Check flags
              const isRead = msg.flags?.has('\\Seen') || false;
              const isStarred = msg.flags?.has('\\Flagged') || false;

              // Create email record
              await prisma.email.create({
                data: {
                  userId,
                  messageId,
                  threadId,
                  inReplyTo: parsed.inReplyTo || null,
                  references: refsString,
                  from,
                  to,
                  cc,
                  subject: parsed.subject || '(no subject)',
                  body: typeof body === 'string' ? body : '',
                  snippet,
                  timestamp: parsed.date || new Date(),
                  read: isRead,
                  starred: isStarred,
                  folder: dbFolder,
                  hasAttachments,
                },
              });

              emailsSynced++;

              // Schedule vacation reply check for new inbox messages
              if (dbFolder === 'inbox' && from.email) {
                scheduleVacationReply(userId, 0, from.email, from.name).catch(() => {});
              }
            } catch (msgError) {
              logger.warn(`Failed to process message ${msg.uid} in ${folder}:`, msgError);
            }
          }
        } finally {
          lock.release();
        }
      } catch (folderError: any) {
        // Folder might not exist on all servers, skip silently
        if (folderError.response?.includes('NO')) {
          logger.debug(`Folder ${folder} not available on server`);
        } else {
          logger.warn(`Error syncing folder ${folder}:`, folderError);
        }
      }
    }

    await client.logout();

    // Update last sync time
    await prisma.mailAccount.update({
      where: { id: accountId },
      data: { lastSync: new Date() },
    });

    // Log sync result
    await prisma.syncLog.create({
      data: {
        accountId,
        status: 'success',
        emailsSynced,
      },
    });

    logger.info(`IMAP sync completed for account ${accountId}: ${emailsSynced} emails synced`);

    return { status: 'success', emailsSynced };
  } catch (error: any) {
    logger.error(`IMAP sync failed for account ${accountId}:`, error);

    // Log sync error
    await prisma.syncLog.create({
      data: {
        accountId,
        status: 'error',
        emailsSynced,
        errorMessage: error.message,
      },
    });

    throw error;
  }
});

/**
 * Schedule a sync for a specific mail account
 */
export async function scheduleSyncForAccount(
  accountId: number,
  userId: number,
  fullSync = false
): Promise<void> {
  try {
    await syncQueue.add(
      'sync',
      { accountId, userId, fullSync },
      {
        attempts: 3,
        backoff: {
          type: 'exponential',
          delay: 5000,
        },
        removeOnComplete: 100,
        removeOnFail: 50,
      }
    );

    logger.info(`Scheduled IMAP sync for account ${accountId}`);
  } catch (error) {
    logger.error('Failed to schedule IMAP sync:', error);
  }
}

/**
 * Schedule syncs for all enabled accounts of a user
 */
export async function scheduleSyncForUser(userId: number): Promise<void> {
  const accounts = await prisma.mailAccount.findMany({
    where: { userId, enabled: true },
  });

  for (const account of accounts) {
    await scheduleSyncForAccount(account.id, userId);
  }
}

/**
 * Start periodic sync for all enabled accounts
 */
export async function startPeriodicSync(): Promise<void> {
  // Schedule periodic sync
  syncQueue.add(
    'periodic-sync',
    {},
    {
      repeat: { every: SYNC_INTERVAL },
      removeOnComplete: true,
    }
  );

  logger.info(`Periodic IMAP sync started (every ${SYNC_INTERVAL}ms)`);
}

// Handle periodic sync job
syncQueue.process('periodic-sync', async () => {
  try {
    const accounts = await prisma.mailAccount.findMany({
      where: { enabled: true },
    });

    for (const account of accounts) {
      await scheduleSyncForAccount(account.id, account.userId);
    }
  } catch (error) {
    logger.error('Periodic sync scheduling error:', error);
  }
});

export default syncQueue;
