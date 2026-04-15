import { Context } from 'hono';

export async function errorHandler(
  c: Context,
  next: () => Promise<void>
) {
  try {
    await next();
  } catch (error) {
    console.error('Error:', error);

    if (error instanceof Error) {
      return c.json(
        {
          success: false,
          error: error.message,
        },
        500
      );
    }

    return c.json(
      {
        success: false,
        error: 'Internal server error',
      },
      500
    );
  }
}
