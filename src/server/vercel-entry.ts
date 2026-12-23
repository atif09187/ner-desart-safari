import express, { type Express, type NextFunction, type Request, type Response } from 'express';
import { SAFARI_PACKAGES } from '../config/package-data';
import { getRequestOrigin, isSecureRequest, resolveAbsoluteSiteUrl } from '../lib/site-url';
import { probeFirebaseFirestore } from './firebase-admin';
import { registerOfferApiRoutes } from './offers-service';

function escapeXmlAttr(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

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
    const sitemapLine = siteUrl ? `\nSitemap: ${siteUrl}/sitemap.xml\n` : '\n';
    res.setHeader('Cache-Control', 'public, max-age=300');
    res
      .type('text/plain; charset=utf-8')
      .send(`User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /admin/\nDisallow: /api/admin/\n${sitemapLine}`);
  });

  app.get('/sitemap.xml', (req, res) => {
    const siteUrl = getRequestOrigin(req);
    const staticEntries = [
      { path: '/', priority: '1.0' },
      { path: '/packages', priority: '0.95' },
      ...SAFARI_PACKAGES.map((p) => ({
        path: p.routePath,
        priority: p.category === 'safari' ? '0.9' : '0.85',
      })),
      { path: '/about', priority: '0.8' },
      { path: '/gallery', priority: '0.8' },
      { path: '/reviews', priority: '0.75' },
      { path: '/faq', priority: '0.8' },
      { path: '/contact', priority: '0.8' },
      { path: '/support', priority: '0.75' },
      { path: '/booking', priority: '0.9' },
      { path: '/privacy-policy', priority: '0.4' },
      { path: '/terms', priority: '0.4' },
      { path: '/cancellation-policy', priority: '0.4' },
    ];

    const seen = new Set<string>();
    const urlNodes = staticEntries
      .filter((entry) => {
        if (seen.has(entry.path)) return false;
        seen.add(entry.path);
        return true;
      })
      .map(
        (entry) =>
          `  <url><loc>${escapeXmlAttr(resolveAbsoluteSiteUrl(entry.path, siteUrl))}</loc><priority>${entry.priority}</priority></url>`
      )
      .join('\n');

    const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urlNodes}\n</urlset>\n`;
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

