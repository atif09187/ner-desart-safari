import type { Request, Response } from 'express';
import { getApp } from '../server.ts';

export default async function handler(req: Request, res: Response) {
  try {
    const app = await getApp({ serverless: true });
    return app(req, res);
  } catch (err) {
    console.error('[api/index] Failed to handle request:', err instanceof Error ? err.message : 'unknown');
    if (!res.headersSent) {
      if (String(req.url || '').startsWith('/api')) {
        return res.status(500).json({ error: 'API temporarily unavailable. Please try again.' });
      }
      return res.status(500).send('Server temporarily unavailable.');
    }
  }
}
