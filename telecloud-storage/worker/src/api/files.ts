import { Hono } from 'hono';
import { authMiddleware } from '../middleware/auth';

export const filesRoutes = new Hono();

// List files
filesRoutes.get('/', authMiddleware, async (c) => {
  const db = c.env.DB;
  const userId = c.get('userId');
  const page = parseInt(c.req.query('page') || '1');
  const limit = parseInt(c.req.query('limit') || '20');
  const offset = (page - 1) * limit;

  const files = await db
    .prepare(
      `SELECT id, name, size, mime_type as mimeType, chunk_count as chunkCount, 
              uploaded_at as uploadedAt, last_accessed as lastAccessed
       FROM files 
       WHERE user_id = ? 
       ORDER BY uploaded_at DESC 
       LIMIT ? OFFSET ?`
    )
    .bind(userId, limit, offset)
    .all();

  const total = await db
    .prepare('SELECT COUNT(*) as count FROM files WHERE user_id = ?')
    .bind(userId)
    .first<{ count: number }>();

  return c.json({
    success: true,
    data: {
      items: files.results || [],
      total: total?.count || 0,
      page,
      limit,
    },
  });
});

// Get file details
filesRoutes.get('/:id', authMiddleware, async (c) => {
  const db = c.env.DB;
  const userId = c.get('userId');
  const fileId = c.req.param('id');

  const file = await db
    .prepare(
      `SELECT id, name, size, mime_type as mimeType, chunk_count as chunkCount, 
              uploaded_at as uploadedAt, last_accessed as lastAccessed
       FROM files 
       WHERE id = ? AND user_id = ?`
    )
    .bind(fileId, userId)
    .first();

  if (!file) {
    return c.json({ success: false, error: 'File not found' }, 404);
  }

  // Update last accessed
  await db
    .prepare(`UPDATE files SET last_accessed = datetime('now') WHERE id = ?`)
    .bind(fileId)
    .run();

  return c.json({ success: true, data: file });
});

// Delete file
filesRoutes.delete('/:id', authMiddleware, async (c) => {
  const db = c.env.DB;
  const userId = c.get('userId');
  const fileId = c.req.param('id');

  // Get file to update storage
  const file = await db
    .prepare('SELECT size FROM files WHERE id = ? AND user_id = ?')
    .bind(fileId, userId)
    .first<{ size: number }>();

  if (!file) {
    return c.json({ success: false, error: 'File not found' }, 404);
  }

  // Delete chunks from Telegram (optional - they'll be orphaned in private channel)
  // In production, you might want to clean up

  // Delete file record
  await db
    .prepare('DELETE FROM files WHERE id = ? AND user_id = ?')
    .bind(fileId, userId)
    .run();

  // Update user storage
  await db
    .prepare(
      `UPDATE users SET storage_used = storage_used - ? WHERE id = ?`
    )
    .bind(file.size, userId)
    .run();

  return c.json({ success: true });
});

// Download file (streaming)
filesRoutes.get('/:id/download', authMiddleware, async (c) => {
  const db = c.env.DB;
  const userId = c.get('userId');
  const fileId = c.req.param('id');

  const file = await db
    .prepare('SELECT * FROM files WHERE id = ? AND user_id = ?')
    .bind(fileId, userId)
    .first();

  if (!file) {
    return c.json({ success: false, error: 'File not found' }, 404);
  }

  // Get chunk file IDs
  const chunks = await db
    .prepare('SELECT telegram_file_id FROM chunks WHERE file_id = ? ORDER BY chunk_index')
    .bind(fileId)
    .all<{ telegram_file_id: string }>();

  // Stream chunks from Telegram
  // This is a simplified version - in production, you'd stream properly
  const botToken = c.env.TELEGRAM_BOT_TOKEN;
  
  for (const chunk of chunks.results || []) {
    const response = await fetch(
      `https://api.telegram.org/bot${botToken}/getFile?file_id=${chunk.telegram_file_id}`
    );
    const fileInfo = await response.json();
    
    if (fileInfo.ok) {
      const filePath = fileInfo.result.file_path;
      // Stream the actual file content
      // Note: Full implementation would merge chunks
    }
  }

  return c.json({ success: false, error: 'Download streaming not fully implemented' });
});
