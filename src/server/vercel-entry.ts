import express, { type Express, type NextFunction, type Request, type Response } from 'express';
import { SAFARI_PACKAGES } from '../config/package-data';
import { getRequestOrigin, isSecureRequest } from '../lib/site-url';
import { buildRobotsTxt, buildSitemapXml } from '../seo/seo.utils';
import { probeFirebaseFirestore } from './firebase-admin';
import { registerOfferApiRoutes } from './offers-service';

function isMalformedJsonError(err: unknown): boolean {
  return (
    err instanceof SyntaxError &&
    typeof err === 'object' &&
    err !== null &&
    'status' in err &&
    (err as { status?: unknown }).status === 400 &&
    'body' in err
  );
}

async function createVercelApp(): Promise<Express> {
  const app = express();

  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    if (isSecureRequest(req)) {
      res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
    }
    next();
  });

  app.use(express.json({ limit: '1mb' }));
  app.use((err: unknown, req: Request, res: Response, next: NextFunction) => {
    if (isMalformedJsonError(err)) {
      return res.status(400).json({ error: 'Invalid JSON request payload.' });
    }
    if (req.path.startsWith('/api')) {
      return res.status(500).json({ error: 'Unable to process request.' });
    }
    next(err);
  });

  app.get('/api/health', async (_req, res) => {
    const diag = await probeFirebaseFirestore();
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store');
    res.status(diag.firestoreReady ? 200 : 503).json({
      ok: diag.firestoreReady,
      runtime: 'vercel',
      firebaseConfigured: diag.projectIdConfigured,
      firestoreServerSyncConfigured: diag.credentialsPresent && diag.firestoreReady,
      firestoreReady: diag.firestoreReady,
      credentialSource: diag.credentialSource,
      databaseId: diag.databaseId,
      firestoreErrorCode: diag.firestoreReady ? null : diag.lastErrorCode,
    });
  });
  registerOfferApiRoutes(app);

  app.all('/api/*', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  app.get('/robots.txt', (req, res) => {
    const siteUrl = getRequestOrigin(req);
    res.setHeader('Cache-Control', 'public, max-age=300');
    res.type('text/plain; charset=utf-8').send(buildRobotsTxt(siteUrl));
  });

  app.get('/sitemap.xml', (req, res) => {
    const siteUrl = getRequestOrigin(req);
    const xml = buildSitemapXml(siteUrl, SAFARI_PACKAGES);
    res.setHeader('Cache-Control', 'public, max-age=300');
    res.type('application/xml; charset=utf-8').send(xml);
  });

  app.use((err: unknown, req: Request, res: Response, next: NextFunction) => {
    if (res.headersSent) return next(err);
    const errObj = err as { name?: string; code?: string | number; message?: string } | null;
    console.error(
      JSON.stringify({
        tag: 'VercelExpressError',
        method: req.method,
        path: req.path,
        errorName: errObj?.name || typeof err,
        errorCode: errObj?.code ?? null,
        errorMessage: String(errObj?.message || err || 'unknown').slice(0, 500),
      })
    );
    if (req.path.startsWith('/api')) {
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      return res.status(500).json({
        error: 'Unable to complete the request.',
        code: 'internal_api_error',
      });
    }
    return next(err);
  });

  return app;
}

let vercelAppPromise: Promise<Express> | null = null;
function getVercelApp(): Promise<Express> {
  if (!vercelAppPromise) {
    vercelAppPromise = createVercelApp().catch((err) => {
      vercelAppPromise = null;
      throw err;
    });
  }
  return vercelAppPromise;
}

export default async function handler(req: Request, res: Response) {
  try {
    const app = await getVercelApp();
    return app(req, res);
  } catch (err) {
    const errObj = err as { name?: string; code?: string | number; message?: string } | null;
    console.error(
      JSON.stringify({
        tag: 'VercelHandlerError',
        method: req?.method || 'UNKNOWN',
        url: String(req?.url || '').slice(0, 200),
        errorName: errObj?.name || typeof err,
        errorCode: errObj?.code ?? null,
        errorMessage: String(errObj?.message || err || 'unknown').slice(0, 500),
      })
    );
    if (!res.headersSent) {
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      return res.status(503).json({
        error: 'Database or API temporarily unavailable. Please verify Firebase environment variables and try again.',
        code: 'serverless_init_failed',
      });
    }
  }
}

