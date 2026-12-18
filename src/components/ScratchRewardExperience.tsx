import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Check,
  Clock,
  Copy,
  Gift,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useSiteData } from '../context/SiteDataContext';
import {
  isScratchAutoPopupDismissed,
  markScratchAutoPopupDismissed,
} from '../lib/visitor-session';
import {
  playRewardChime,
  playScratchSound,
  playSoftClick,
  unlockAudioContext,
} from '../utils/sound-effects';
import { getInteractiveTiltHandlers } from '../utils/tilt3d';

function formatCountdownMs(ms: number): string {
  const safe = Math.max(0, Math.floor(ms / 1000));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReduced(mq.matches);
    const listener = (e: MediaQueryListEvent) => setReduced(e.matches);
    mq.addEventListener?.('change', listener);
    return () => mq.removeEventListener?.('change', listener);
  }, []);
  return reduced;
}

function GoldenParticleBurst({ active, reduced }: { active: boolean; reduced: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!active || reduced) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;
    const palette = ['#FFF2BD', '#E8BD62', '#C68B3C', '#B8531E', '#FFFFFF'];

    const particles = Array.from({ length: 42 }, () => {
      const angle = Math.random() * Math.PI * 2;
      const speed = 2.4 + Math.random() * 5.2;
      return {
        x: width / 2,
        y: height * 0.42,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 2.3,
        size: 3 + Math.random() * 4.5,
        rot: Math.random() * Math.PI,
        vRot: (Math.random() - 0.5) * 0.25,
        color: palette[Math.floor(Math.random() * palette.length)],
        alpha: 1,
      };
    });

    let rafId = 0;
    const start = performance.now();
    const duration = 1350;

    const tick = (now: number) => {
      const elapsed = now - start;
      ctx.clearRect(0, 0, width, height);
      if (elapsed >= duration) return;

      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.14;
        p.vx *= 0.985;
        p.rot += p.vRot;
        p.alpha = Math.max(0, 1 - elapsed / duration);

        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.65);
        ctx.restore();
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [active, reduced]);

  if (!active || reduced) return null;

  return (
    <canvas
      ref={canvasRef}
      width={440}
      height={340}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-20 h-full w-full"
    />
  );
}

const SCRATCH_AUTO_REVEAL_THRESHOLD = 0.2; // 20%

export function ScratchRewardExperience() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const reducedMotion = usePrefersReducedMotion();
  const cardTiltHandlers = useMemo(() => getInteractiveTiltHandlers(5), []);

  const {
    scratchSettings,
    scratchClaim,
    scratchCanScratch,
    scratchModalOpen,
    openScratchModal,
    closeScratchModal,
    revealScratchReward,
    soundMuted,
    effectiveSoundEnabled,
    toggleSoundMuted,
  } = useSiteData();

  const isAdminRoute = pathname.startsWith('/admin');
  const isBookingRoute = pathname.startsWith('/booking');

  const [nowMs, setNowMs] = useState(() => Date.now());
  const [revealedInView, setRevealedInView] = useState(false);
  const [flipped3D, setFlipped3D] = useState(false);
  const [burstActive, setBurstActive] = useState(false);
  const [scratchProgress, setScratchProgress] = useState(0);
  const [scratchError, setScratchError] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);
  const [revealingPromiseActive, setRevealingPromiseActive] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const isDrawingRef = useRef(false);
  const lastPointRef = useRef<{ x: number; y: number } | null>(null);
  const revealRequestedRef = useRef(false);
  const autoOpenedRef = useRef(false);

  // Sync reveal view with persisted active claim when modal opens
  useEffect(() => {
    if (
      scratchClaim &&
      scratchClaim.status === 'active' &&
      Date.parse(scratchClaim.expiresAt) > Date.now()
    ) {
      setRevealedInView(true);
      setFlipped3D(true);
    } else if (!scratchClaim) {
      setRevealedInView(false);
      setFlipped3D(false);
      setScratchProgress(0);
      revealRequestedRef.current = false;
    }
  }, [scratchClaim]);

  // 1s live countdown ticker while active claim exists
  useEffect(() => {
    if (!scratchClaim) return;
    setNowMs(Date.now());
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [scratchClaim]);

  const remainingMs = useMemo(() => {
    if (!scratchClaim) return 0;
    return Math.max(0, Date.parse(scratchClaim.expiresAt) - nowMs);
  }, [scratchClaim, nowMs]);

  const countdownLabel = useMemo(() => formatCountdownMs(remainingMs), [remainingMs]);
  const isClaimExpired = Boolean(scratchClaim && remainingMs <= 0);

  // Auto-open Scratch & Win modal cleanly on storefront homepage
  useEffect(() => {
    if (autoOpenedRef.current) return;
    if (isAdminRoute || isBookingRoute) return;
    if (pathname !== '/') return;
    if (!scratchSettings.isEnabled || !scratchCanScratch || scratchClaim) return;
    if (isScratchAutoPopupDismissed()) return;

    const delayMs = Math.max(800, (scratchSettings.popupDelaySeconds ?? 3) * 1000);
    const timer = window.setTimeout(() => {
      autoOpenedRef.current = true;
      openScratchModal();
    }, delayMs);

    return () => window.clearTimeout(timer);
  }, [
    isAdminRoute,
    isBookingRoute,
    openScratchModal,
    pathname,
    scratchCanScratch,
    scratchClaim,
    scratchSettings.isEnabled,
    scratchSettings.popupDelaySeconds,
  ]);

  // Paint brushed metallic 24K gold foil texture onto HTML5 canvas
  const paintFoilCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    ctx.globalCompositeOperation = 'source-over';
    ctx.clearRect(0, 0, w, h);

    // Rich 24K brushed metallic gold base gradient
    const baseGrad = ctx.createLinearGradient(0, 0, w, h);
    baseGrad.addColorStop(0, '#B87A14');
    baseGrad.addColorStop(0.22, '#F7DD8A');
    baseGrad.addColorStop(0.45, '#CF9122');
    baseGrad.addColorStop(0.68, '#FFF0B3');
    baseGrad.addColorStop(0.88, '#C8891E');
    baseGrad.addColorStop(1, '#8D580A');
    ctx.fillStyle = baseGrad;
    ctx.fillRect(0, 0, w, h);

    // Brushed metallic hairline grain
    ctx.strokeStyle = 'rgba(255, 249, 224, 0.16)';
    ctx.lineWidth = 0.8;
    for (let y = 0; y < h; y += 3) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y + (y % 2 === 0 ? 1 : -1));
      ctx.stroke();
    }

    // Specular metallic highlight band
    const sheen = ctx.createLinearGradient(w * 0.18, 0, w * 0.72, h);
    sheen.addColorStop(0, 'rgba(255, 255, 255, 0)');
    sheen.addColorStop(0.46, 'rgba(255, 252, 232, 0.36)');
    sheen.addColorStop(0.54, 'rgba(255, 255, 255, 0.5)');
    sheen.addColorStop(0.62, 'rgba(255, 252, 232, 0.22)');
    sheen.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = sheen;
    ctx.fillRect(0, 0, w, h);

    // Fine security guilloche lattice
    ctx.strokeStyle = 'rgba(110, 68, 8, 0.16)';
    ctx.lineWidth = 0.9;
    for (let x = -h; x < w + h; x += 18) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + h, h);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(x, h);
      ctx.lineTo(x + h, 0);
      ctx.stroke();
    }

    // Double embossed luxury border
    ctx.strokeStyle = 'rgba(78, 46, 4, 0.45)';
    ctx.lineWidth = 2;
    ctx.strokeRect(10, 10, w - 20, h - 20);
    ctx.strokeStyle = 'rgba(255, 251, 228, 0.65)';
    ctx.lineWidth = 1;
    ctx.strokeRect(15, 15, w - 30, h - 30);

    // Embossed typography (subtle light highlight shadow + deep bronze ink)
    ctx.textAlign = 'center';

    ctx.fillStyle = 'rgba(255, 248, 214, 0.65)';
    ctx.font = '700 11px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('24K GOLDEN SAFARI TICKET', w / 2 + 0.6, h / 2 - 19);
    ctx.fillStyle = '#2B1B04';
    ctx.fillText('24K GOLDEN SAFARI TICKET', w / 2, h / 2 - 20);

    ctx.fillStyle = 'rgba(255, 248, 214, 0.72)';
    ctx.font = '800 17px "Sora", "Plus Jakarta Sans", sans-serif';
    ctx.fillText('SCRATCH TO REVEAL', w / 2 + 0.8, h / 2 + 7);
    ctx.fillStyle = '#1E1303';
    ctx.fillText('SCRATCH TO REVEAL', w / 2, h / 2 + 6);

    ctx.font = '600 11px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = 'rgba(43, 27, 4, 0.84)';
    ctx.fillText('Single-Guest Instant AED Saving', w / 2, h / 2 + 27);
  }, []);

  useEffect(() => {
    if (scratchModalOpen && !revealedInView) {
      const raf = requestAnimationFrame(paintFoilCanvas);
      return () => cancelAnimationFrame(raf);
    }
  }, [paintFoilCanvas, revealedInView, scratchModalOpen]);

  const triggerServerReveal = useCallback(async () => {
    if (revealRequestedRef.current) return null;
    revealRequestedRef.current = true;
    setRevealingPromiseActive(true);
    setScratchError(null);
    try {
      const claim = await revealScratchReward();
      return claim;
    } catch (err) {
      setScratchError((err as Error).message);
      revealRequestedRef.current = false;
      return null;
    } finally {
      setRevealingPromiseActive(false);
    }
  }, [revealScratchReward]);

  const completeScratchTransition = useCallback(() => {
    setRevealedInView(true);
    setBurstActive(true);
    playRewardChime(effectiveSoundEnabled);
    window.setTimeout(() => setFlipped3D(true), reducedMotion ? 0 : 40);
    window.setTimeout(() => setBurstActive(false), 1450);
  }, [effectiveSoundEnabled, reducedMotion]);

  const calculateScratchedRatio = useCallback((): number => {
    const canvas = canvasRef.current;
    if (!canvas) return 0;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return 0;
    try {
      const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
      let cleared = 0;
      const step = 16;
      const totalSampled = Math.floor(data.length / step);
      for (let i = 3; i < data.length; i += step) {
        if (data[i] < 128) cleared += 1;
      }
      return totalSampled > 0 ? cleared / totalSampled : 0;
    } catch {
      return 0;
    }
  }, []);

  const scratchAtClientPoint = useCallback(
    (clientX: number, clientY: number) => {
      const canvas = canvasRef.current;
      if (!canvas || revealedInView) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const rect = canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      const x = ((clientX - rect.left) / rect.width) * canvas.width;
      const y = ((clientY - rect.top) / rect.height) * canvas.height;

      ctx.globalCompositeOperation = 'destination-out';
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.lineWidth = 56;

      const prev = lastPointRef.current;
      ctx.beginPath();
      if (prev) {
        ctx.moveTo(prev.x, prev.y);
        ctx.lineTo(x, y);
        ctx.stroke();
        const dist = Math.hypot(x - prev.x, y - prev.y);
        if (dist > 12) {
          const steps = Math.min(10, Math.ceil(dist / 8));
          for (let i = 1; i < steps; i += 1) {
            const ix = prev.x + ((x - prev.x) * i) / steps;
            const iy = prev.y + ((y - prev.y) * i) / steps;
            ctx.beginPath();
            ctx.arc(ix, iy, 28, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      } else {
        ctx.arc(x, y, 28, 0, Math.PI * 2);
        ctx.fill();
      }
      lastPointRef.current = { x, y };

      playScratchSound(effectiveSoundEnabled);

      const ratio = calculateScratchedRatio();
      const pct = Math.min(100, Math.round((ratio / SCRATCH_AUTO_REVEAL_THRESHOLD) * 100));
      setScratchProgress(pct);

      if (ratio >= SCRATCH_AUTO_REVEAL_THRESHOLD && !revealingPromiseActive) {
        isDrawingRef.current = false;
        lastPointRef.current = null;
        if (scratchClaim) {
          completeScratchTransition();
        } else {
          void triggerServerReveal().then((claim) => {
            if (claim) completeScratchTransition();
          });
        }
      }
    },
    [
      calculateScratchedRatio,
      completeScratchTransition,
      effectiveSoundEnabled,
      revealedInView,
      revealingPromiseActive,
      scratchClaim,
      triggerServerReveal,
    ]
  );

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (revealedInView) return;
    unlockAudioContext();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    isDrawingRef.current = true;
    lastPointRef.current = null;

    if (!revealRequestedRef.current && !scratchClaim) {
      void triggerServerReveal();
    }
    scratchAtClientPoint(e.clientX, e.clientY);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current || revealedInView) return;
    scratchAtClientPoint(e.clientX, e.clientY);
  };

  const handlePointerUp = () => {
    isDrawingRef.current = false;
    lastPointRef.current = null;
  };

  const handleInstantReveal = async () => {
    unlockAudioContext();
    playSoftClick(effectiveSoundEnabled);
    if (scratchClaim) {
      completeScratchTransition();
      return;
    }
    const claim = await triggerServerReveal();
    if (claim) {
      completeScratchTransition();
    }
  };

  const handleDismissModal = () => {
    playSoftClick(effectiveSoundEnabled);
    if (!scratchClaim) {
      markScratchAutoPopupDismissed();
    }
    closeScratchModal();
  };

  const handleCopyCode = async () => {
    if (!scratchClaim) return;
    unlockAudioContext();
    playSoftClick(effectiveSoundEnabled);
    try {
      await navigator.clipboard.writeText(scratchClaim.uniqueCode);
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      // Clipboard blocked in restricted iframe
    }
  };

  const handleBookNow = () => {
    if (!scratchClaim || isClaimExpired) return;
    unlockAudioContext();
    playSoftClick(effectiveSoundEnabled);
    closeScratchModal();
    navigate(`/booking?scratchCoupon=${encodeURIComponent(scratchClaim.uniqueCode)}`);
  };

  if (isAdminRoute) return null;

  const showFloatingLauncher =
    !scratchModalOpen &&
    !isBookingRoute &&
    ((scratchClaim && !isClaimExpired) ||
      (scratchSettings.isEnabled &&
        scratchCanScratch &&
        (pathname === '/' || pathname === '/packages')));

  return (
    <>
      {/* Compact 3D Metallic Golden Ticket Floating Launcher */}
      {showFloatingLauncher && (
        <div className="fixed bottom-4 start-4 z-40 max-w-[calc(100vw-6rem)]">
          {scratchClaim && !isClaimExpired ? (
            <button
              type="button"
              onClick={() => {
                unlockAudioContext();
                playSoftClick(effectiveSoundEnabled);
                openScratchModal();
              }}
              className="btn-tactile golden-ticket-surface golden-shimmer-sweep relative overflow-hidden inline-flex items-center gap-2.5 rounded-xl border border-[#8E5D12]/65 px-3.5 py-2 text-start text-[#1E1405] shadow-xl cursor-pointer"
            >
              <Gift className="h-4 w-4 shrink-0 text-[#7C4A03]" aria-hidden="true" />
              <div className="min-w-0 leading-tight">
                <span className="font-price block text-xs font-semibold tracking-tight tabular-nums">
                  AED {scratchClaim.discountAed} OFF · {countdownLabel}
                </span>
              </div>
              <span className="shrink-0 rounded-md bg-[#141210] px-2.5 py-1 text-[11px] font-semibold text-[#F6DA86] whitespace-nowrap">
                View Coupon
              </span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                unlockAudioContext();
                playSoftClick(effectiveSoundEnabled);
                openScratchModal();
              }}
              className="btn-tactile golden-ticket-surface golden-shimmer-sweep relative overflow-hidden inline-flex items-center gap-2 rounded-xl border border-[#8E5D12]/65 px-3.5 py-2.5 text-xs font-semibold text-[#1E1405] shadow-xl cursor-pointer"
            >
              <Gift className="h-4 w-4 shrink-0 text-[#7C4A03]" aria-hidden="true" />
              <span className="truncate">Golden Ticket · Scratch &amp; Win</span>
            </button>
          )}
        </div>
      )}

      {/* Luxury 3D Gold Foil Scratch Ticket Modal */}
      {scratchModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Scratch and Win Desert Safari Coupon"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#141210]/78 p-4 backdrop-blur-[2px]"
        >
          <div className="relative w-full max-w-[440px] overflow-hidden rounded-2xl border border-[#C68B3C]/70 bg-[#FAF7F2] text-[#141210] shadow-2xl">
            <GoldenParticleBurst active={burstActive} reduced={reducedMotion} />

            {/* Dark Header Bar with Sound & Close */}
            <div className="flex items-center justify-between border-b border-white/10 bg-[#141210] px-4 py-3 text-white">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-[#E4B36C]" aria-hidden="true" />
                <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#E4B36C]">
                  24K Desert Safari Privilege
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                {scratchSettings.soundEnabled && (
                  <button
                    type="button"
                    onClick={() => {
                      unlockAudioContext();
                      toggleSoundMuted();
                    }}
                    aria-label={soundMuted ? 'Unmute scratch sound effects' : 'Mute scratch sound effects'}
                    title={soundMuted ? 'Sound Muted — Click to Enable' : 'Sound On — Click to Mute'}
                    className="inline-flex h-8 items-center gap-1 rounded-md border border-white/15 bg-white/5 px-2 text-[11px] font-medium text-[#E7DED2] hover:bg-white/10 cursor-pointer"
                  >
                    {soundMuted ? (
                      <VolumeX className="h-3.5 w-3.5 text-[#D2C0A4]" aria-hidden="true" />
                    ) : (
                      <Volume2 className="h-3.5 w-3.5 text-[#E4B36C]" aria-hidden="true" />
                    )}
                    <span className="hidden sm:inline">{soundMuted ? 'Muted' : 'Sound'}</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleDismissModal}
                  aria-label="Close"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-md text-[#E7DED2] hover:bg-white/10 hover:text-white cursor-pointer"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            {/* Body */}
            <div className="p-5">
              {!revealedInView ? (
                <div className="space-y-4">
                  <div className="text-center">
                    <h2 className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-[#141210]">
                      Scratch Your Golden Ticket
                    </h2>
                    <p className="mt-1 text-xs text-[#5D554B]">
                      Reveal an instant AED reduction valid on any Dubai desert safari booking.
                    </p>
                  </div>

                  {/* Interactive 3D Metallic Gold Foil Scratch Stage with Specular Sheen & Perforations */}
                  <div
                    onMouseMove={cardTiltHandlers.onMouseMove}
                    onMouseLeave={cardTiltHandlers.onMouseLeave}
                    className="card-3d-interactive golden-ticket-perforated golden-shimmer-sweep relative mx-auto overflow-hidden rounded-xl border-2 border-[#D49A2A] bg-gradient-to-br from-[#1C160C] via-[#2B2010] to-[#141009] shadow-xl select-none"
                  >
                    <div className="flex h-[186px] flex-col items-center justify-center px-6 text-center text-white">
                      <span className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#F6DA86]">
                        {scratchClaim ? scratchClaim.badge : 'Golden VIP Safari Ticket'}
                      </span>
                      <p className="font-price mt-1.5 text-3xl sm:text-[2.1rem] font-semibold tabular-nums text-[#FCE9A8]">
                        {scratchClaim ? `AED ${scratchClaim.discountAed} OFF` : 'AED ?? OFF'}
                      </p>
                      <p className="mt-1 text-[11px] text-[#E7DED2]">
                        Single-guest instant fare reduction
                      </p>
                    </div>

                    <canvas
                      ref={canvasRef}
                      width={392}
                      height={186}
                      onPointerDown={handlePointerDown}
                      onPointerMove={handlePointerMove}
                      onPointerUp={handlePointerUp}
                      onPointerCancel={handlePointerUp}
                      className="absolute inset-0 z-10 h-full w-full touch-none cursor-crosshair"
                      aria-label="Scratch off metallic gold foil to reveal your coupon"
                    />
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-[#5D554B] tabular-nums">
                    <span>Scratch foil ({scratchProgress}%)</span>
                    <span className="font-semibold text-[#943F13]">Auto-reveals at 20%</span>
                  </div>

                  {scratchError && (
                    <p
                      role="alert"
                      className="rounded-lg border border-[#B91C1C]/30 bg-[#FEF2F2] px-3 py-2 text-xs font-medium text-[#991B1B]"
                    >
                      {scratchError}
                    </p>
                  )}

                  <div className="flex items-center justify-between gap-2 pt-1">
                    <button
                      type="button"
                      onClick={handleDismissModal}
                      className="btn-tactile rounded-xl border border-[#D2C0A4] px-3.5 py-2.5 text-xs font-semibold text-[#5D554B] hover:bg-[#F2ECE1] cursor-pointer min-h-[42px]"
                    >
                      Maybe Later
                    </button>

                    <button
                      type="button"
                      disabled={revealingPromiseActive}
                      onClick={() => void handleInstantReveal()}
                      className="btn-tactile inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#141210] px-4 py-2.5 text-xs font-semibold text-[#F6DA86] transition-colors hover:bg-[#943F13] hover:text-white cursor-pointer disabled:opacity-60 min-h-[42px]"
                    >
                      <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{revealingPromiseActive ? 'Unlocking…' : 'Instant Reveal'}</span>
                    </button>
                  </div>
                </div>
              ) : (
                /* Revealed 3D Luxury Golden Coupon Ticket */
                <div className="scratch-card-perspective">
                  <div
                    onMouseMove={cardTiltHandlers.onMouseMove}
                    onMouseLeave={cardTiltHandlers.onMouseLeave}
                    className={`card-3d-interactive scratch-card-3d golden-ticket-perforated golden-shimmer-sweep relative overflow-hidden rounded-xl border-2 border-[#D49A2A] bg-gradient-to-br from-[#1A140B] via-[#2D2111] to-[#141009] p-5 text-white shadow-xl ${
                      flipped3D ? 'scratch-card-3d-revealed' : 'scratch-card-3d-hidden'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#E4B36C]">
                        Congratulations!
                      </span>

                      <span
                        className={`font-price inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-semibold tabular-nums ${
                          isClaimExpired
                            ? 'bg-[#7F1D1D] text-white'
                            : 'border border-[#C68B3C]/60 bg-[#C68B3C]/18 text-[#F8E08E]'
                        }`}
                      >
                        <Clock className="h-3 w-3" aria-hidden="true" />
                        <span>{isClaimExpired ? 'Expired' : countdownLabel}</span>
                      </span>
                    </div>

                    <div className="mt-2.5 flex items-baseline gap-2.5">
                      <span className="font-price text-3xl sm:text-[2.1rem] font-semibold tracking-tight text-[#FFF2BD] tabular-nums">
                        AED {scratchClaim?.discountAed ?? 0} OFF
                      </span>
                      <span className="text-xs font-medium text-[#D2C0A4]">
                        {scratchClaim?.badge || 'Golden Ticket'}
                      </span>
                    </div>

                    <p className="mt-2 text-xs leading-relaxed text-[#E7DED2]">
                      Choose any safari package and enjoy AED {scratchClaim?.discountAed ?? 0} off one guest&apos;s fare. Additional guests are charged at their regular rates.
                    </p>

                    {/* Unique Copyable Coupon Code */}
                    {scratchClaim && (
                      <div className="mt-4 flex items-center justify-between gap-2 rounded-lg border border-dashed border-[#C68B3C]/75 bg-white/5 px-3 py-2.5">
                        <div>
                          <span className="block text-[10px] uppercase tracking-wider text-[#D2C0A4]">
                            Coupon Code
                          </span>
                          <span className="font-mono text-sm font-semibold tracking-wider text-[#F8E08E]">
                            {scratchClaim.uniqueCode}
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={() => void handleCopyCode()}
                          disabled={isClaimExpired}
                          className="btn-tactile inline-flex items-center gap-1.5 rounded-md border border-[#C68B3C]/60 bg-[#C68B3C]/20 px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-[#C68B3C]/35 cursor-pointer disabled:opacity-50"
                        >
                          {copiedCode ? (
                            <>
                              <Check className="h-3.5 w-3.5 text-[#86EFAC]" aria-hidden="true" />
                              <span>Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy className="h-3.5 w-3.5 text-[#E4B36C]" aria-hidden="true" />
                              <span>Copy</span>
                            </>
                          )}
                        </button>
                      </div>
                    )}

                    {isClaimExpired ? (
                      <p className="mt-3 rounded-md bg-[#7F1D1D]/60 px-3 py-2 text-xs text-white">
                        Your 10-minute claim window has expired. You may still continue to standard safari booking.
                      </p>
                    ) : (
                      <p className="mt-3 text-[11px] text-[#D2C0A4]">
                        Valid for {scratchSettings.expiryMinutes} minutes · One deduction per booking
                      </p>
                    )}
                  </div>

                  {/* Action Buttons (No WhatsApp button inside scratch popup) */}
                  <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                    {!isClaimExpired && scratchClaim ? (
                      <button
                        type="button"
                        onClick={handleBookNow}
                        className="btn-tactile inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#B8531E] px-5 py-3 text-xs font-semibold text-white shadow-sm hover:bg-[#943F13] cursor-pointer min-h-[44px]"
                      >
                        <span>Book Now</span>
                        <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          closeScratchModal();
                          navigate('/booking');
                        }}
                        className="btn-tactile inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#141210] px-5 py-3 text-xs font-semibold text-white hover:bg-[#B8531E] cursor-pointer min-h-[44px]"
                      >
                        <span>Continue to Booking</span>
                        <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={handleDismissModal}
                      className="btn-tactile inline-flex items-center justify-center rounded-xl border border-[#D2C0A4] bg-white px-4 py-2.5 text-xs font-semibold text-[#5D554B] hover:bg-[#F2ECE1] cursor-pointer min-h-[44px]"
                    >
                      Maybe Later
                    </button>

                    <button
                      type="button"
                      onClick={handleDismissModal}
                      className="inline-flex items-center justify-center rounded-xl border border-transparent px-3 py-2.5 text-xs font-semibold text-[#5D554B] hover:text-[#141210] cursor-pointer min-h-[44px]"
                    >
                      Close
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
