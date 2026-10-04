import { Router } from 'express';
import Content from '../models/Content.js';
import BlogPost from '../models/BlogPost.js';
import { logger } from '../utils/logger.js';
import { cacheService } from '../utils/cache.js';
import { backupService } from '../utils/backup.js';
import { authenticateToken } from '../middleware/auth.js';
import { requireAdmin } from '../middleware/auth.js';
import { userRateLimiter } from '../utils/security.js';
import path from 'path';
import rateLimit from 'express-rate-limit';
import { createRedisRateLimitStore } from '../utils/redisRateLimitStore.js';

const router = Router();

const apiLimiter = rateLimit({
  store: createRedisRateLimitStore('rl:admin:'),
  windowMs: 15 * 60 * 1000,
  max: 100,
  message: { error: 'TOO_MANY_REQUESTS', message: 'Too many API requests from this IP, please try again after 15 minutes' },
  standardHeaders: true,
  legacyHeaders: false,
});

// ─── Content Management ────────────────────────────────────────────────────

// GET /api/admin/content/:section
router.get('/content/:section', authenticateToken, requireAdmin, userRateLimiter.middleware(), async (req: any, res: any) => {
  try {
    const { section } = req.params;
    const content = await Content.find({ section });
    res.set('Cache-Control', 'no-store, no-cache, must-revalidate, private');
    res.set('Pragma', 'no-cache');
    res.set('Expires', '0');
    res.status(200).json({ content });
  } catch (error) {
    logger.logError(error, { context: 'Get Content Section' });
    res.status(500).json({ error: 'SERVER_ERROR', message: 'Internal server error' });
  }
});

// GET /api/admin/content/:section/:key
router.get('/content/:section/:key', authenticateToken, requireAdmin, userRateLimiter.middleware(), async (req: any, res: any) => {
  try {
    const { section, key } = req.params;
    const content = await Content.findOne({ section, key });
    if (!content) return res.status(404).json({ error: 'NOT_FOUND', message: 'Content not found' });
    res.status(200).json({ content });
  } catch (error) {
    logger.logError(error, { context: 'Get Content Item' });
    res.status(500).json({ error: 'SERVER_ERROR', message: 'Internal server error' });
  }
});

// PUT /api/admin/content/:section/:key
router.put('/content/:section/:key', authenticateToken, requireAdmin, userRateLimiter.middleware(), async (req: any, res: any) => {
  try {
    const { section, key } = req.params;
    const { value, type } = req.body;
    if (value === undefined) return res.status(400).json({ error: 'VALIDATION_ERROR', message: 'Value is required' });

    const content = await Content.findOneAndUpdate(
      { section, key },
      { section, key, value, type: type || typeof value, updatedAt: new Date() },
      { upsert: true, new: true }
    );
    cacheService.delPattern(`content:${section}*`);
    res.status(200).json({ content, message: 'Content updated successfully' });
  } catch (error) {
    logger.logError(error, { context: 'Update Content' });
    res.status(500).json({ error: 'SERVER_ERROR', message: 'Internal server error' });
  }
});

// DELETE /api/admin/content/:section/:key
router.delete('/content/:section/:key', authenticateToken, requireAdmin, userRateLimiter.middleware(), async (req: any, res: any) => {
  try {
    const { section, key } = req.params;
    await Content.findOneAndDelete({ section, key });
    cacheService.delPattern(`content:${section}*`);
    res.status(200).json({ message: 'Content deleted successfully' });
  } catch (error) {
    logger.logError(error, { context: 'Delete Content' });
    res.status(500).json({ error: 'SERVER_ERROR', message: 'Internal server error' });
  }
});

// POST /api/admin/content/:section/bulk
router.post('/content/:section/bulk', authenticateToken, requireAdmin, userRateLimiter.middleware(), async (req: any, res: any) => {
  try {
    const { section } = req.params;
    const { items } = req.body;
    if (!Array.isArray(items)) return res.status(400).json({ error: 'VALIDATION_ERROR', message: 'Items must be an array' });

    const operations = items.map(item => ({
      updateOne: {
        filter: { section, key: item.key },
        update: { $set: { value: item.value, type: item.type || typeof item.value, updatedAt: new Date() } },
        upsert: true,
      },
    }));
    await Content.bulkWrite(operations);
    cacheService.delPattern(`content:${section}*`);
    res.status(200).json({ message: 'Bulk update successful' });
  } catch (error) {
    logger.logError(error, { context: 'Bulk Update Content' });
    res.status(500).json({ error: 'SERVER_ERROR', message: 'Internal server error' });
  }
});

// ─── Blog Management (Admin) ────────────────────────────────────────────────

// GET /api/admin/blog
router.get('/blog', authenticateToken, requireAdmin, userRateLimiter.middleware(), async (req: any, res: any) => {
  try {
    const { published, category, tag } = req.query;
    const filter: any = {};
    if (published !== undefined) filter.published = published === 'true';
    if (category) filter.category = category;
    if (tag) filter.tags = tag;

    const posts = await BlogPost.find(filter).sort({ createdAt: -1 });
    res.status(200).json({ posts });
  } catch (error) {
    logger.logError(error, { context: 'Get Blog Posts' });
    res.status(500).json({ error: 'SERVER_ERROR', message: 'Internal server error' });
  }
});

// GET /api/admin/blog/:id
router.get('/blog/:id', authenticateToken, requireAdmin, userRateLimiter.middleware(), async (req: any, res: any) => {
  try {
    const post = await BlogPost.findById(req.params.id);
    if (!post) return res.status(404).json({ error: 'NOT_FOUND', message: 'Blog post not found' });
    res.status(200).json({ post });
  } catch (error) {
    logger.logError(error, { context: 'Get Blog Post' });
    res.status(500).json({ error: 'SERVER_ERROR', message: 'Internal server error' });
  }
});

// POST /api/admin/blog
router.post('/blog', authenticateToken, requireAdmin, userRateLimiter.middleware(), async (req: any, res: any) => {
  try {
    const { title, slug, excerpt, content, author, authorEmail, coverImage, tags, category, published } = req.body;
    if (!title || !slug || !excerpt || !content || !author || !authorEmail || !category)
      return res.status(400).json({ error: 'VALIDATION_ERROR', message: 'Required fields missing' });

    const existingPost = await BlogPost.findOne({ slug });
    if (existingPost) return res.status(409).json({ error: 'SLUG_EXISTS', message: 'A post with this slug already exists' });

    const post = new BlogPost({ title, slug, excerpt, content, author, authorEmail, coverImage, tags: tags || [], category, published: published || false, publishedAt: published ? new Date() : undefined });
    await post.save();
    cacheService.delPattern('blog:*');
    res.status(201).json({ post, message: 'Blog post created successfully' });
  } catch (error) {
    logger.logError(error, { context: 'Create Blog Post' });
    res.status(500).json({ error: 'SERVER_ERROR', message: 'Internal server error' });
  }
});

// PUT /api/admin/blog/:id
router.put('/blog/:id', authenticateToken, requireAdmin, userRateLimiter.middleware(), async (req: any, res: any) => {
  try {
    const { title, slug, excerpt, content, author, authorEmail, coverImage, tags, category, published } = req.body;
    const post = await BlogPost.findById(req.params.id);
    if (!post) return res.status(404).json({ error: 'NOT_FOUND', message: 'Blog post not found' });

    if (slug && slug !== post.slug) {
      const existingPost = await BlogPost.findOne({ slug });
      if (existingPost) return res.status(409).json({ error: 'SLUG_EXISTS', message: 'A post with this slug already exists' });
    }

    const wasPublished = post.published;
    const isPublished = published !== undefined ? published : post.published;

    post.title = title || post.title;
    post.slug = slug || post.slug;
    post.excerpt = excerpt || post.excerpt;
    post.content = content || post.content;
    post.author = author || post.author;
    post.authorEmail = authorEmail || post.authorEmail;
    post.coverImage = coverImage !== undefined ? coverImage : post.coverImage;
    post.tags = tags !== undefined ? tags : post.tags;
    post.category = category || post.category;
    post.published = isPublished;
    if (!wasPublished && isPublished) post.publishedAt = new Date();
    post.updatedAt = new Date();

    await post.save();
    cacheService.delPattern('blog:*');
    res.status(200).json({ post, message: 'Blog post updated successfully' });
  } catch (error) {
    logger.logError(error, { context: 'Update Blog Post' });
    res.status(500).json({ error: 'SERVER_ERROR', message: 'Internal server error' });
  }
});

// DELETE /api/admin/blog/:id
router.delete('/blog/:id', authenticateToken, requireAdmin, userRateLimiter.middleware(), async (req: any, res: any) => {
  try {
    const post = await BlogPost.findByIdAndDelete(req.params.id);
    if (!post) return res.status(404).json({ error: 'NOT_FOUND', message: 'Blog post not found' });
    cacheService.delPattern('blog:*');
    res.status(200).json({ message: 'Blog post deleted successfully' });
  } catch (error) {
    logger.logError(error, { context: 'Delete Blog Post' });
    res.status(500).json({ error: 'SERVER_ERROR', message: 'Internal server error' });
  }
});

// ─── Backup Management ─────────────────────────────────────────────────────

// POST /api/admin/backup/create
router.post('/backup/create', authenticateToken, requireAdmin, apiLimiter, async (req: any, res: any) => {
  try {
    const backupPath = await backupService.createBackup();
    res.status(200).json({ message: 'Backup created successfully', file: path.basename(backupPath) });
  } catch (error) {
    logger.logError(error, { context: 'Create Backup' });
    res.status(500).json({ error: 'SERVER_ERROR', message: 'Failed to create backup' });
  }
});

// GET /api/admin/backup/list
router.get('/backup/list', authenticateToken, requireAdmin, async (req: any, res: any) => {
  try {
    const backups = backupService.listBackups();
    res.status(200).json({ backups });
  } catch (error) {
    logger.logError(error, { context: 'List Backups' });
    res.status(500).json({ error: 'SERVER_ERROR', message: 'Failed to list backups' });
  }
});

// POST /api/admin/backup/restore  (destructive: replaces current data)
router.post('/backup/restore', authenticateToken, requireAdmin, apiLimiter, async (req: any, res: any) => {
  try {
    const { backupFile, confirm } = req.body || {};
    if (typeof backupFile !== 'string' || !backupFile) {
      return res.status(400).json({ error: 'VALIDATION_ERROR', message: 'Backup file is required' });
    }
    if (confirm !== 'RESTORE') {
      return res.status(400).json({ error: 'CONFIRMATION_REQUIRED', message: 'Restore replaces existing data. Send { "confirm": "RESTORE" } to proceed.' });
    }
    // Only files that backupService itself lists are restorable (blocks path traversal).
    const backupPath = backupService.resolveBackupPath(backupFile);
    if (!backupPath) {
      return res.status(404).json({ error: 'NOT_FOUND', message: 'Backup not found' });
    }
    logger.warn('Database restore requested', { by: req.user?.id, file: backupFile });
    await backupService.restoreBackup(backupPath);
    res.status(200).json({ message: 'Backup restored successfully' });
  } catch (error) {
    logger.logError(error, { context: 'Restore Backup' });
    res.status(500).json({ error: 'SERVER_ERROR', message: 'Failed to restore backup' });
  }
});

export default router;
