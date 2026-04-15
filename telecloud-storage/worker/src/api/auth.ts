import { Hono } from 'hono';
import { zValidator } from '@hono/zod-validator';
import { z } from 'zod';
import bcrypt from 'bcryptjs';
import { signJWT, verifyJWT } from '../lib/jwt';
import { authMiddleware } from '../middleware/auth';

export const authRoutes = new Hono();

// Login schema
const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});

// Register schema
const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  name: z.string().min(1),
});

// Login endpoint
authRoutes.post('/login', zValidator('json', loginSchema), async (c) => {
  const { email, password } = c.req.valid('json');
  const db = c.env.DB;

  // Find user
  const user = await db
    .prepare('SELECT * FROM users WHERE email = ?')
    .bind(email)
    .first();

  if (!user) {
    return c.json({ success: false, error: 'Invalid credentials' }, 401);
  }

  // Verify password
  const valid = await bcrypt.compare(password, user.password_hash);
  if (!valid) {
    return c.json({ success: false, error: 'Invalid credentials' }, 401);
  }

  // Generate tokens
  const accessToken = await signJWT(c.env.JWT_SECRET, {
    userId: user.id,
    email: user.email,
  });
  const refreshToken = await signJWT(c.env.JWT_SECRET, {
    userId: user.id,
    type: 'refresh',
  });

  return c.json({
    success: true,
    data: {
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        provider: user.provider,
        storageUsed: user.storage_used || 0,
      },
      accessToken,
      refreshToken,
      expiresIn: 3600,
    },
  });
});

// Register endpoint
authRoutes.post('/register', zValidator('json', registerSchema), async (c) => {
  const { email, password, name } = c.req.valid('json');
  const db = c.env.DB;

  // Check if user exists
  const existing = await db
    .prepare('SELECT id FROM users WHERE email = ?')
    .bind(email)
    .first();

  if (existing) {
    return c.json({ success: false, error: 'Email already registered' }, 409);
  }

  // Hash password
  const passwordHash = await bcrypt.hash(password, 10);

  // Create user
  const userId = crypto.randomUUID();
  await db
    .prepare(
      `INSERT INTO users (id, email, password_hash, name, provider, created_at)
       VALUES (?, ?, ?, ?, 'email', datetime('now'))`
    )
    .bind(userId, email, passwordHash, name)
    .run();

  // Generate tokens
  const accessToken = await signJWT(c.env.JWT_SECRET, {
    userId,
    email,
  });
  const refreshToken = await signJWT(c.env.JWT_SECRET, {
    userId,
    type: 'refresh',
  });

  return c.json({
    success: true,
    data: {
      user: { id: userId, email, name, provider: 'email', storageUsed: 0 },
      accessToken,
      refreshToken,
      expiresIn: 3600,
    },
  });
});

// Refresh token endpoint
authRoutes.post('/refresh', async (c) => {
  const body = await c.req.json();
  const { refreshToken } = body;

  if (!refreshToken) {
    return c.json({ success: false, error: 'Refresh token required' }, 400);
  }

  try {
    const payload = await verifyJWT(c.env.JWT_SECRET, refreshToken);
    
    if (payload.type !== 'refresh') {
      return c.json({ success: false, error: 'Invalid token type' }, 401);
    }

    // Generate new access token
    const accessToken = await signJWT(c.env.JWT_SECRET, {
      userId: payload.userId,
      email: payload.email,
    });

    return c.json({
      success: true,
      data: { accessToken, refreshToken, expiresIn: 3600 },
    });
  } catch {
    return c.json({ success: false, error: 'Invalid refresh token' }, 401);
  }
});

// Logout endpoint
authRoutes.post('/logout', authMiddleware, async (c) => {
  // In production, you might want to blacklist the token
  return c.json({ success: true });
});

// Google OAuth endpoint
authRoutes.post('/google', async (c) => {
  // Implement Google OAuth verification here
  // This is a simplified version
  const body = await c.req.json();
  const { token } = body;

  if (!token) {
    return c.json({ success: false, error: 'Google token required' }, 400);
  }

  // TODO: Verify Google token and get user info
  // For now, return placeholder
  return c.json({
    success: false,
    error: 'Google OAuth not fully implemented yet',
  });
});
