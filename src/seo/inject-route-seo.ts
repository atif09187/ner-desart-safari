import { getRouteSeoMeta, type RouteSeoOptions } from './route-seo.ts';
import { CONTACT_CONFIG } from '../config/contact-config.ts';
import { resolveAbsoluteSiteUrl } from '../lib/site-url.ts';

export function escapeHtmlAttr(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export function injectRouteSeo(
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
  updated = updated.replace(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>[\s\S]*?<\/script>/gi, '');
  if (updated.includes('<!--SEO_JSON_LD-->')) updated = updated.replace('<!--SEO_JSON_LD-->', jsonLdScripts);
  else updated = updated.replace('</head>', jsonLdScripts + '</head>');
  if (!/<link\s+rel=["']canonical["']/i.test(updated)) {
    updated = updated.replace('</head>', `<link rel="canonical" href="${escapeHtmlAttr(canonicalUrl)}" /></head>`);
  }

  return { html: updated, isNotFound: Boolean(seo.isNotFound) };
}

