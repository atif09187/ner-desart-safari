import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { getRouteSeoMeta } from '../seo/route-seo';
import { useSiteData } from '../context/SiteDataContext';
import { normalizeOrigin } from '../lib/site-url';

function setMetaTag(attr: 'name' | 'property', key: string, content: string) {
  let el = document.head.querySelector(`meta[${attr}="${key}"]`) as HTMLMetaElement | null;
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

export function RouteSeoUpdater() {
  const { pathname } = useLocation();
  const { packages, siteSettings, seoOverrides, faqs } = useSiteData();

  useEffect(() => {
    const seo = getRouteSeoMeta(pathname, {
      packages,
      settings: siteSettings,
      seoOverrides,
      faqs,
    });
    const siteUrl =
      normalizeOrigin(import.meta.env.VITE_SITE_URL) ||
      (typeof window !== 'undefined' && window.location?.origin
        ? window.location.origin.replace(/\/+$/, '')
        : '') ||
      (siteSettings.websiteUrl || '').replace(/\/+$/, '');
    const canonicalUrl = siteUrl ? `${siteUrl}${seo.path}` : seo.path;
    const ogImageUrl = /^https?:\/\//i.test(seo.ogImage)
      ? seo.ogImage
      : siteUrl
      ? `${siteUrl}${seo.ogImage.startsWith('/') ? seo.ogImage : `/${seo.ogImage}`}`
      : seo.ogImage;

    document.title = seo.title;
    setMetaTag('name', 'description', seo.description);
    setMetaTag('name', 'robots', seo.robots);
    setMetaTag('property', 'og:site_name', siteSettings.brandName);
    setMetaTag('property', 'og:title', seo.title);
    setMetaTag('property', 'og:description', seo.description);
    setMetaTag('property', 'og:url', canonicalUrl);
    setMetaTag('property', 'og:image', ogImageUrl);
    setMetaTag('name', 'twitter:title', seo.title);
    setMetaTag('name', 'twitter:description', seo.description);
    setMetaTag('name', 'twitter:image', ogImageUrl);

    let canonicalEl = document.head.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
    if (!canonicalEl) {
      canonicalEl = document.createElement('link');
      canonicalEl.setAttribute('rel', 'canonical');
      document.head.appendChild(canonicalEl);
    }
    canonicalEl.setAttribute('href', canonicalUrl);

    document.head
      .querySelectorAll('script[type="application/ld+json"], script[data-dynamic-seo="true"]')
      .forEach((node) => node.remove());

    seo.jsonLd.forEach((schema) => {
      const script = document.createElement('script');
      script.type = 'application/ld+json';
      script.dataset.dynamicSeo = 'true';
      script.textContent = JSON.stringify(schema);
      document.head.appendChild(script);
    });
  }, [pathname, packages, siteSettings, seoOverrides, faqs]);

  return null;
}

