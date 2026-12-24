import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { getRouteSeoMeta } from '../seo/route-seo';
import { getConfiguredEnvSiteUrl, resolveCanonicalOrigin } from '../seo/seo.config';
import { resolveSeoImageUrl } from '../seo/seo.utils';
import { useSiteData } from '../context/SiteDataContext';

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
  const { pathname, search } = useLocation();
  const { packages, siteSettings, seoOverrides, faqs } = useSiteData();

  useEffect(() => {
    const configuredOrigin = resolveCanonicalOrigin(
      getConfiguredEnvSiteUrl() || siteSettings.websiteUrl
    );
    const seo = getRouteSeoMeta(pathname, {
      search,
      packages,
      settings: {
        ...siteSettings,
        websiteUrl: configuredOrigin,
      },
      seoOverrides,
      faqs,
    });

    const canonicalUrl = seo.canonicalUrl;
    const ogImageUrl = resolveSeoImageUrl(seo.ogImage, configuredOrigin);

    document.title = seo.title;
    setMetaTag('name', 'description', seo.description);
    setMetaTag('name', 'robots', seo.robots);
    setMetaTag('property', 'og:type', seo.ogType);
    setMetaTag('property', 'og:site_name', siteSettings.brandName);
    setMetaTag('property', 'og:title', seo.ogTitle);
    setMetaTag('property', 'og:description', seo.ogDescription);
    setMetaTag('property', 'og:url', canonicalUrl);
    setMetaTag('property', 'og:image', ogImageUrl);
    setMetaTag('property', 'og:image:alt', seo.ogImageAlt);
    setMetaTag('name', 'twitter:card', 'summary_large_image');
    setMetaTag('name', 'twitter:title', seo.ogTitle);
    setMetaTag('name', 'twitter:description', seo.ogDescription);
    setMetaTag('name', 'twitter:url', canonicalUrl);
    setMetaTag('name', 'twitter:image', ogImageUrl);
    setMetaTag('name', 'twitter:image:alt', seo.ogImageAlt);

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
  }, [pathname, search, packages, siteSettings, seoOverrides, faqs]);

  return null;
}
