import express, { type Express, type NextFunction, type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { getRouteSeoMeta, RouteSeoOptions } from './src/seo/route-seo.ts';
import { CONTACT_CONFIG } from './src/config/contact-config.ts';
import { SAFARI_PACKAGES } from './src/config/package-data.ts';
import { getRequestOrigin, isSecureRequest, resolveAbsoluteSiteUrl } from './src/lib/site-url.ts';
import { getFirebaseAdminDiagnostics } from './src/server/firebase-admin.ts';
import { initializePersistenceStore, registerOfferApiRoutes } from './src/server/offers-service.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function escapeHtmlAttr(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function injectRouteSeo(
  html: string,
  pathname: string,
  requestOrigin: string,
  options?: RouteSeoOptions
): { html: string; isNotFound: boolean } {
  const siteUrl = requestOrigin || options?.settings?.websiteUrl || CONTACT_CONFIG.websiteUrl;
  const mergedOptions: RouteSeoOptions = {
    ...options,
    settings: {
      ...options?.settings,
      websiteUrl: siteUrl,
    },
  };
  const seo = getRouteSeoMeta(pathname, mergedOptions);
  const brandName = mergedOptions.settings?.brandName || CONTACT_CONFIG.brandName;
  const canonicalUrl = resolveAbsoluteSiteUrl(seo.path, siteUrl);
  const ogImageUrl = resolveAbsoluteSiteUrl(seo.ogImage, siteUrl);
  const jsonLdScripts = seo.jsonLd
    .map(
      (schema) =>
        `<script type="application/ld+json" data-dynamic-seo="true">${JSON.stringify(schema).replace(/</g, '\\u003c')}</script>`
    )
    .join('\n    ');

  let updated = html;
  updated = updated.replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapeHtmlAttr(seo.title)}</title>`);
  updated = updated.replace(
    /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="description" content="${escapeHtmlAttr(seo.description)}" />`
  );
  updated = updated.replace(
    /<meta\s+name="robots"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="robots" content="${escapeHtmlAttr(seo.robots)}" />`
  );
  if (updated.includes('<!--SEO_CANONICAL-->')) {
    updated = updated.replace(
      '<!--SEO_CANONICAL-->',
      `<link rel="canonical" href="${escapeHtmlAttr(canonicalUrl)}" />`
    );
  } else {
    updated = updated.replace(
      /<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/i,
      `<link rel="canonical" href="${escapeHtmlAttr(canonicalUrl)}" />`
    );
  }
  updated = updated.replace(
    /<meta\s+property="og:site_name"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:site_name" content="${escapeHtmlAttr(brandName)}" />`
  );
  updated = updated.replace(
    /<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:title" content="${escapeHtmlAttr(seo.title)}" />`
  );
  updated = updated.replace(
    /<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:description" content="${escapeHtmlAttr(seo.description)}" />`
  );
  updated = updated.replace(
    /<meta\s+property="og:url"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:url" content="${escapeHtmlAttr(canonicalUrl)}" />`
  );
  updated = updated.replace(
    /<meta\s+property="og:image"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:image" content="${escapeHtmlAttr(ogImageUrl)}" />`
  );
  updated = updated.replace(
    /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="twitter:title" content="${escapeHtmlAttr(seo.title)}" />`
  );
  updated = updated.replace(
    /<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="twitter:description" content="${escapeHtmlAttr(seo.description)}" />`
  );
  updated = updated.replace(
    /<meta\s+name="twitter:image"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="twitter:image" content="${escapeHtmlAttr(ogImageUrl)}" />`
  );
  updated = updated.replace('<!--SEO_JSON_LD-->', jsonLdScripts);

  return { html: updated, isNotFound: Boolean(seo.isNotFound) };
}

function getLegacyRedirectTarget(pathname: string): string | null {
  if (pathname === '/index.html') return '/';
  if (pathname === '/2-seater-dune-buggy') return '/dune-buggy';
  if (pathname === '/private-safari' || pathname === '/pages/private-safari.html') {
    return '/packages?category=private';
  }
  if (pathname.startsWith('/pages/') && pathname.endsWith('.html')) {
    return pathname.replace(/^\/pages/, '').replace(/\.html$/, '') || '/';
  }
  return null;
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

let cachedProdIndexHtml: string | null = null;
function loadProdIndexHtml(distDir: string): string | null {
  if (cachedProdIndexHtml) return cachedProdIndexHtml;
  const indexPath = path.join(distDir, 'index.html');
  if (!fs.existsSync(indexPath)) return null;
  cachedProdIndexHtml = fs.readFileSync(indexPath, 'utf-8');
  return cachedProdIndexHtml;
}

export async function createApp(options?: { serverless?: boolean }): Promise<Express> {
  const app = express();
  const isServerless = Boolean(options?.serverless || process.env.VERCEL);
  if (!isServerless && typeof process.loadEnvFile === 'function') {
    const envPath = path.resolve(process.cwd(), '.env');
    if (fs.existsSync(envPath)) {
      try {
        process.loadEnvFile(envPath);
      } catch {
        // Ignore unreadable optional .env
      }
    }
  }
  const isProd = process.env.NODE_ENV === 'production' || isServerless;

  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    if (!isServerless) {
      res.setHeader('X-Frame-Options', 'SAMEORIGIN');
    }
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    if (isProd && isSecureRequest(req)) {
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

  await initializePersistenceStore();
  app.get('/api/health', (_req, res) => {
    const diag = getFirebaseAdminDiagnostics();
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.json({
      ok: true,
      runtime: isServerless ? 'vercel' : 'node',
      firebaseConfigured: diag.projectIdConfigured,
      firestoreServerSyncConfigured: diag.credentialsPresent && diag.lastErrorCode === null,
      firestoreReady: diag.firestoreReady,
      credentialSource: diag.credentialSource,
      databaseId: diag.databaseId,
      firestoreErrorCode: diag.firestoreReady ? null : diag.lastErrorCode,
    });
  });
  registerOfferApiRoutes(app);

  // Guarantee valid JSON 404 for unknown API endpoints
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
          `  <url><loc>${escapeHtmlAttr(resolveAbsoluteSiteUrl(entry.path, siteUrl))}</loc><priority>${entry.priority}</priority></url>`
      )
      .join('\n');

    const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urlNodes}\n</urlset>\n`;
    res.setHeader('Cache-Control', 'public, max-age=300');
    res.type('application/xml; charset=utf-8').send(xml);
  });

  if (!isProd && !isServerless) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'custom',
    });

    app.use(vite.middlewares);

    app.use('*', async (req, res, next) => {
      const url = req.originalUrl.split('?')[0];
      const redirectTarget = getLegacyRedirectTarget(url);
      if (redirectTarget) {
        return res.redirect(301, redirectTarget);
      }
      if (
        /\.(js|mjs|ts|tsx|css|svg|png|jpg|jpeg|webp|avif|woff2?|ico|xml|txt|json|map)$/i.test(
          url
        ) ||
        url.startsWith('/@') ||
        url.startsWith('/node_modules/')
      ) {
        return next();
      }
      try {
        const templatePath = path.resolve(__dirname, 'index.html');
        let template = fs.readFileSync(templatePath, 'utf-8');
        template = await vite.transformIndexHtml(url, template);
        const { html: finalHtml, isNotFound } = injectRouteSeo(template, url, getRequestOrigin(req));
        const isAdminUrl = url === '/admin' || url.startsWith('/admin/');
        if (isNotFound || isAdminUrl) {
          res.setHeader('X-Robots-Tag', 'noindex, nofollow');
        }
        res
          .status(isNotFound ? 404 : 200)
          .set({
            'Content-Type': 'text/html',
            'Cache-Control': isAdminUrl
              ? 'no-store, no-cache, must-revalidate, private'
              : 'no-cache, no-store, must-revalidate',
          })
          .end(finalHtml);
      } catch (e) {
        vite.ssrFixStacktrace(e as Error);
        next(e);
      }
    });
  } else if (!isServerless) {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(
      '/assets',
      express.static(path.join(distDir, 'assets'), {
        maxAge: '30d',
        immutable: true,
      })
    );
    app.use(
      '/src/assets',
      express.static(path.join(distDir, 'src/assets'), {
        maxAge: '7d',
      })
    );
    app.use(express.static(distDir, { index: false, maxAge: '1h' }));

    app.use('*', (req, res) => {
      const url = req.originalUrl.split('?')[0];
      const redirectTarget = getLegacyRedirectTarget(url);
      if (redirectTarget) {
        return res.redirect(301, redirectTarget);
      }
      const htmlTemplate = loadProdIndexHtml(distDir);
      if (!htmlTemplate) {
        return res.status(503).type('text/plain').send('Application build not found.');
      }
      const { html: finalHtml, isNotFound } = injectRouteSeo(htmlTemplate, url, getRequestOrigin(req));
      const isAdminUrl = url === '/admin' || url.startsWith('/admin/');
      if (isNotFound || isAdminUrl) {
        res.setHeader('X-Robots-Tag', 'noindex, nofollow');
      }
      res
        .status(isNotFound ? 404 : 200)
        .set({
          'Content-Type': 'text/html',
          'Cache-Control': isAdminUrl
            ? 'no-store, no-cache, must-revalidate, private'
            : 'no-cache, no-store, must-revalidate',
        })
        .end(finalHtml);
    });
  }

  // Final JSON error handler for any uncaught /api route error
  app.use((err: unknown, req: Request, res: Response, next: NextFunction) => {
    if (res.headersSent) {
      return next(err);
    }
    if (req.path.startsWith('/api')) {
      return res.status(500).json({ error: 'Unable to complete the request.' });
    }
    return next(err);
  });

  return app;
}

let appPromise: Promise<Express> | null = null;
export function getApp(options?: { serverless?: boolean }): Promise<Express> {
  if (!appPromise) {
    appPromise = createApp(options);
  }
  return appPromise;
}

const isDirectExecution = (() => {
  if (typeof process === 'undefined' || !process.argv?.[1]) return false;
  try {
    return path.resolve(process.argv[1]) === path.resolve(__filename);
  } catch {
    return false;
  }
})();

if (!process.env.VERCEL && isDirectExecution) {
  getApp({ serverless: false }).then((app) => {
    const port = Number(process.env.PORT) || 3000;
    app.listen(port, '0.0.0.0', () => {
      console.log(`${CONTACT_CONFIG.brandName} server listening on http://0.0.0.0:${port}`);
    });
  });
}
