import { ImapFlow } from 'imapflow';
import prisma from '../config/database';
import { decrypt } from '../utils/encryption';
import { logger } from '../utils/logger';

interface IMAPConfig {
  host: string;
  port: number;
  username: string;
  password: string;
  encryption: string;
}

interface ParsedMessage {
  messageId: string | undefined;
  envelope: {
    from: Array<{ name?: string; address?: string }>;
    to: Array<{ name?: string; address?: string }>;
    cc: Array<{ name?: string; address?: string }>;
    subject: string | undefined;
    date: Date | undefined;
  };
  flags: Set<string>;
  source?: Buffer;
}

/**
 * Connect to IMAP for a given mail account.
 */
export async function connectIMAP(accountId: number): Promise<ImapFlow> {
  const account = await prisma.mailAccount.findUnique({
    where: { id: accountId },
  });

  if (!account) {
    throw new Error(`Mail account ${accountId} not found`);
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

  try {
    await client.connect();
    logger.info(`IMAP connected for account ${accountId}`);
  } catch (error) {
    logger.error(`IMAP connection failed for account ${accountId}:`, error);
    throw error;
  }

  return client;
}

/**
 * Test an IMAP connection using provided config (without persisting).
 */
export async function testIMAPConnection(
  config: IMAPConfig
): Promise<{ success: boolean; message: string }> {
  const client = new ImapFlow({
    host: config.host,
    port: config.port,
    secure: config.encryption === 'ssl',
    auth: {
      user: config.username,
      pass: config.password,
    },
    logger: false,
  });

  try {
    await client.connect();
    await client.logout();
    return { success: true, message: 'IMAP connection successful' };
  } catch (error) {
    logger.error('IMAP connection test failed:', error);
    return {
      success: false,
      message: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Fetch new emails from INBOX since the given date.
 */
export async function fetchNewEmails(client: ImapFlow, since: Date): Promise<ParsedMessage[]> {
  const messages: ParsedMessage[] = [];

  const lock = await client.getMailboxLock('INBOX');
  try {
    for await (const msg of client.fetch(
      { since },
      { envelope: true, flags: true, source: true }
    )) {
      messages.push({
        messageId: msg.envelope?.messageId,
        envelope: {
          from: (msg.envelope?.from ?? []) as Array<{ name?: string; address?: string }>,
          to: (msg.envelope?.to ?? []) as Array<{ name?: string; address?: string }>,
          cc: (msg.envelope?.cc ?? []) as Array<{ name?: string; address?: string }>,
          subject: msg.envelope?.subject,
          date: msg.envelope?.date,
        },
        flags: msg.flags ?? new Set<string>(),
        source: msg.source,
      });
    }
  } finally {
    lock.release();
  }

  return messages;
}
