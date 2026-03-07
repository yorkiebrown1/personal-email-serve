import express, { Response } from 'express';
import { z } from 'zod';
import { authenticateToken, AuthRequest } from '../middleware/auth';
import prisma from '../config/database';
import { logger } from '../utils/logger';

const router = express.Router();

const filterConditionSchema = z.object({
  type: z.enum(['from', 'to', 'subject', 'body']),
  matchType: z.enum(['contains', 'equals', 'startsWith', 'endsWith']),
  value: z.string(),
});

const filterActionSchema = z.object({
  type: z.enum(['archive', 'delete', 'markRead', 'addLabel']),
  value: z.string().optional(),
});

const createFilterSchema = z.object({
  name: z.string().min(1),
  enabled: z.boolean().optional(),
  conditions: z.array(filterConditionSchema),
  matchAll: z.boolean().optional(),
  actions: z.array(filterActionSchema),
});

const updateFilterSchema = z.object({
  name: z.string().min(1).optional(),
  enabled: z.boolean().optional(),
  conditions: z.array(filterConditionSchema).optional(),
  matchAll: z.boolean().optional(),
  actions: z.array(filterActionSchema).optional(),
});

const toggleFilterSchema = z.object({
  enabled: z.boolean(),
});

/**
 * GET /api/filters
 * Return all filters for the authenticated user, ordered by createdAt descending
 */
router.get('/', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId!;

    const filters = await prisma.filter.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });

    res.json(filters);
  } catch (error) {
    logger.error('Get filters error:', error);
    res.status(500).json({ error: 'Failed to get filters' });
  }
});

/**
 * POST /api/filters
 * Create a new filter
 */
router.post('/', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId!;

    const parsed = createFilterSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid input', details: parsed.error.errors });
    }

    const { name, enabled, conditions, matchAll, actions } = parsed.data;

    const filter = await prisma.filter.create({
      data: {
        userId,
        name,
        enabled: enabled ?? true,
        conditions,
        matchAll: matchAll ?? true,
        actions,
      },
    });

    res.status(201).json(filter);
  } catch (error) {
    logger.error('Create filter error:', error);
    res.status(500).json({ error: 'Failed to create filter' });
  }
});

/**
 * PUT /api/filters/:id
 * Update a filter by ID
 */
router.put('/:id', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId!;
    const filterId = parseInt(req.params.id);

    if (isNaN(filterId)) {
      return res.status(400).json({ error: 'Invalid filter ID' });
    }

    const parsed = updateFilterSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid input', details: parsed.error.errors });
    }

    const existing = await prisma.filter.findFirst({
      where: { id: filterId, userId },
    });

    if (!existing) {
      return res.status(404).json({ error: 'Filter not found' });
    }

    const filter = await prisma.filter.update({
      where: { id: filterId },
      data: parsed.data,
    });

    res.json(filter);
  } catch (error) {
    logger.error('Update filter error:', error);
    res.status(500).json({ error: 'Failed to update filter' });
  }
});

/**
 * DELETE /api/filters/:id
 * Delete a filter by ID
 */
router.delete('/:id', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId!;
    const filterId = parseInt(req.params.id);

    if (isNaN(filterId)) {
      return res.status(400).json({ error: 'Invalid filter ID' });
    }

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
});

/**
 * PATCH /api/filters/:id/toggle
 * Toggle filter enabled/disabled
 */
router.patch('/:id/toggle', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId!;
    const filterId = parseInt(req.params.id);

    if (isNaN(filterId)) {
      return res.status(400).json({ error: 'Invalid filter ID' });
    }

    const parsed = toggleFilterSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid input', details: parsed.error.errors });
    }

    const existing = await prisma.filter.findFirst({
      where: { id: filterId, userId },
    });

    if (!existing) {
      return res.status(404).json({ error: 'Filter not found' });
    }

    const filter = await prisma.filter.update({
      where: { id: filterId },
      data: { enabled: parsed.data.enabled },
    });

    res.json(filter);
  } catch (error) {
    logger.error('Toggle filter error:', error);
    res.status(500).json({ error: 'Failed to toggle filter' });
  }
});

export default router;
