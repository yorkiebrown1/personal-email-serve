import express, { Response } from 'express';
import { authenticateToken, AuthRequest } from '../middleware/auth';
import { validate } from '../middleware/validation';
import { labelSchema } from '../utils/validation';
import prisma from '../config/database';
import { logger } from '../utils/logger';

const router = express.Router();

/**
 * GET /api/labels
 * Get all labels for the authenticated user
 */
router.get(
  '/',
  authenticateToken,
  async (req: AuthRequest, res: Response) => {
    try {
      const userId = req.userId!;

      const labels = await prisma.label.findMany({
        where: { userId },
        include: {
          _count: {
            select: { emails: true },
          },
        },
        orderBy: { name: 'asc' },
      });

      res.json({ labels });
    } catch (error) {
      logger.error('Get labels error:', error);
      res.status(500).json({ error: 'Failed to get labels' });
    }
  }
);

/**
 * GET /api/labels/:id
 * Get a specific label
 */
router.get(
  '/:id',
  authenticateToken,
  async (req: AuthRequest, res: Response) => {
    try {
      const userId = req.userId!;
      const labelId = parseInt(req.params.id);

      if (isNaN(labelId)) {
        return res.status(400).json({ error: 'Invalid label ID' });
      }

      const label = await prisma.label.findFirst({
        where: { id: labelId, userId },
        include: {
          _count: {
            select: { emails: true },
          },
        },
      });

      if (!label) {
        return res.status(404).json({ error: 'Label not found' });
      }

      res.json(label);
    } catch (error) {
      logger.error('Get label error:', error);
      res.status(500).json({ error: 'Failed to get label' });
    }
  }
);

/**
 * POST /api/labels
 * Create a new label
 */
router.post(
  '/',
  authenticateToken,
  validate(labelSchema),
  async (req: AuthRequest, res: Response) => {
    try {
      const userId = req.userId!;
      const { name, color, isSmart, description } = req.body;

      // Check if label name already exists for this user
      const existing = await prisma.label.findFirst({
        where: { userId, name },
      });

      if (existing) {
        return res.status(409).json({ error: 'Label with this name already exists' });
      }

      const label = await prisma.label.create({
        data: {
          userId,
          name,
          color,
          isSmart: isSmart || false,
          description,
        },
      });

      res.status(201).json(label);
    } catch (error) {
      logger.error('Create label error:', error);
      res.status(500).json({ error: 'Failed to create label' });
    }
  }
);

/**
 * PUT /api/labels/:id
 * Update a label
 */
router.put(
  '/:id',
  authenticateToken,
  validate(labelSchema),
  async (req: AuthRequest, res: Response) => {
    try {
      const userId = req.userId!;
      const labelId = parseInt(req.params.id);

      if (isNaN(labelId)) {
        return res.status(400).json({ error: 'Invalid label ID' });
      }

      // Verify label belongs to user
      const existing = await prisma.label.findFirst({
        where: { id: labelId, userId },
      });

      if (!existing) {
        return res.status(404).json({ error: 'Label not found' });
      }

      const { name, color, isSmart, description } = req.body;

      // Check if new name conflicts with another label
      if (name !== existing.name) {
        const nameConflict = await prisma.label.findFirst({
          where: { userId, name, id: { not: labelId } },
        });

        if (nameConflict) {
          return res.status(409).json({ error: 'Label with this name already exists' });
        }
      }

      const label = await prisma.label.update({
        where: { id: labelId },
        data: {
          name,
          color,
          isSmart: isSmart || false,
          description,
        },
      });

      res.json(label);
    } catch (error) {
      logger.error('Update label error:', error);
      res.status(500).json({ error: 'Failed to update label' });
    }
  }
);

/**
 * DELETE /api/labels/:id
 * Delete a label
 */
router.delete(
  '/:id',
  authenticateToken,
  async (req: AuthRequest, res: Response) => {
    try {
      const userId = req.userId!;
      const labelId = parseInt(req.params.id);

      if (isNaN(labelId)) {
        return res.status(400).json({ error: 'Invalid label ID' });
      }

      // Verify label belongs to user
      const existing = await prisma.label.findFirst({
        where: { id: labelId, userId },
      });

      if (!existing) {
        return res.status(404).json({ error: 'Label not found' });
      }

      await prisma.label.delete({
        where: { id: labelId },
      });

      res.json({ success: true, message: 'Label deleted' });
    } catch (error) {
      logger.error('Delete label error:', error);
      res.status(500).json({ error: 'Failed to delete label' });
    }
  }
);

export default router;
