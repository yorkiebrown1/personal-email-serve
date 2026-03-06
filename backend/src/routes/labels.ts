import express, { Response } from 'express';
import { z } from 'zod';
import { authenticateToken, AuthRequest } from '../middleware/auth';
import prisma from '../config/database';
import { logger } from '../utils/logger';

const router = express.Router();

const createLabelSchema = z.object({
  name: z.string().min(1),
  color: z.string().min(1),
  isSmart: z.boolean().optional(),
  description: z.string().optional(),
});

const updateLabelSchema = z.object({
  name: z.string().min(1).optional(),
  color: z.string().min(1).optional(),
  description: z.string().optional(),
});

/**
 * GET /api/labels
 * Return all labels for the authenticated user, ordered by name
 */
router.get('/', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId!;

    const labels = await prisma.label.findMany({
      where: { userId },
      orderBy: { name: 'asc' },
    });

    res.json(labels);
  } catch (error) {
    logger.error('Get labels error:', error);
    res.status(500).json({ error: 'Failed to get labels' });
  }
});

/**
 * POST /api/labels
 * Create a new label
 */
router.post('/', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId!;

    const parsed = createLabelSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid input', details: parsed.error.errors });
    }

    const { name, color, isSmart, description } = parsed.data;

    const label = await prisma.label.create({
      data: {
        userId,
        name,
        color,
        isSmart: isSmart ?? false,
        description,
      },
    });

    res.status(201).json(label);
  } catch (error) {
    logger.error('Create label error:', error);
    res.status(500).json({ error: 'Failed to create label' });
  }
});

/**
 * PUT /api/labels/:id
 * Update a label by ID
 */
router.put('/:id', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId!;
    const labelId = parseInt(req.params.id);

    if (isNaN(labelId)) {
      return res.status(400).json({ error: 'Invalid label ID' });
    }

    const parsed = updateLabelSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid input', details: parsed.error.errors });
    }

    const existing = await prisma.label.findFirst({
      where: { id: labelId, userId },
    });

    if (!existing) {
      return res.status(404).json({ error: 'Label not found' });
    }

    const label = await prisma.label.update({
      where: { id: labelId },
      data: parsed.data,
    });

    res.json(label);
  } catch (error) {
    logger.error('Update label error:', error);
    res.status(500).json({ error: 'Failed to update label' });
  }
});

/**
 * DELETE /api/labels/:id
 * Delete a label by ID
 */
router.delete('/:id', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId!;
    const labelId = parseInt(req.params.id);

    if (isNaN(labelId)) {
      return res.status(400).json({ error: 'Invalid label ID' });
    }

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
});

export default router;
