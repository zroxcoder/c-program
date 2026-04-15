import { Context } from 'hono';
import { Env } from '../index';
import { verifyJWT } from '../lib/jwt';

export async function authMiddleware(
  c: Context<{ Bindings: Env }>,
  next: () => Promise<void>
) {
  const authHeader = c.req.header('Authorization');

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return c.json({ success: false, error: 'Unauthorized' }, 401);
  }

  const token = authHeader.substring(7); // Remove 'Bearer ' prefix

  try {
    const payload = await verifyJWT(c.env.JWT_SECRET, token);
    
    if (!payload.userId) {
      return c.json({ success: false, error: 'Invalid token' }, 401);
    }

    // Attach user info to context
    c.set('userId', payload.userId as string);
    c.set('userEmail', payload.email as string);

    await next();
  } catch (error) {
    return c.json({ success: false, error: 'Unauthorized' }, 401);
  }
}
