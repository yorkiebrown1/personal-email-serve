import express, { Request, Response } from 'express';
import { authenticateToken, AuthRequest } from '../middleware/auth';
import { AttachmentService, upload } from '../services/AttachmentService';
import { logger } from '../utils/logger';
import fs from 'fs/promises';

const router = express.Router();

/**
 * POST /api/attachments/upload
 * Upload one or multiple attachments
 */
router.post(
  '/upload',
  authenticateToken,
  upload.array('files', 10), // Max 10 files
  async (req: AuthRequest, res: Response) => {
    try {
      const files = req.files as Express.Multer.File[];
      const emailId = req.body.emailId || 'temp_' + Date.now();

      if (!files || files.length === 0) {
        return res.status(400).json({ error: 'No files uploaded' });
      }

      const attachments = await Promise.all(
        files.map((file) => AttachmentService.saveAttachment(emailId, file))
      );

      res.json({
        success: true,
        attachments,
      });
    } catch (error) {
      logger.error('Attachment upload error:', error);
      res.status(500).json({ error: 'Failed to upload attachments' });
    }
  }
);

/**
 * GET /api/attachments/:id/download
 * Download an attachment
 */
router.get(
  '/:id/download',
  authenticateToken,
  async (req: AuthRequest, res: Response) => {
    try {
      const attachmentId = parseInt(req.params.id);

      if (isNaN(attachmentId)) {
        return res.status(400).json({ error: 'Invalid attachment ID' });
      }

      const attachment = await AttachmentService.getAttachment(attachmentId);

      // Check if file exists
      try {
        await fs.access(attachment.path);
      } catch {
        logger.error(`Attachment file not found: ${attachment.path}`);
        return res.status(404).json({ error: 'Attachment file not found' });
      }

      // Set headers for download
      res.setHeader('Content-Type', attachment.mimeType);
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="${encodeURIComponent(attachment.filename)}"`
      );
      res.setHeader('Content-Length', attachment.size);

      // Stream the file
      const fileStream = await fs.readFile(attachment.path);
      res.send(fileStream);
    } catch (error) {
      logger.error('Attachment download error:', error);
      res.status(500).json({ error: 'Failed to download attachment' });
    }
  }
);

/**
 * DELETE /api/attachments/:id
 * Delete an attachment
 */
router.delete(
  '/:id',
  authenticateToken,
  async (req: AuthRequest, res: Response) => {
    try {
      const attachmentId = parseInt(req.params.id);

      if (isNaN(attachmentId)) {
        return res.status(400).json({ error: 'Invalid attachment ID' });
      }

      await AttachmentService.deleteAttachment(attachmentId);

      res.json({
        success: true,
        message: 'Attachment deleted',
      });
    } catch (error) {
      logger.error('Attachment deletion error:', error);
      res.status(500).json({ error: 'Failed to delete attachment' });
    }
  }
);

/**
 * GET /api/attachments/email/:emailId
 * Get all attachments for an email
 */
router.get(
  '/email/:emailId',
  authenticateToken,
  async (req: AuthRequest, res: Response) => {
    try {
      const emailId = req.params.emailId;

      const attachments = await AttachmentService.getEmailAttachments(emailId);

      res.json({
        attachments,
      });
    } catch (error) {
      logger.error('Get email attachments error:', error);
      res.status(500).json({ error: 'Failed to get attachments' });
    }
  }
);

export default router;
