import { useEffect, useLayoutEffect } from 'react';
import { useLocation, useNavigationType } from 'react-router-dom';

function getFixedHeaderOffset(): number {
  const header = document.querySelector('header');
  if (!header) return 96;
  return Math.ceil(header.getBoundingClientRect().height) + 16;
}

function forceScrollTop() {
  window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
  document.documentElement.scrollTop = 0;
  document.body.scrollTop = 0;
}

function scrollToHashElement(rawHash: string): boolean {
  const cleanId = decodeURIComponent(rawHash.replace(/^#/, ''));
  if (!cleanId) return false;
  const target = document.getElementById(cleanId);
  if (!target) return false;

  const offset = getFixedHeaderOffset();
  const top = Math.max(0, target.getBoundingClientRect().top + window.scrollY - offset);
  window.scrollTo({ top, left: 0, behavior: 'auto' });
  return true;
}

/**
 * Global route scroll manager:
 * - Disables native browser auto scroll-restoration so lazy routes never jump to stale offsets.
 * - Immediately scrolls to (0, 0) on every route transition (including Back/Forward & footer clicks).
 * - Cleanly resolves hash links (e.g., /reviews#write-review) below the fixed header after lazy mounts.
 */
export function ScrollManager() {
  const { pathname, search, hash, key, state } = useLocation();
  const navigationType = useNavigationType();

  useEffect(() => {
    if ('scrollRestoration' in window.history) {
      window.history.scrollRestoration = 'manual';
      return () => {
        window.history.scrollRestoration = 'auto';
      };
    }
    return undefined;
  }, []);

  useLayoutEffect(() => {
    const routeState = state as { preserveScroll?: boolean } | null;
    if (routeState?.preserveScroll && navigationType !== 'POP' && !hash) {
      return undefined;
    }

    if (hash) {
      if (scrollToHashElement(hash)) {
        return undefined;
      }

      // Lazy Suspense route fallback may mount the target node a few frames later
      let attempts = 0;
      let rafId = 0;
      const tryScroll = () => {
        attempts += 1;
        if (scrollToHashElement(hash) || attempts >= 24) {
          return;
        }
        rafId = window.requestAnimationFrame(tryScroll);
      };
      rafId = window.requestAnimationFrame(tryScroll);
      return () => window.cancelAnimationFrame(rafId);
    }

    forceScrollTop();

    // Re-assert (0, 0) right after React commits lazy Suspense chunks or layout paints
    let raf1 = 0;
    let raf2 = 0;
    raf1 = window.requestAnimationFrame(() => {
      if (window.scrollY > 0) forceScrollTop();
      raf2 = window.requestAnimationFrame(() => {
        if (window.scrollY > 0) forceScrollTop();
      });
    });

    return () => {
      window.cancelAnimationFrame(raf1);
      window.cancelAnimationFrame(raf2);
    };
  }, [pathname, search, hash, key, navigationType, state]);

  return null;
}
