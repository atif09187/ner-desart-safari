import fs from 'node:fs';
import path from 'node:path';
import { SAFARI_PACKAGES } from '../src/config/package-data.ts';
import { injectRouteSeo } from '../src/seo/inject-route-seo.ts';
import { getConfiguredEnvSiteUrl, resolveCanonicalOrigin } from '../src/seo/seo.config.ts';
import { buildRobotsTxt, buildSitemapXml, isPackageIndexable } from '../src/seo/seo.utils.ts';

const dist = path.resolve('dist');
const template = fs.readFileSync(path.join(dist, 'index.html'), 'utf8');
const siteOrigin = resolveCanonicalOrigin(getConfiguredEnvSiteUrl());

const indexablePackages = SAFARI_PACKAGES.filter((p) => isPackageIndexable(p));
const routes = new Set([
  '/',
  '/packages',
  '/about',
  '/gallery',
  '/reviews',
  '/faq',
  '/contact',
  '/support',
  '/booking',
  '/privacy-policy',
  '/terms',
  '/cancellation-policy',
  '/admin',
  ...indexablePackages.map((p) => p.routePath),
]);

for (const route of routes) {
  if (route !== '/' && !/^\/[a-z0-9-]+$/.test(route)) continue;
  const { html } = injectRouteSeo(template, route, siteOrigin, { packages: SAFARI_PACKAGES });
  const filename =
    route === '/' ? path.join(dist, 'index.html') : path.join(dist, route.slice(1), 'index.html');
  fs.mkdirSync(path.dirname(filename), { recursive: true });
  fs.writeFileSync(filename, html);
}

fs.writeFileSync(path.join(dist, 'sitemap.xml'), buildSitemapXml(siteOrigin, SAFARI_PACKAGES), 'utf8');
fs.writeFileSync(path.join(dist, 'robots.txt'), buildRobotsTxt(siteOrigin), 'utf8');

console.log(
  `[SEO] Prepared ${routes.size} static route HTML documents, sitemap.xml, and robots.txt for ${siteOrigin}.`
);
