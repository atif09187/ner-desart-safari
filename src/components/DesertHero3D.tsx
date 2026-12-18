import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Compass, ChevronDown } from 'lucide-react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { HERO_MEDIA } from '../config/image-config';
import { useLanguage } from '../context/LanguageContext';
import { useSiteData } from '../context/SiteDataContext';
import { OptimizedImage } from './OptimizedImage';

gsap.registerPlugin(ScrollTrigger);

export function DesertHero3D() {
  const { t } = useLanguage();
  const { siteSettings } = useSiteData();
  const heroRootRef = useRef<HTMLElement>(null);
  const bgParallaxRef = useRef<HTMLDivElement>(null);
  const hazeParallaxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const ctx = gsap.context(() => {
      if (!prefersReduced) {
        // Keep opacity at 1 for instant first-paint LCP without blank flash; subtle vertical entrance only
        gsap.fromTo(
          '.hero-reveal',
          { y: 12 },
          {
            y: 0,
            duration: 0.55,
            stagger: 0.06,
            ease: 'power3.out',
            clearProps: 'transform',
          }
        );

        if (bgParallaxRef.current && heroRootRef.current) {
          gsap.to(bgParallaxRef.current, {
            yPercent: 10,
            ease: 'none',
            scrollTrigger: {
              trigger: heroRootRef.current,
              start: 'top top',
              end: 'bottom top',
              scrub: true,
            },
          });
        }

        if (hazeParallaxRef.current && heroRootRef.current) {
          gsap.to(hazeParallaxRef.current, {
            yPercent: 18,
            ease: 'none',
            scrollTrigger: {
              trigger: heroRootRef.current,
              start: 'top top',
              end: 'bottom top',
              scrub: true,
            },
          });
        }
      }
    }, heroRootRef);

    return () => {
      ctx.revert();
    };
  }, []);

  const heroEyebrow = siteSettings.heroEyebrow || t.hero.eyebrow;
  const heroLine1 = siteSettings.heroHeadlineLine1 || t.hero.headlineLine1;
  const heroLine2 = siteSettings.heroHeadlineLine2 || t.hero.headlineLine2;
  const heroSupporting = siteSettings.heroSupporting || t.hero.supporting;

  return (
    <section
      ref={heroRootRef}
      aria-label={t.hero.eyebrow}
      className="relative min-h-[90vh] lg:min-h-[94vh] w-full overflow-hidden bg-[#141210] text-white flex flex-col justify-end"
    >
      {/* Hero Background Image with subtle scroll parallax */}
      <div
        ref={bgParallaxRef}
        className="pointer-events-none absolute -top-6 inset-x-0 -bottom-12 will-change-transform"
      >
        <OptimizedImage
          src={HERO_MEDIA.poster}
          alt={HERO_MEDIA.alt}
          fetchPriority="high"
          decoding="async"
          className="h-full w-full object-cover object-center"
        />
      </div>

      {/* Subtle golden horizon dune parallax glow */}
      <div
        ref={hazeParallaxRef}
        aria-hidden="true"
        className="pointer-events-none absolute -top-8 inset-x-0 h-[72%] bg-[radial-gradient(ellipse_at_72%_32%,rgba(228,179,108,0.22),transparent_62%)] will-change-transform"
      />

      {/* Measured contrast scrim so editorial typography maintains >= 4.5:1 contrast over sunlit dunes */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-r rtl:bg-gradient-to-l from-[#141210]/85 via-[#141210]/45 to-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#141210]/90 via-[#141210]/20 to-[#141210]/45"
      />

      {/* Semantic DOM Hero Content Overlay */}
      <div className="relative z-10 mx-auto w-full max-w-[1320px] px-5 sm:px-8 lg:px-12 pb-14 pt-32 md:pb-20">
        <div className="max-w-xl">
          <p className="hero-reveal mb-3.5 inline-flex items-center gap-2 text-[11px] font-semibold tracking-[0.22em] uppercase text-[#E4B36C]">
            <Compass className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{heroEyebrow}</span>
          </p>

          <h1 className="hero-reveal hero-display-depth font-display text-[clamp(1.75rem,3.3vw,2.75rem)] font-semibold leading-[1.1] tracking-tight text-white [text-wrap:balance]">
            {heroLine1}
            <br />
            <span className="text-[#F1C98D]">{heroLine2}</span>
          </h1>

          <p className="hero-reveal mt-4 max-w-lg text-[14.5px] sm:text-base leading-relaxed text-[#E7DED2]">
            {heroSupporting}
          </p>

          <div className="hero-reveal mt-7 flex flex-wrap items-center gap-3.5">
            <Link
              to="/packages"
              className="btn-tactile inline-flex items-center gap-2.5 rounded-lg bg-[#B8531E] px-6 py-3.5 text-sm font-semibold text-white transition-all duration-200 hover:bg-[#943F13] whitespace-nowrap shrink-0"
            >
              <span>{t.hero.primaryCta}</span>
              <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
            </Link>

            <Link
              to="/booking"
              className="btn-tactile inline-flex items-center gap-2 rounded-lg border border-white/30 bg-[#141210]/65 px-6 py-3.5 text-sm font-semibold text-white transition-all duration-200 hover:bg-white/15 whitespace-nowrap shrink-0"
            >
              <span>{t.hero.secondaryCta}</span>
            </Link>
          </div>
        </div>

        {/* Bottom Scroll Indicator */}
        <div className="mt-10 flex items-center justify-end border-t border-white/15 pt-5">
          <a
            href="#quick-search"
            onClick={(e) => {
              const target = document.getElementById('quick-search');
              if (!target) return;
              e.preventDefault();
              const headerOffset =
                Math.ceil(document.querySelector('header')?.getBoundingClientRect().height || 72) + 8;
              const top = Math.max(0, target.getBoundingClientRect().top + window.scrollY - headerOffset);
              const reduced =
                typeof window.matchMedia === 'function' &&
                window.matchMedia('(prefers-reduced-motion: reduce)').matches;
              window.scrollTo({ top, left: 0, behavior: reduced ? 'auto' : 'smooth' });
            }}
            className="inline-flex items-center gap-2 text-xs font-medium tracking-wider uppercase text-[#E7DED2] hover:text-white transition-colors"
          >
            <span>{t.hero.scrollPrompt}</span>
            <ChevronDown className="h-4 w-4 float-gentle" aria-hidden="true" />
          </a>
        </div>
      </div>
    </section>
  );
}
