import { Hono } from 'hono';
import { authMiddleware } from '../middleware/auth';

export const userRoutes = new Hono();

// Get user profile
userRoutes.get('/profile', authMiddleware, async (c) => {
  const db = c.env.DB;
  const userId = c.get('userId');

  const user = await db
    .prepare(
      `SELECT id, email, name, avatar_url as avatar, provider, 
              storage_used as storageUsed, created_at as createdAt
       FROM users 
       WHERE id = ?`
    )
    .bind(userId)
    .first();

  if (!user) {
    return c.json({ success: false, error: 'User not found' }, 404);
  }

  return c.json({ success: true, data: user });
});

// Get storage usage
userRoutes.get('/storage', authMiddleware, async (c) => {
  const db = c.env.DB;
  const userId = c.get('userId');

  const user = await db
    .prepare('SELECT storage_used as storageUsed FROM users WHERE id = ?')
    .bind(userId)
    .first<{ storageUsed: number }>();

  const maxStorage = 100 * 1024 * 1024 * 1024; // 100GB

  return c.json({
    success: true,
    data: {
      used: user?.storageUsed || 0,
      total: maxStorage,
      percentage: ((user?.storageUsed || 0) / maxStorage) * 100,
    },
  });
});
