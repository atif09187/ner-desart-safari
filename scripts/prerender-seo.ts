import fs from 'node:fs';
import path from 'node:path';
import { SAFARI_PACKAGES } from '../src/config/package-data.ts';
import { injectRouteSeo } from '../src/seo/inject-route-seo.ts';
import { normalizeOrigin } from '../src/lib/site-url.ts';

const dist = path.resolve('dist');
const template = fs.readFileSync(path.join(dist, 'index.html'), 'utf8');
const siteOrigin = normalizeOrigin(process.env.SITE_URL || process.env.VITE_SITE_URL) ||
  normalizeOrigin(process.env.VERCEL_PROJECT_PRODUCTION_URL ? 'https://' + process.env.VERCEL_PROJECT_PRODUCTION_URL : '') ||
  normalizeOrigin(process.env.VERCEL_URL ? 'https://' + process.env.VERCEL_URL : '');
const routes = new Set(['/', '/packages', '/about', '/gallery', '/reviews', '/faq', '/contact', '/support',
  '/booking', '/privacy-policy', '/terms', '/cancellation-policy', '/admin', ...SAFARI_PACKAGES.map(p => p.routePath)]);
for (const route of routes) {
  if (route !== '/' && !/^\/[a-z0-9-]+$/.test(route)) continue;
  const { html } = injectRouteSeo(template, route, siteOrigin);
  const filename = route === '/' ? path.join(dist, 'index.html') : path.join(dist, route.slice(1), 'index.html');
  fs.mkdirSync(path.dirname(filename), { recursive: true });
  fs.writeFileSync(filename, html);
}
console.log(`[SEO] Prepared ${routes.size} static route HTML documents.`);
