import { Hono } from 'hono';
import { zValidator } from '@hono/zod-validator';
import { z } from 'zod';
import { authMiddleware } from '../middleware/auth';
import { sendFileToTelegram } from '../lib/telegram';

export const uploadRoutes = new Hono();

// Initiate upload session
uploadRoutes.post(
  '/initiate',
  authMiddleware,
  zValidator(
    'json',
    z.object({
      fileName: z.string(),
      fileSize: z.number().positive(),
      mimeType: z.string(),
    })
  ),
  async (c) => {
    const db = c.env.DB;
    const userId = c.get('userId');
    const { fileName, fileSize, mimeType } = c.req.valid('json');

    // Check storage limit (100GB per user)
    const user = await db
      .prepare('SELECT storage_used FROM users WHERE id = ?')
      .bind(userId)
      .first<{ storage_used: number }>();

    const maxStorage = 100 * 1024 * 1024 * 1024; // 100GB
    if ((user?.storage_used || 0) + fileSize > maxStorage) {
      return c.json(
        { success: false, error: 'Storage limit exceeded' },
        403
      );
    }

    // Create upload session
    const sessionId = crypto.randomUUID();
    const chunkCount = Math.ceil(fileSize / (45 * 1024 * 1024)); // 45MB chunks

    await db
      .prepare(
        `INSERT INTO upload_sessions 
         (id, user_id, file_name, file_size, mime_type, total_chunks, status, created_at)
         VALUES (?, ?, ?, ?, ?, ?, 'pending', datetime('now'))`
      )
      .bind(sessionId, userId, fileName, fileSize, mimeType, chunkCount)
      .run();

    return c.json({
      success: true,
      data: { sessionId, chunkCount, maxChunkSize: 45 * 1024 * 1024 },
    });
  }
);

// Upload chunk
uploadRoutes.post(
  '/chunk',
  authMiddleware,
  zValidator(
    'form',
    z.object({
      sessionId: z.string(),
      chunkIndex: z.string().transform(Number),
      chunk: z.instanceof(Blob),
    })
  ),
  async (c) => {
    const db = c.env.DB;
    const userId = c.get('userId');
    const { sessionId, chunkIndex, chunk } = c.req.valid('form');

    // Verify session ownership
    const session = await db
      .prepare(
        'SELECT * FROM upload_sessions WHERE id = ? AND user_id = ?'
      )
      .bind(sessionId, userId)
      .first();

    if (!session) {
      return c.json({ success: false, error: 'Session not found' }, 404);
    }

    // Send chunk to Telegram
    try {
      const telegramFileId = await sendFileToTelegram(
        c.env.TELEGRAM_BOT_TOKEN,
        c.env.TELEGRAM_CHANNEL_ID,
        chunk,
        `chunk_${sessionId}_${chunkIndex}`
      );

      // Store chunk metadata
      const chunkId = crypto.randomUUID();
      await db
        .prepare(
          `INSERT INTO chunks (id, file_id, chunk_index, telegram_file_id, size)
           VALUES (?, ?, ?, ?, ?)`
        )
        .bind(chunkId, sessionId, chunkIndex, telegramFileId, chunk.size)
        .run();

      // Update session progress
      await db
        .prepare(
          `UPDATE upload_sessions 
           SET chunks_uploaded = chunks_uploaded + 1, 
               status = 'uploading',
               updated_at = datetime('now')
           WHERE id = ?`
        )
        .bind(sessionId)
        .run();

      return c.json({
        success: true,
        data: { chunkIndex, uploaded: true },
      });
    } catch (error) {
      return c.json(
        { success: false, error: 'Failed to upload chunk to Telegram' },
        500
      );
    }
  }
);

// Complete upload
uploadRoutes.post(
  '/complete',
  authMiddleware,
  zValidator('json', z.object({ sessionId: z.string() })),
  async (c) => {
    const db = c.env.DB;
    const userId = c.get('userId');
    const { sessionId } = c.req.valid('json');

    // Get session
    const session = await db
      .prepare(
        'SELECT * FROM upload_sessions WHERE id = ? AND user_id = ?'
      )
      .bind(sessionId, userId)
      .first();

    if (!session) {
      return c.json({ success: false, error: 'Session not found' }, 404);
    }

    if (session.chunks_uploaded !== session.total_chunks) {
      return c.json(
        {
          success: false,
          error: 'Not all chunks uploaded',
          uploaded: session.chunks_uploaded,
          total: session.total_chunks,
        },
        400
      );
    }

    // Create file record
    const fileId = crypto.randomUUID();
    await db
      .prepare(
        `INSERT INTO files 
         (id, user_id, name, size, mime_type, chunk_count, uploaded_at)
         VALUES (?, ?, ?, ?, ?, ?, datetime('now'))`
      )
      .bind(
        fileId,
        userId,
        session.file_name,
        session.file_size,
        session.mime_type,
        session.total_chunks
      )
      .run();

    // Update chunks with correct file_id
    await db
      .prepare('UPDATE chunks SET file_id = ? WHERE file_id = ?')
      .bind(fileId, sessionId)
      .run();

    // Update user storage
    await db
      .prepare(
        `UPDATE users SET storage_used = storage_used + ? WHERE id = ?`
      )
      .bind(session.file_size, userId)
      .run();

    // Delete session
    await db
      .prepare('DELETE FROM upload_sessions WHERE id = ?')
      .bind(sessionId)
      .run();

    return c.json({
      success: true,
      data: { fileId, name: session.file_name, size: session.file_size },
    });
  }
);

// Cancel upload
uploadRoutes.post(
  '/cancel',
  authMiddleware,
  zValidator('json', z.object({ sessionId: z.string() })),
  async (c) => {
    const db = c.env.DB;
    const userId = c.get('userId');
    const { sessionId } = c.req.valid('json');

    // Delete session and associated chunks
    await db
      .prepare('DELETE FROM chunks WHERE file_id = ?')
      .bind(sessionId)
      .run();

    await db
      .prepare('DELETE FROM upload_sessions WHERE id = ? AND user_id = ?')
      .bind(sessionId, userId)
      .run();

    return c.json({ success: true });
  }
);
