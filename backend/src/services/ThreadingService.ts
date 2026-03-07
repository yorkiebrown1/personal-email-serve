import prisma from '../config/database';
import { logger } from '../utils/logger';

interface EmailFrom {
  name?: string;
  email: string;
}

interface EmailWithThread {
  id: number;
  messageId: string;
  threadId: string | null;
  inReplyTo: string | null;
  references: string | null;
  subject: string;
  from: EmailFrom;
  timestamp: Date;
  read: boolean;
  starred: boolean;
  snippet: string | null;
}

interface Thread {
  threadId: string;
  subject: string;
  participants: string[];
  emailCount: number;
  lastMessageDate: Date;
  unreadCount: number;
  hasStarred: boolean;
  emails: EmailWithThread[];
}

export class ThreadingService {
  /**
   * Parse References and In-Reply-To headers to extract message IDs
   */
  static parseReferences(references: string | null): string[] {
    if (!references) return [];
    
    // References header contains space-separated message IDs in angle brackets
    const matches = references.match(/<[^>]+>/g);
    if (!matches) return [];
    
    return matches.map((id) => id.slice(1, -1));
  }

  /**
   * Generate or find thread ID for an email
   */
  static async generateThreadId(
    messageId: string,
    inReplyTo: string | null,
    references: string | null,
    subject: string
  ): Promise<string> {
    try {
      // If this is a reply, try to find the parent thread
      if (inReplyTo) {
        const parentEmail = await prisma.email.findUnique({
          where: { messageId: inReplyTo },
          select: { threadId: true },
        });

        if (parentEmail?.threadId) {
          return parentEmail.threadId;
        }
      }

      // Check references header
      if (references) {
        const refIds = this.parseReferences(references);
        
        for (const refId of refIds) {
          const refEmail = await prisma.email.findUnique({
            where: { messageId: refId },
            select: { threadId: true },
          });

          if (refEmail?.threadId) {
            return refEmail.threadId;
          }
        }
      }

      // Try to find by normalized subject
      const normalizedSubject = this.normalizeSubject(subject);
      const recentEmail = await prisma.email.findFirst({
        where: {
          subject: {
            contains: normalizedSubject,
          },
          timestamp: {
            gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000), // Last 7 days
          },
        },
        orderBy: { timestamp: 'desc' },
        select: { threadId: true },
      });

      if (recentEmail?.threadId) {
        return recentEmail.threadId;
      }

      // Generate new thread ID
      return `thread_${messageId}`;
    } catch (error) {
      logger.error('Error generating thread ID:', error);
      return `thread_${messageId}`;
    }
  }

  /**
   * Normalize subject line for thread matching
   * Removes Re:, Fwd:, etc. prefixes
   */
  static normalizeSubject(subject: string): string {
    return subject
      .replace(/^(Re|RE|re|Fwd|FWD|fwd):\s*/gi, '')
      .trim()
      .toLowerCase();
  }

  /**
   * Update email with thread information
   */
  static async updateEmailThread(
    emailId: number,
    inReplyTo: string | null,
    references: string | null
  ): Promise<void> {
    try {
      const email = await prisma.email.findUnique({
        where: { id: emailId },
      });

      if (!email) {
        throw new Error('Email not found');
      }

      const threadId = await this.generateThreadId(
        email.messageId,
        inReplyTo,
        references,
        email.subject
      );

      await prisma.email.update({
        where: { id: emailId },
        data: {
          threadId,
          inReplyTo,
          references,
        },
      });

      logger.info(`Updated email ${emailId} with thread ${threadId}`);
    } catch (error) {
      logger.error('Error updating email thread:', error);
      throw error;
    }
  }

  /**
   * Get all threads for a user
   */
  static async getThreads(
    userId: number,
    folder: string = 'inbox',
    page: number = 1,
    limit: number = 50
  ): Promise<{ threads: Thread[]; total: number; page: number }> {
    try {
      const skip = (page - 1) * limit;

      // Get emails grouped by thread
      const emails = await prisma.email.findMany({
        where: {
          userId,
          folder,
          threadId: { not: null },
        },
        orderBy: { timestamp: 'desc' },
        select: {
          id: true,
          messageId: true,
          threadId: true,
          inReplyTo: true,
          references: true,
          subject: true,
          from: true,
          timestamp: true,
          read: true,
          starred: true,
          snippet: true,
        },
      });

      // Group emails by thread
      const threadMap = new Map<string, EmailWithThread[]>();
      
      for (const email of emails) {
        if (!email.threadId) continue;
        
        if (!threadMap.has(email.threadId)) {
          threadMap.set(email.threadId, []);
        }
        threadMap.get(email.threadId)!.push({
          ...email,
          from: email.from as unknown as EmailFrom,
        } as EmailWithThread);
      }

      // Build thread objects
      const threads: Thread[] = Array.from(threadMap.entries())
        .map(([threadId, threadEmails]) => {
          // Sort emails in thread by timestamp
          threadEmails.sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());

          const lastEmail = threadEmails[threadEmails.length - 1];
          const participants = new Set<string>();
          
          threadEmails.forEach((email) => {
            const from = email.from as unknown as EmailFrom;
            if (from?.email) {
              participants.add(from.email);
            }
          });

          const unreadCount = threadEmails.filter((e) => !e.read).length;
          const hasStarred = threadEmails.some((e) => e.starred);

          return {
            threadId,
            subject: lastEmail.subject,
            participants: Array.from(participants),
            emailCount: threadEmails.length,
            lastMessageDate: lastEmail.timestamp,
            unreadCount,
            hasStarred,
            emails: threadEmails,
          };
        })
        .sort((a, b) => b.lastMessageDate.getTime() - a.lastMessageDate.getTime());

      // Paginate
      const total = threads.length;
      const paginatedThreads = threads.slice(skip, skip + limit);

      return {
        threads: paginatedThreads,
        total,
        page,
      };
    } catch (error) {
      logger.error('Error getting threads:', error);
      throw error;
    }
  }

  /**
   * Get a single thread by ID
   */
  static async getThreadById(
    userId: number,
    threadId: string
  ): Promise<Thread | null> {
    try {
      const emails = await prisma.email.findMany({
        where: {
          userId,
          threadId,
        },
        orderBy: { timestamp: 'asc' },
        select: {
          id: true,
          messageId: true,
          threadId: true,
          inReplyTo: true,
          references: true,
          subject: true,
          from: true,
          timestamp: true,
          read: true,
          starred: true,
          snippet: true,
          body: true,
          to: true,
          cc: true,
          hasAttachments: true,
        },
      });

      if (emails.length === 0) {
        return null;
      }

      const participants = new Set<string>();
      emails.forEach((email) => {
        const from = email.from as unknown as EmailFrom;
        if (from?.email) {
          participants.add(from.email);
        }
      });

      const lastEmail = emails[emails.length - 1];
      const unreadCount = emails.filter((e) => !e.read).length;
      const hasStarred = emails.some((e) => e.starred);

      return {
        threadId,
        subject: lastEmail.subject,
        participants: Array.from(participants),
        emailCount: emails.length,
        lastMessageDate: lastEmail.timestamp,
        unreadCount,
        hasStarred,
        emails: emails.map((e) => ({
          ...e,
          from: e.from as unknown as EmailFrom,
        })) as EmailWithThread[],
      };
    } catch (error) {
      logger.error('Error getting thread by ID:', error);
      throw error;
    }
  }
}
