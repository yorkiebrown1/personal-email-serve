import multer from 'multer';
import path from 'path';
import fs from 'fs/promises';
import { v4 as uuidv4 } from 'uuid';
import type { Request } from 'express';
import prisma from '../config/database';
import { logger } from '../utils/logger';

const UPLOAD_DIR = path.join(__dirname, '../../uploads');

// Ensure upload directory exists
fs.mkdir(UPLOAD_DIR, { recursive: true }).catch((err) => {
  logger.error('Failed to create upload directory:', err);
});

// Configure multer storage
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, UPLOAD_DIR);
  },
  filename: (req, file, cb) => {
    const uniqueId = uuidv4();
    const ext = path.extname(file.originalname);
    cb(null, `${uniqueId}${ext}`);
  },
});

// File filter to validate uploads
const fileFilter = (req: Request, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
  // Allow common file types
  const allowedMimes = [
    'image/jpeg',
    'image/png',
    'image/gif',
    'image/webp',
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'text/plain',
    'text/csv',
  ];

  if (allowedMimes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(null, true); // Allow all files for email attachments
  }
};

// Multer upload configuration
export const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 25 * 1024 * 1024, // 25MB limit
  },
});

export interface AttachmentData {
  id: number;
  filename: string;
  mimeType: string;
  size: number;
  path: string;
  url: string;
}

export class AttachmentService {
  /**
   * Save attachment metadata to database
   */
  static async saveAttachment(
    emailId: string,
    file: Express.Multer.File
  ): Promise<AttachmentData> {
    try {
      const attachment = await prisma.attachment.create({
        data: {
          emailId,
          filename: file.originalname,
          mimeType: file.mimetype,
          size: file.size,
          path: file.path,
        },
      });

      return {
        id: attachment.id,
        filename: attachment.filename,
        mimeType: attachment.mimeType,
        size: attachment.size,
        path: attachment.path,
        url: `/api/attachments/${attachment.id}/download`,
      };
    } catch (error) {
      logger.error('Failed to save attachment:', error);
      throw new Error('Failed to save attachment');
    }
  }

  /**
   * Get attachment by ID
   */
  static async getAttachment(attachmentId: number) {
    try {
      const attachment = await prisma.attachment.findUnique({
        where: { id: attachmentId },
      });

      if (!attachment) {
        throw new Error('Attachment not found');
      }

      return attachment;
    } catch (error) {
      logger.error('Failed to get attachment:', error);
      throw error;
    }
  }

  /**
   * Delete attachment
   */
  static async deleteAttachment(attachmentId: number): Promise<void> {
    try {
      const attachment = await prisma.attachment.findUnique({
        where: { id: attachmentId },
      });

      if (!attachment) {
        throw new Error('Attachment not found');
      }

      // Delete file from filesystem
      await fs.unlink(attachment.path).catch((err) => {
        logger.warn('Failed to delete attachment file:', err);
      });

      // Delete from database
      await prisma.attachment.delete({
        where: { id: attachmentId },
      });
    } catch (error) {
      logger.error('Failed to delete attachment:', error);
      throw error;
    }
  }

  /**
   * Get attachments for an email
   */
  static async getEmailAttachments(emailId: string): Promise<AttachmentData[]> {
    try {
      const attachments = await prisma.attachment.findMany({
        where: { emailId },
      });

      return attachments.map((att) => ({
        id: att.id,
        filename: att.filename,
        mimeType: att.mimeType,
        size: att.size,
        path: att.path,
        url: `/api/attachments/${att.id}/download`,
      }));
    } catch (error) {
      logger.error('Failed to get email attachments:', error);
      throw error;
    }
  }

  /**
   * Generate multipart MIME attachment structure
   */
  static formatAttachmentForMIME(attachment: AttachmentData) {
    return {
      filename: attachment.filename,
      path: attachment.path,
      contentType: attachment.mimeType,
    };
  }

  /**
   * Format attachments for email sending
   */
  static async prepareAttachmentsForEmail(attachmentIds: number[]) {
    const attachments = await Promise.all(
      attachmentIds.map((id) => this.getAttachment(id))
    );

    return attachments.map((att) => ({
      filename: att.filename,
      path: att.path,
      contentType: att.mimeType,
    }));
  }
}
