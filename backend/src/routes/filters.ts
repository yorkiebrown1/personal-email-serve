import express, { Response } from 'express';
import { authenticateToken, AuthRequest } from '../middleware/auth';
import { validate } from '../middleware/validation';
import { filterSchema } from '../utils/validation';
import prisma from '../config/database';
import { logger } from '../utils/logger';

const router = express.Router();

/**
 * GET /api/filters
 * Get all filters for the authenticated user
 */
router.get(
  '/',
  authenticateToken,
  async (req: AuthRequest, res: Response) => {
    try {
      const userId = req.userId!;

      const filters = await prisma.filter.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
      });

      res.json({ filters });
    } catch (error) {
      logger.error('Get filters error:', error);
      res.status(500).json({ error: 'Failed to get filters' });
    }
  }
);

/**
 * GET /api/filters/:id
 * Get a specific filter
 */
router.get(
  '/:id',
  authenticateToken,
  async (req: AuthRequest, res: Response) => {
    try {
      const userId = req.userId!;
      const filterId = parseInt(req.params.id);

      if (isNaN(filterId)) {
        return res.status(400).json({ error: 'Invalid filter ID' });
      }

      const filter = await prisma.filter.findFirst({
        where: { id: filterId, userId },
      });

      if (!filter) {
        return res.status(404).json({ error: 'Filter not found' });
      }

      res.json(filter);
    } catch (error) {
      logger.error('Get filter error:', error);
      res.status(500).json({ error: 'Failed to get filter' });
    }
  }
);

/**
 * POST /api/filters
 * Create a new filter
 */
router.post(
  '/',
  authenticateToken,
  validate(filterSchema),
  async (req: AuthRequest, res: Response) => {
    try {
      const userId = req.userId!;
      const { name, enabled, matchAll, conditions, actions } = req.body;

      const filter = await prisma.filter.create({
        data: {
          userId,
          name,
          enabled: enabled ?? true,
          matchAll: matchAll ?? true,
          conditions,
          actions,
        },
      });

      res.status(201).json(filter);
    } catch (error) {
      logger.error('Create filter error:', error);
      res.status(500).json({ error: 'Failed to create filter' });
    }
  }
);

/**
 * PUT /api/filters/:id
 * Update a filter
 */
router.put(
  '/:id',
  authenticateToken,
  validate(filterSchema),
  async (req: AuthRequest, res: Response) => {
    try {
      const userId = req.userId!;
      const filterId = parseInt(req.params.id);

      if (isNaN(filterId)) {
        return res.status(400).json({ error: 'Invalid filter ID' });
      }

      // Verify filter belongs to user
      const existing = await prisma.filter.findFirst({
        where: { id: filterId, userId },
      });

      if (!existing) {
        return res.status(404).json({ error: 'Filter not found' });
      }

      const { name, enabled, matchAll, conditions, actions } = req.body;

      const filter = await prisma.filter.update({
        where: { id: filterId },
        data: {
          name,
          enabled: enabled ?? true,
          matchAll: matchAll ?? true,
          conditions,
          actions,
        },
      });

      res.json(filter);
    } catch (error) {
      logger.error('Update filter error:', error);
      res.status(500).json({ error: 'Failed to update filter' });
    }
  }
);

/**
 * PATCH /api/filters/:id/toggle
 * Toggle a filter's enabled state
 */
router.patch(
  '/:id/toggle',
  authenticateToken,
  async (req: AuthRequest, res: Response) => {
    try {
      const userId = req.userId!;
      const filterId = parseInt(req.params.id);

      if (isNaN(filterId)) {
        return res.status(400).json({ error: 'Invalid filter ID' });
      }

      // Verify filter belongs to user
      const existing = await prisma.filter.findFirst({
        where: { id: filterId, userId },
      });

      if (!existing) {
        return res.status(404).json({ error: 'Filter not found' });
      }

      const filter = await prisma.filter.update({
        where: { id: filterId },
        data: {
          enabled: !existing.enabled,
        },
      });

      res.json(filter);
    } catch (error) {
      logger.error('Toggle filter error:', error);
      res.status(500).json({ error: 'Failed to toggle filter' });
    }
  }
);

/**
 * DELETE /api/filters/:id
 * Delete a filter
 */
router.delete(
  '/:id',
  authenticateToken,
  async (req: AuthRequest, res: Response) => {
    try {
      const userId = req.userId!;
      const filterId = parseInt(req.params.id);

      if (isNaN(filterId)) {
        return res.status(400).json({ error: 'Invalid filter ID' });
      }

      // Verify filter belongs to user
      const existing = await prisma.filter.findFirst({
        where: { id: filterId, userId },
      });

      if (!existing) {
        return res.status(404).json({ error: 'Filter not found' });
      }

      await prisma.filter.delete({
        where: { id: filterId },
      });

      res.json({ success: true, message: 'Filter deleted' });
    } catch (error) {
      logger.error('Delete filter error:', error);
      res.status(500).json({ error: 'Failed to delete filter' });
    }
  }
);

export default router;
