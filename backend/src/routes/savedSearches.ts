import express, { Response } from 'express';
import { z } from 'zod';
import { Prisma } from '@prisma/client';
import { authenticateToken, AuthRequest } from '../middleware/auth';
import prisma from '../config/database';
import { logger } from '../utils/logger';

const router = express.Router();

const createSavedSearchSchema = z.object({
  name: z.string().min(1).max(100),
  query: z.string().optional(),
  filters: z.record(z.unknown()),
});

/**
 * GET /api/saved-searches
 * List all saved searches for the authenticated user.
 */
router.get('/', authenticateToken, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.userId!;

    const searches = await prisma.savedSearch.findMany({
      where: { userId },
      orderBy: { lastUsed: 'desc' },
    });

    res.json(searches);
  } catch (error) {
    logger.error('Get saved searches error:', error);
    res.status(500).json({ error: 'Failed to get saved searches' });
  }
});

/**
 * POST /api/saved-searches
 * Create a new saved search.
 */
router.post('/', authenticateToken, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.userId!;

    const parsed = createSavedSearchSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid input', details: parsed.error.errors });
      return;
    }

    const { name, query, filters } = parsed.data;

    const search = await prisma.savedSearch.create({
      data: {
        userId,
        name,
        query,
        filters: filters as Prisma.InputJsonValue,
      },
    });

    res.status(201).json(search);
  } catch (error) {
    logger.error('Create saved search error:', error);
    res.status(500).json({ error: 'Failed to create saved search' });
  }
});

/**
 * DELETE /api/saved-searches/:id
 * Delete a saved search.
 */
router.delete(
  '/:id',
  authenticateToken,
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const userId = req.userId!;
      const { id } = req.params;

      const search = await prisma.savedSearch.findFirst({
        where: { id, userId },
      });

      if (!search) {
        res.status(404).json({ error: 'Saved search not found' });
        return;
      }

      await prisma.savedSearch.delete({ where: { id } });

      res.json({ deleted: true });
    } catch (error) {
      logger.error('Delete saved search error:', error);
      res.status(500).json({ error: 'Failed to delete saved search' });
    }
  }
);

export default router;
