import { useEffect, RefObject } from 'react';

/**
 * Lightweight IntersectionObserver hook for coordinated GPU-composited 3D scroll reveals.
 * Replays smoothly when scrolling downward after an element exits below the viewport during upward scroll.
 * Honors prefers-reduced-motion and avoids flickering or layout shifts.
 */
export function useScrollReveal(
  containerRef?: RefObject<HTMLElement | null>,
  deps: unknown[] = []
) {
  useEffect(() => {
    const root: ParentNode = containerRef?.current || document;
    const targets = Array.from(root.querySelectorAll<HTMLElement>('[data-scroll-reveal]'));
    if (targets.length === 0) return;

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
      }
      el.classList.add('is-visible');
    };

    const resetElement = (el: HTMLElement) => {
      el.classList.remove('is-visible');
    };

    const observer = new IntersectionObserver(
      (entries) => {
        const vh = window.innerHeight || 800;
        entries.forEach((entry) => {
          const el = entry.target as HTMLElement;
          if (entry.isIntersecting) {
            revealElement(el);
          } else if (entry.boundingClientRect.top >= vh * 0.94) {
            // Reset only once the element exits below the viewport (upward scroll),
            // so scrolling back down replays the entrance smoothly without threshold flicker.
            resetElement(el);
          }
        });
      },
      {
        rootMargin: '0px 0px -4% 0px',
        threshold: 0.04,
      }
    );

    const vh = window.innerHeight || 800;
    targets.forEach((el) => {
      const rect = el.getBoundingClientRect();
      if (rect.top < vh * 0.96 && rect.bottom > 0) {
        revealElement(el);
      }
      observer.observe(el);
    });

    const parallaxTargets = Array.from(root.querySelectorAll<HTMLElement>('[data-parallax]'));
    let rafId = 0;

    const updateParallax = () => {
      rafId = 0;
      const viewH = window.innerHeight || 800;
      for (const el of parallaxTargets) {
        const rect = el.getBoundingClientRect();
        if (rect.bottom < -100 || rect.top > viewH + 100) continue;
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
      observer.disconnect();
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
