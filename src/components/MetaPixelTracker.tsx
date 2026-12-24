import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { hasMarketingConsent, subscribeCookieConsent } from '../lib/cookie-consent';
import {
  initMetaPixel,
  installMetaContactClickListener,
  isAdminPath,
  revokeMetaPixelConsent,
  trackMetaPageView,
} from '../lib/meta-pixel';

export function useMarketingConsent(): boolean {
  const [consented, setConsented] = useState<boolean>(() => hasMarketingConsent());

  useEffect(() => {
    setConsented(hasMarketingConsent());
    return subscribeCookieConsent((state) => {
      setConsented(state?.marketing === true);
    });
  }, []);

  return consented;
}

export function MetaPixelTracker() {
  const location = useLocation();
  const routeKey = `${location.pathname}${location.search}`;
  const isAdmin = isAdminPath(location.pathname);

  // Install global delegated WhatsApp & phone click listener once
  useEffect(() => {
    return installMetaContactClickListener();
  }, []);

  // Track PageView on initial consented load and SPA route changes
  useEffect(() => {
    if (isAdmin) return;
    if (hasMarketingConsent()) {
      initMetaPixel();
      trackMetaPageView(routeKey);
    }
  }, [isAdmin, routeKey]);

  // React immediately when user grants or revokes marketing consent
  useEffect(() => {
    return subscribeCookieConsent((state) => {
      if (state?.marketing) {
        const currentPath = window.location.pathname || '/';
        if (!isAdminPath(currentPath)) {
          initMetaPixel();
          trackMetaPageView(`${currentPath}${window.location.search || ''}`);
        }
      } else {
        revokeMetaPixelConsent();
      }
    });
  }, []);

  return null;
}
