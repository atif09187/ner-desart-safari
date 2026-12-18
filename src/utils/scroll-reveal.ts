import { useEffect, RefObject } from 'react';

/**
 * Bidirectional GPU-composited 3D scroll reveal & parallax hook.
 *
 * - Reveals elements smoothly on both downward and upward scrolling.
 * - Uses two IntersectionObservers with a 64px hysteresis buffer on reset
 *   to eliminate boundary flicker while replaying animations whenever an element
 *   exits and re-enters the viewport.
 * - Stamps `data-scroll-dir="up" | "down"` while offscreen so re-entry glides
 *   naturally from the direction of travel.
 * - Honors `prefers-reduced-motion` immediately with zero delay or motion.
 */
export function useScrollReveal(
  containerRef?: RefObject<HTMLElement | null>,
  deps: unknown[] = []
) {
  useEffect(() => {
    const root: ParentNode = containerRef?.current || document;
    const targets = Array.from(root.querySelectorAll<HTMLElement>('[data-scroll-reveal]'));
    const parallaxTargets = Array.from(root.querySelectorAll<HTMLElement>('[data-parallax]'));

    const prefersReduced =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced || typeof IntersectionObserver === 'undefined') {
      targets.forEach((el) => el.classList.add('is-visible'));
      return;
    }

    const revealElement = (el: HTMLElement) => {
      const explicitDelay = el.getAttribute('data-reveal-delay');
      if (explicitDelay) {
        el.style.setProperty('--reveal-delay', `${explicitDelay}ms`);
      } else {
        el.style.removeProperty('--reveal-delay');
      }
      el.classList.add('is-visible');
    };

    const revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const el = entry.target as HTMLElement;
          if (!el.hasAttribute('data-scroll-dir')) {
            const viewH = window.innerHeight || 800;
            const enteredFromTop = entry.boundingClientRect.top < viewH * 0.25;
            el.setAttribute('data-scroll-dir', enteredFromTop ? 'up' : 'down');
          }
          revealElement(el);
        });
      },
      {
        rootMargin: '0px 0px -4% 0px',
        threshold: 0.04,
      }
    );

    const resetObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) return;
          const el = entry.target as HTMLElement;
          const exitedTop = entry.boundingClientRect.bottom < 0;
          el.setAttribute('data-scroll-dir', exitedTop ? 'up' : 'down');
          el.classList.remove('is-visible');
        });
      },
      {
        rootMargin: '64px 0px 64px 0px',
        threshold: 0,
      }
    );

    const vh = window.innerHeight || 800;
    targets.forEach((el) => {
      const rect = el.getBoundingClientRect();
      if (rect.top < vh * 0.96 && rect.bottom > 0) {
        el.setAttribute('data-scroll-dir', 'down');
        revealElement(el);
      } else if (rect.bottom <= 0) {
        el.setAttribute('data-scroll-dir', 'up');
      } else {
        el.setAttribute('data-scroll-dir', 'down');
      }
      revealObserver.observe(el);
      resetObserver.observe(el);
    });

    let rafId = 0;

    const updateParallax = () => {
      rafId = 0;
      const viewH = window.innerHeight || 800;
      for (const el of parallaxTargets) {
        const rect = el.getBoundingClientRect();
        if (rect.bottom < -120 || rect.top > viewH + 120) continue;
        const speed = Number(el.getAttribute('data-parallax')) || 14;
        const progress = (rect.top + rect.height / 2 - viewH / 2) / viewH;
        const offset = Math.max(-speed, Math.min(speed, -progress * speed));
        el.style.setProperty('--parallax-y', `${offset.toFixed(1)}px`);
      }
    };

    const onScroll = () => {
      if (parallaxTargets.length === 0 || rafId !== 0) return;
      rafId = window.requestAnimationFrame(updateParallax);
    };

    if (parallaxTargets.length > 0) {
      updateParallax();
      window.addEventListener('scroll', onScroll, { passive: true });
    }

    return () => {
      revealObserver.disconnect();
      resetObserver.disconnect();
      if (parallaxTargets.length > 0) {
        window.removeEventListener('scroll', onScroll);
      }
      if (rafId !== 0) {
        window.cancelAnimationFrame(rafId);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}
