import { Router } from 'express';
import BlogPost from '../models/BlogPost.js';
import { logger } from '../utils/logger.js';

const router = Router();

// ─── Public Blog Routes ─────────────────────────────────────────────────────

// GET /api/blog — list published posts with pagination + filtering
router.get('/', async (req: any, res: any) => {
  try {
    const { category, tag, limit = 10, page = 1 } = req.query;
    const filter: any = { published: true };
    if (category) filter.category = category;
    if (tag) filter.tags = tag;

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const [posts, total] = await Promise.all([
      BlogPost.find(filter).sort({ publishedAt: -1 }).skip(skip).limit(parseInt(limit)),
      BlogPost.countDocuments(filter),
    ]);

    res.status(200).json({ posts, total, page: parseInt(page), limit: parseInt(limit) });
  } catch (error) {
    logger.logError(error, { context: 'Get Public Blog Posts' });
    res.status(500).json({ error: 'SERVER_ERROR', message: 'Internal server error' });
  }
});

// GET /api/blog/:slug — get single published post by slug
router.get('/:slug', async (req: any, res: any) => {
  try {
    const post = await BlogPost.findOne({ slug: req.params.slug, published: true });
    if (!post) return res.status(404).json({ error: 'NOT_FOUND', message: 'Blog post not found' });
    res.status(200).json({ post });
  } catch (error) {
    logger.logError(error, { context: 'Get Public Blog Post' });
    res.status(500).json({ error: 'SERVER_ERROR', message: 'Internal server error' });
  }
});

export default router;
