import { getRouteSeoMeta, type RouteSeoOptions } from './route-seo.ts';
import { CONTACT_CONFIG } from '../config/contact-config.ts';
import { resolveCanonicalOrigin } from './seo.config.ts';
import { resolveSeoImageUrl } from './seo.utils.ts';

export function escapeHtmlAttr(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function upsertMetaTag(
  html: string,
  attr: 'name' | 'property',
  key: string,
  content: string
): string {
  const escaped = escapeHtmlAttr(content);
  const re = new RegExp(`<meta\\s+${attr}="${key}"\\s+content="[^"]*"\\s*\\/?>`, 'i');
  const tag = `<meta ${attr}="${key}" content="${escaped}" />`;
  if (re.test(html)) {
    return html.replace(re, tag);
  }
  return html.replace('</head>', `    ${tag}\n  </head>`);
}

export function injectRouteSeo(
  html: string,
  pathname: string,
  requestOrigin: string,
  options?: RouteSeoOptions
): { html: string; isNotFound: boolean } {
  const siteUrl = resolveCanonicalOrigin(requestOrigin || options?.settings?.websiteUrl);
  const mergedOptions: RouteSeoOptions = {
    ...options,
    settings: {
      ...options?.settings,
      websiteUrl: siteUrl,
    },
  };
  const seo = getRouteSeoMeta(pathname, mergedOptions);
  const brandName = mergedOptions.settings?.brandName || CONTACT_CONFIG.brandName;
  const canonicalUrl = seo.canonicalUrl;
  const ogImageUrl = resolveSeoImageUrl(seo.ogImage, siteUrl);
  const jsonLdScripts = seo.jsonLd
    .map(
      (schema) =>
        `<script type="application/ld+json" data-dynamic-seo="true">${JSON.stringify(schema).replace(/</g, '\\u003c')}</script>`
    )
    .join('\n    ');

  let updated = html;
  updated = updated.replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapeHtmlAttr(seo.title)}</title>`);
  updated = upsertMetaTag(updated, 'name', 'description', seo.description);
  updated = upsertMetaTag(updated, 'name', 'robots', seo.robots);

  if (updated.includes('<!--SEO_CANONICAL-->')) {
    updated = updated.replace(
      '<!--SEO_CANONICAL-->',
      `<link rel="canonical" href="${escapeHtmlAttr(canonicalUrl)}" />`
    );
  } else if (/<link\s+rel=["']canonical["'][^>]*>/i.test(updated)) {
    updated = updated.replace(
      /<link\s+rel=["']canonical["'][^>]*>/i,
      `<link rel="canonical" href="${escapeHtmlAttr(canonicalUrl)}" />`
    );
  } else {
    updated = updated.replace(
      '</head>',
      `    <link rel="canonical" href="${escapeHtmlAttr(canonicalUrl)}" />\n  </head>`
    );
  }

  updated = upsertMetaTag(updated, 'property', 'og:type', seo.ogType);
  updated = upsertMetaTag(updated, 'property', 'og:site_name', brandName);
  updated = upsertMetaTag(updated, 'property', 'og:title', seo.ogTitle);
  updated = upsertMetaTag(updated, 'property', 'og:description', seo.ogDescription);
  updated = upsertMetaTag(updated, 'property', 'og:url', canonicalUrl);
  updated = upsertMetaTag(updated, 'property', 'og:image', ogImageUrl);
  updated = upsertMetaTag(updated, 'property', 'og:image:alt', seo.ogImageAlt);

  updated = upsertMetaTag(updated, 'name', 'twitter:card', 'summary_large_image');
  updated = upsertMetaTag(updated, 'name', 'twitter:title', seo.ogTitle);
  updated = upsertMetaTag(updated, 'name', 'twitter:description', seo.ogDescription);
  updated = upsertMetaTag(updated, 'name', 'twitter:url', canonicalUrl);
  updated = upsertMetaTag(updated, 'name', 'twitter:image', ogImageUrl);
  updated = upsertMetaTag(updated, 'name', 'twitter:image:alt', seo.ogImageAlt);

  updated = updated.replace(
    /<script\b[^>]*type=["']application\/ld\+json["'][^>]*>[\s\S]*?<\/script>/gi,
    ''
  );
  if (updated.includes('<!--SEO_JSON_LD-->')) {
    updated = updated.replace('<!--SEO_JSON_LD-->', jsonLdScripts);
  } else {
    updated = updated.replace('</head>', `    ${jsonLdScripts}\n  </head>`);
  }

  return { html: updated, isNotFound: Boolean(seo.isNotFound) };
}
