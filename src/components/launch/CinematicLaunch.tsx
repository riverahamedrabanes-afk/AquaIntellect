/**
 * @file CinematicLaunch.tsx
 * @description Smooth, GPU-composited pre-launch and cinematic opening
 * experience for AquaIntellect. Optimized for locked 60–120fps on mobile and
 * desktop: delta-time canvas physics, zero React re-renders during the loading
 * reveal (driven via direct SVG/DOM refs), soft radial gradients without heavy
 * blur() repaints, pre-mounted dashboard handoff, and fluid overlapping easing.
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronRight } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';

type LaunchPhase = 'idle' | 'ignite' | 'flow' | 'reveal' | 'dissolve';

interface CinematicLaunchProps {
  /** Called while the opaque wave curtain covers the screen so AppShell pre-mounts stutter-free */
  onPrepareDashboard?: () => void;
  /** Called right as the exit dissolve begins so the dashboard reveals beneath */
  onRevealDashboard: () => void;
  /** Called once the exit dissolve finishes so the launch overlay unmounts */
  onFinished: () => void;
}

interface WaterParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  alpha: number;
  hue: 'cyan' | 'aqua' | 'white' | 'emerald';
  life: number;
  maxLife: number;
  wobblePhase: number;
  wobbleSpeed: number;
  bokeh?: boolean;
}

interface CanvasRipple {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  speed: number;
  alpha: number;
  lineWidth: number;
  echo?: boolean;
}

const RING_RADIUS = 50;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;
const FLUID_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export const CinematicLaunch: React.FC<CinematicLaunchProps> = ({
  onPrepareDashboard,
  onRevealDashboard,
  onFinished,
}) => {
  const [phase, setPhase] = useState<LaunchPhase>('idle');
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 35 });
  const [isPressed, setIsPressed] = useState(false);
  const [isReturningUser] = useState<boolean>(() => {
    try {
      return localStorage.getItem('aquaintellect-seen-intro') === '1';
    } catch {
      return false;
    }
  });

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const iconButtonRef = useRef<HTMLButtonElement | null>(null);
  const ringCircleRef = useRef<SVGCircleElement | null>(null);
  const beadRef = useRef<SVGCircleElement | null>(null);
  const progressBarRef = useRef<HTMLDivElement | null>(null);
  const pctLabelRef = useRef<HTMLSpanElement | null>(null);

  const phaseRef = useRef<LaunchPhase>('idle');
  const triggeredRef = useRef(false);
  const skippedRef = useRef(false);
  const timersRef = useRef<number[]>([]);
  const reducedMotionRef = useRef(false);
  const pendingRippleRef = useRef<{ x: number; y: number }[]>([]);

  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  useEffect(() => {
    if (typeof window !== 'undefined' && window.matchMedia) {
      reducedMotionRef.current = window.matchMedia(
        '(prefers-reduced-motion: reduce)'
      ).matches;
    }
    return () => {
      timersRef.current.forEach((id) => window.clearTimeout(id));
      timersRef.current = [];
    };
  }, []);

  // Delta-time normalized Canvas: Volumetric Caustics, Ripples & Particles
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    let animId = 0;
    let width = window.innerWidth;
    let height = window.innerHeight;
    const isNarrow = () => width < 640;

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      const cap = isNarrow() ? 1.75 : 2;
      const dpr = Math.min(window.devicePixelRatio || 1, cap);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize, { passive: true });

    const particles: WaterParticle[] = [];
    const ripples: CanvasRipple[] = [];

    const pickHue = (): WaterParticle['hue'] => {
      const r = Math.random();
      if (r < 0.44) return 'cyan';
      if (r < 0.78) return 'aqua';
      if (r < 0.92) return 'white';
      return 'emerald';
    };

    const spawnAmbient = (initial = false) => {
      const cx = width * 0.5;
      const spreadX = width * 0.48;
      const isBokeh = Math.random() < 0.14;
      particles.push({
        x: cx + (Math.random() - 0.5) * spreadX * 2,
        y: initial ? Math.random() * height : height + 16,
        vx: (Math.random() - 0.5) * 0.18,
        vy: -(0.22 + Math.random() * 0.46),
        radius: isBokeh ? 5 + Math.random() * 6 : 1 + Math.random() * 2.1,
        alpha: isBokeh ? 0.05 + Math.random() * 0.07 : 0.18 + Math.random() * 0.42,
        hue: pickHue(),
        life: initial ? Math.random() * 220 : 0,
        maxLife: 240 + Math.random() * 220,
        wobblePhase: Math.random() * Math.PI * 2,
        wobbleSpeed: 0.014 + Math.random() * 0.022,
        bokeh: isBokeh,
      });
    };

    const ambientCount = reducedMotionRef.current ? 12 : isNarrow() ? 26 : 36;
    for (let i = 0; i < ambientCount; i++) {
      spawnAmbient(true);
    }

    const getColor = (hue: WaterParticle['hue'], alpha: number) => {
      switch (hue) {
        case 'cyan':
          return `rgba(72, 202, 228, ${alpha})`;
        case 'aqua':
          return `rgba(0, 180, 216, ${alpha})`;
        case 'emerald':
          return `rgba(16, 185, 129, ${alpha})`;
        case 'white':
        default:
          return `rgba(218, 247, 255, ${alpha})`;
      }
    };

    let lastNow = performance.now();
    let elapsedSec = 0;
    let lastIdleRippleSec = -1.1;
    let igniteStartedAtSec: number | null = null;
    let igniteRingsSpawned = 0;
    let burstFired = false;
    let flowBubblesFired = false;

    const render = (now: number) => {
      // Smooth delta time normalized to 60fps frames, clamped to avoid jumps after tab switches
      const rawDtMs = now - lastNow;
      lastNow = now;
      const dt = Math.min(rawDtMs / 16.6667, 2.2);
      elapsedSec += rawDtMs / 1000;

      ctx.clearRect(0, 0, width, height);
      const currentPhase = phaseRef.current;

      // 1. Subtle Volumetric Underwater Light Shafts
      if (!reducedMotionRef.current) {
        ctx.save();
        const beamCount = isNarrow() ? 3 : 4;
        const intensity =
          currentPhase === 'flow' || currentPhase === 'reveal' ? 0.05 : 0.03;
        for (let b = 0; b < beamCount; b++) {
          const sway = Math.sin(elapsedSec * 0.42 + b * 1.45) * 28;
          const baseX = width * (0.2 + b * (0.6 / Math.max(1, beamCount - 1))) + sway;
          const beamW = Math.max(64, width * 0.12);
          const grad = ctx.createLinearGradient(baseX, 0, baseX - 80, height * 0.88);
          grad.addColorStop(0, `rgba(144, 224, 239, ${intensity})`);
          grad.addColorStop(0.55, `rgba(0, 180, 216, ${intensity * 0.42})`);
          grad.addColorStop(1, 'rgba(0, 180, 216, 0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.moveTo(baseX - beamW * 0.35, 0);
          ctx.lineTo(baseX + beamW * 0.45, 0);
          ctx.lineTo(baseX + beamW * 0.9 - 130, height * 0.92);
          ctx.lineTo(baseX - beamW * 0.9 - 130, height * 0.92);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      }

      // Interactive pointer ripples
      while (pendingRippleRef.current.length > 0) {
        const pt = pendingRippleRef.current.shift()!;
        ripples.push({
          x: pt.x,
          y: pt.y,
          radius: 6,
          maxRadius: 145,
          speed: 2.6,
          alpha: 0.42,
          lineWidth: 1.5,
          echo: true,
        });
      }

      // Ambient circular ripple while idle
      if (
        currentPhase === 'idle' &&
        !reducedMotionRef.current &&
        elapsedSec - lastIdleRippleSec >= 1.55
      ) {
        lastIdleRippleSec = elapsedSec;
        ripples.push({
          x: width * 0.5,
          y: height * 0.46,
          radius: 56,
          maxRadius: Math.min(width, height) * 0.44,
          speed: 1.25,
          alpha: 0.34,
          lineWidth: 1.35,
          echo: true,
        });
      }

      // Staggered shockwave rings + radial burst (spread across frames for silky smoothness)
      if (currentPhase === 'ignite' && !reducedMotionRef.current) {
        const cx = width * 0.5;
        const cy = height * 0.46;
        const maxDiag = Math.hypot(width, height) * 0.62;

        if (igniteStartedAtSec === null) {
          igniteStartedAtSec = elapsedSec;
        }
        const sinceIgnite = elapsedSec - igniteStartedAtSec;

        while (igniteRingsSpawned < 4 && sinceIgnite >= igniteRingsSpawned * 0.065) {
          const idx = igniteRingsSpawned;
          ripples.push({
            x: cx,
            y: cy,
            radius: 40,
            maxRadius: maxDiag,
            speed: 7.4 - idx * 0.8,
            alpha: 0.72 - idx * 0.12,
            lineWidth: idx === 0 ? 2.6 : 1.5,
            echo: idx % 2 === 0,
          });
          igniteRingsSpawned += 1;
        }

        if (!burstFired) {
          burstFired = true;
          const burstCount = isNarrow() ? 36 : 56;
          for (let i = 0; i < burstCount; i++) {
            const angle = (Math.PI * 2 * i) / burstCount + (Math.random() - 0.5) * 0.16;
            const speed = 2.4 + Math.random() * 6.4;
            particles.push({
              x: cx + Math.cos(angle) * 18,
              y: cy + Math.sin(angle) * 18,
              vx: Math.cos(angle) * speed,
              vy: Math.sin(angle) * speed - 0.7,
              radius: 1.3 + Math.random() * 2.8,
              alpha: 0.55 + Math.random() * 0.36,
              hue: pickHue(),
              life: 0,
              maxLife: 72 + Math.random() * 48,
              wobblePhase: Math.random() * Math.PI * 2,
              wobbleSpeed: 0.045,
            });
          }
        }
      }

      // Effervescent stream during wave surge
      if (currentPhase === 'flow' && !flowBubblesFired && !reducedMotionRef.current) {
        flowBubblesFired = true;
        const streamCount = isNarrow() ? 22 : 34;
        for (let i = 0; i < streamCount; i++) {
          particles.push({
            x: Math.random() * width,
            y: height * (0.55 + Math.random() * 0.45),
            vx: (Math.random() - 0.5) * 0.65,
            vy: -(1.9 + Math.random() * 3.2),
            radius: 1.3 + Math.random() * 3.1,
            alpha: 0.28 + Math.random() * 0.44,
            hue: pickHue(),
            life: 0,
            maxLife: 95 + Math.random() * 65,
            wobblePhase: Math.random() * Math.PI * 2,
            wobbleSpeed: 0.038,
          });
        }
      }

      // Update & draw ripples with smooth cubic fade
      for (let i = ripples.length - 1; i >= 0; i--) {
        const r = ripples[i];
        r.radius += r.speed * dt;
        const progress = r.radius / r.maxRadius;
        if (progress >= 1) {
          ripples.splice(i, 1);
          continue;
        }
        const fade = Math.pow(1 - progress, 1.7);
        ctx.beginPath();
        ctx.arc(r.x, r.y, Math.max(1, r.radius), 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(72, 202, 228, ${r.alpha * fade})`;
        ctx.lineWidth = Math.max(0.5, r.lineWidth * (1 - progress * 0.45));
        ctx.stroke();

        if (r.echo && r.radius > 16) {
          ctx.beginPath();
          ctx.arc(r.x, r.y, Math.max(1, r.radius - 10), 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(144, 224, 239, ${r.alpha * fade * 0.34})`;
          ctx.lineWidth = 1;
          ctx.stroke();
        }
      }

      // Maintain gentle ambient bubbles
      const maxAmbient = isNarrow() ? 32 : 44;
      if (!reducedMotionRef.current && particles.length < maxAmbient && Math.random() < 0.22 * dt) {
        spawnAmbient(false);
      }

      // Update & draw particles (delta-time normalized)
      const damping = Math.pow(0.96, dt);
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.life += dt;
        p.wobblePhase += p.wobbleSpeed * dt;

        if (currentPhase === 'ignite') {
          p.vx *= damping;
          p.vy = p.vy * damping - 0.024 * dt;
        }

        p.x += (p.vx + Math.sin(p.wobblePhase) * 0.28) * dt;
        p.y += p.vy * dt;

        if (p.life >= p.maxLife || p.y < -24) {
          particles.splice(i, 1);
          continue;
        }

        const progress = p.life / p.maxLife;
        const fadeIn = Math.min(1, p.life / 16);
        const fadeOut = Math.max(0, 1 - Math.pow(progress, 2));
        const drawAlpha = p.alpha * fadeIn * fadeOut;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fillStyle = getColor(p.hue, drawAlpha);
        ctx.fill();
      }

      animId = window.requestAnimationFrame(render);
    };

    animId = window.requestAnimationFrame(render);

    return () => {
      window.cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  // Zero-re-render GPU/DOM-ref loading progress animation during reveal phase
  useEffect(() => {
    if (phase !== 'reveal') return;
    let rafId = 0;
    let lastIntPct = -1;
    const duration = reducedMotionRef.current ? 280 : 1020;
    const start = performance.now();

    const step = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      // Smooth ease-out-quart curve
      const eased = 1 - Math.pow(1 - t, 4);
      const pct = eased * 100;

      if (ringCircleRef.current) {
        ringCircleRef.current.style.strokeDashoffset = String(
          RING_CIRCUMFERENCE * (1 - eased)
        );
      }

      if (beadRef.current) {
        if (pct > 1.5 && pct < 99.5) {
          const rad = (eased * 360 - 90) * (Math.PI / 180);
          beadRef.current.setAttribute('cx', String(60 + RING_RADIUS * Math.cos(rad)));
          beadRef.current.setAttribute('cy', String(60 + RING_RADIUS * Math.sin(rad)));
          beadRef.current.style.opacity = '1';
        } else {
          beadRef.current.style.opacity = '0';
        }
      }

      if (progressBarRef.current) {
        progressBarRef.current.style.transform = `scaleX(${eased})`;
      }

      const rounded = Math.round(pct);
      if (rounded !== lastIntPct && pctLabelRef.current) {
        lastIntPct = rounded;
        pctLabelRef.current.textContent = `${rounded}%`;
      }

      if (t < 1) {
        rafId = window.requestAnimationFrame(step);
      }
    };

    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, [phase]);

  const schedule = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, ms);
    timersRef.current.push(id);
  }, []);

  const handleSkip = useCallback(() => {
    if (skippedRef.current || phaseRef.current === 'dissolve') return;
    skippedRef.current = true;
    triggeredRef.current = true;
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
    onPrepareDashboard?.();
    setPhase('dissolve');
    onRevealDashboard();
    schedule(() => {
      onFinished();
    }, 300);
  }, [onFinished, onPrepareDashboard, onRevealDashboard, schedule]);

  const handleIconTap = useCallback(() => {
    if (triggeredRef.current || phaseRef.current !== 'idle') return;
    triggeredRef.current = true;
    setIsPressed(false);
    setTilt({ rx: 0, ry: 0, gx: 50, gy: 35 });

    if (reducedMotionRef.current) {
      onPrepareDashboard?.();
      setPhase('reveal');
      schedule(() => {
        if (skippedRef.current) return;
        setPhase('dissolve');
        onRevealDashboard();
      }, 520);
      schedule(() => {
        if (skippedRef.current) return;
        onFinished();
      }, 880);
      return;
    }

    // Tight, fluid overlapping choreography (~2.6s total)
    // Phase 1 (0ms): Droplet blooms & staggered shockwaves radiate
    setPhase('ignite');

    // Phase 2 (380ms): Liquid lens expands smoothly into rising 3-tier ocean curtain
    schedule(() => {
      if (skippedRef.current) return;
      setPhase('flow');
    }, 380);

    // Pre-mount dashboard silently behind the opaque ocean curtain (~840ms)
    schedule(() => {
      if (skippedRef.current) return;
      onPrepareDashboard?.();
    }, 840);

    // Phase 3 (980ms): Hydro-ring crest, wordmark & zero-re-render loading progress
    schedule(() => {
      if (skippedRef.current) return;
      setPhase('reveal');
    }, 980);

    // Phase 4 (2140ms): Silky GPU opacity cross-fade into the pre-mounted dashboard
    schedule(() => {
      if (skippedRef.current) return;
      setPhase('dissolve');
      onRevealDashboard();
    }, 2140);

    schedule(() => {
      if (skippedRef.current) return;
      onFinished();
    }, 2640);
  }, [onFinished, onPrepareDashboard, onRevealDashboard, schedule]);

  // Smooth pointer tilt on desktop (skipped during click animation)
  const handleStagePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (
      phase !== 'idle' ||
      reducedMotionRef.current ||
      e.pointerType !== 'mouse' ||
      !iconButtonRef.current
    ) {
      return;
    }
    const rect = iconButtonRef.current.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = Math.max(-1, Math.min(1, (e.clientX - cx) / 180));
    const dy = Math.max(-1, Math.min(1, (e.clientY - cy) / 180));
    setTilt({
      rx: -dy * 9,
      ry: dx * 9,
      gx: 50 + dx * 26,
      gy: 35 + dy * 26,
    });
  };

  const handleBackdropPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (phase !== 'idle' || reducedMotionRef.current) return;
    const target = e.target as HTMLElement;
    if (target.closest('button')) return;
    pendingRippleRef.current.push({ x: e.clientX, y: e.clientY });
  };

  const isAnimating = phase !== 'idle';
  const showWaterWave = phase === 'flow' || phase === 'reveal' || phase === 'dissolve';
  const showRevealBrand = phase === 'reveal' || phase === 'dissolve';

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label="AquaIntellect Application Launch"
      onPointerMove={handleStagePointerMove}
      onPointerDown={handleBackdropPointerDown}
      onPointerLeave={() => setTilt({ rx: 0, ry: 0, gx: 50, gy: 35 })}
      initial={{ opacity: 1, scale: 1 }}
      animate={
        phase === 'dissolve'
          ? { opacity: 0, scale: 1.035 }
          : { opacity: 1, scale: 1 }
      }
      transition={{ duration: skippedRef.current ? 0.28 : 0.48, ease: FLUID_EASE }}
      className="fixed inset-0 z-[100] overflow-hidden select-none flex flex-col items-center justify-center bg-[#020B15] will-change-[transform,opacity]"
    >
      {/* Deep Abyssal Ocean Radial Gradient */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(circle at 50% 45%, rgba(8, 66, 102, 0.78) 0%, rgba(4, 27, 48, 0.94) 46%, #020A14 100%)',
        }}
      />

      {/* Ambient Underwater Caustic Halo (soft multi-stop gradient, zero blur filter repaint) */}
      <div
        aria-hidden="true"
        className="absolute left-1/2 top-[46%] -translate-x-1/2 -translate-y-1/2 w-[420px] h-[420px] sm:w-[580px] sm:h-[580px] rounded-full pointer-events-none animate-caustic-breath"
        style={{
          background:
            'radial-gradient(circle, rgba(0, 180, 216, 0.24) 0%, rgba(72, 202, 228, 0.11) 30%, rgba(7, 59, 92, 0.04) 55%, transparent 72%)',
        }}
      />

      {/* 60–120fps Delta-Time Canvas Particle & Ripple Layer */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none z-10"
      />

      {/* Top Skip Control (safe-area aware) */}
      <div className="absolute top-[max(1rem,env(safe-area-inset-top))] right-[max(1rem,env(safe-area-inset-right))] sm:top-6 sm:right-6 z-50">
        <button
          type="button"
          onClick={handleSkip}
          className="min-h-[44px] px-4 py-2 rounded-full bg-white/[0.08] hover:bg-white/[0.16] active:scale-95 border border-white/15 backdrop-blur-md text-xs sm:text-sm font-medium text-[#CBEAF8] hover:text-white inline-flex items-center gap-1 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#48CAE4]"
        >
          <span>{isReturningUser ? 'Skip Intro' : 'Skip'}</span>
          <ChevronRight className="w-4 h-4 opacity-80" />
        </button>
      </div>

      {/* Expanding Liquid Droplet Core Lens (GPU-scaled, capped for smooth compositing) */}
      <AnimatePresence>
        {phase === 'flow' && (
          <motion.div
            key="liquid-lens-morph"
            aria-hidden="true"
            initial={{ scale: 0.35, opacity: 0.9 }}
            animate={{ scale: 11.5, opacity: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.72, ease: FLUID_EASE }}
            className="absolute left-1/2 top-[46%] -translate-x-1/2 -translate-y-1/2 w-32 h-32 rounded-full pointer-events-none z-20 will-change-[transform,opacity]"
            style={{
              background:
                'radial-gradient(circle, rgba(144, 224, 239, 0.65) 0%, rgba(0, 180, 216, 0.36) 42%, rgba(7, 59, 92, 0.14) 72%, transparent 100%)',
            }}
          />
        )}
      </AnimatePresence>

      {/* Phase 2: Full-Screen 3-Tier Flowing Ocean Water Curtain */}
      <motion.div
        aria-hidden="true"
        initial={{ y: '108%' }}
        animate={showWaterWave ? { y: '-6%' } : { y: '108%' }}
        transition={{
          duration: 0.78,
          ease: FLUID_EASE,
        }}
        className="absolute inset-x-0 bottom-0 h-[120vh] pointer-events-none z-20 will-change-transform"
      >
        {/* Translucent Cyan Crest Wave (Back Layer) */}
        <svg
          viewBox="0 0 1440 220"
          preserveAspectRatio="none"
          className="w-[200%] h-28 sm:h-36 -mb-14 animate-wave-slow"
        >
          <path
            d="M0,110 C180,25 360,185 540,105 C720,25 900,185 1080,105 C1260,25 1350,145 1440,105 L1440,220 L0,220 Z"
            fill="rgba(72, 202, 228, 0.42)"
          />
        </svg>

        {/* Mid Ocean Current Wave */}
        <svg
          viewBox="0 0 1440 220"
          preserveAspectRatio="none"
          className="w-[200%] h-28 sm:h-36 -mb-16 animate-wave-fast"
        >
          <path
            d="M0,120 C210,190 420,40 630,115 C840,190 1050,40 1260,115 C1350,148 1395,132 1440,118 L1440,220 L0,220 Z"
            fill="rgba(0, 150, 199, 0.68)"
          />
        </svg>

        {/* Primary Deep Ocean Liquid Body */}
        <div
          className="relative w-full h-full"
          style={{
            background:
              'linear-gradient(180deg, rgba(0, 128, 178, 0.96) 0%, rgba(7, 59, 92, 0.99) 24%, #042035 64%, #020D1A 100%)',
          }}
        >
          <div
            className="w-full h-1.5 opacity-65"
            style={{
              background:
                'linear-gradient(90deg, transparent 0%, rgba(180, 244, 255, 0.95) 50%, transparent 100%)',
            }}
          />
          <div
            className="absolute inset-0 opacity-50"
            style={{
              background:
                'radial-gradient(ellipse at 50% 36%, rgba(72, 202, 228, 0.34) 0%, rgba(16, 185, 129, 0.12) 38%, transparent 72%)',
            }}
          />
        </div>
      </motion.div>

      {/* Center Interactive Stage: 3D-Tilting Glass Icon + Sloshing Droplet (idle -> ignite -> flow) */}
      <AnimatePresence>
        {!showRevealBrand && (
          <motion.div
            key="clickable-icon-stage"
            initial={{ opacity: 0, scale: 0.92 }}
            animate={
              phase === 'idle'
                ? { opacity: 1, scale: 1, y: 0 }
                : phase === 'ignite'
                ? { opacity: 1, scale: 1.09, y: -4 }
                : { opacity: 0, scale: 1.24, y: 20 }
            }
            exit={{ opacity: 0, scale: 1.22, y: 18 }}
            transition={{
              duration: phase === 'idle' ? 0.5 : phase === 'ignite' ? 0.38 : 0.42,
              ease: FLUID_EASE,
            }}
            className="relative z-30 flex flex-col items-center text-center px-6 -mt-8 will-change-[transform,opacity]"
          >
            {/* Volumetric Glow Aura behind Icon (pure soft radial gradient, no expensive blur filter) */}
            <div className="relative flex items-center justify-center" style={{ perspective: '760px' }}>
              <motion.div
                aria-hidden="true"
                animate={
                  phase === 'ignite'
                    ? { scale: 1.65, opacity: 1 }
                    : isPressed
                    ? { scale: 0.9, opacity: 0.85 }
                    : { scale: 1, opacity: 0.72 }
                }
                transition={{ duration: 0.34, ease: FLUID_EASE }}
                className="absolute w-52 h-52 sm:w-64 sm:h-64 rounded-full pointer-events-none will-change-[transform,opacity]"
                style={{
                  background:
                    'radial-gradient(circle, rgba(72, 202, 228, 0.52) 0%, rgba(0, 180, 216, 0.24) 36%, rgba(0, 180, 216, 0.06) 58%, transparent 74%)',
                }}
              />

              {/* Clickable App Icon Button (pure spring motion, no fighting CSS transform transition) */}
              <motion.button
                ref={iconButtonRef}
                type="button"
                disabled={isAnimating}
                onClick={handleIconTap}
                onPointerDown={() => phase === 'idle' && setIsPressed(true)}
                onPointerUp={() => setIsPressed(false)}
                onPointerCancel={() => setIsPressed(false)}
                animate={
                  phase === 'idle'
                    ? {
                        rotateX: tilt.rx,
                        rotateY: tilt.ry,
                        scale: isPressed ? 0.94 : 1,
                      }
                    : { rotateX: 0, rotateY: 0, scale: 1.04 }
                }
                whileHover={phase === 'idle' ? { scale: 1.045, y: -2 } : undefined}
                whileTap={phase === 'idle' ? { scale: 0.93 } : undefined}
                transition={{ type: 'spring', stiffness: 280, damping: 22, mass: 0.7 }}
                aria-label="Launch AquaIntellect Smart Water Dashboard"
                className="group relative w-30 h-30 sm:w-36 sm:h-36 rounded-[34px] sm:rounded-[38px] flex items-center justify-center cursor-pointer disabled:cursor-default focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#90E0EF] focus-visible:ring-offset-4 focus-visible:ring-offset-[#020B15] will-change-transform"
                style={{
                  background:
                    'linear-gradient(148deg, #0C5682 0%, #073B5C 40%, #032138 74%, #0082B3 100%)',
                  boxShadow:
                    phase === 'ignite'
                      ? '0 0 64px rgba(72, 202, 228, 0.88), 0 22px 50px rgba(0, 180, 216, 0.52), inset 0 1.5px 2px rgba(255, 255, 255, 0.65)'
                      : '0 0 42px rgba(0, 180, 216, 0.38), 0 24px 52px rgba(0, 0, 0, 0.65), inset 0 1.5px 2px rgba(255, 255, 255, 0.45)',
                  transition: 'box-shadow 320ms cubic-bezier(0.22, 1, 0.36, 1)',
                }}
              >
                {/* Live Specular Glass Reflection Layer */}
                <span
                  aria-hidden="true"
                  className="absolute inset-0 rounded-[34px] sm:rounded-[38px] pointer-events-none"
                  style={{
                    border: '1.5px solid rgba(144, 224, 239, 0.42)',
                    background: `radial-gradient(circle at ${tilt.gx}% ${tilt.gy}%, rgba(255, 255, 255, 0.28) 0%, rgba(72, 202, 228, 0.08) 38%, transparent 68%)`,
                  }}
                />

                {/* Inner Precision Micro-Bevel Ring */}
                <span
                  aria-hidden="true"
                  className="absolute inset-1.5 rounded-[28px] sm:rounded-[32px] pointer-events-none border border-white/10"
                />

                {/* Sculpted Glowing Water Droplet with Live Sloshing Liquid Inside */}
                <motion.svg
                  viewBox="0 0 100 100"
                  className="relative w-20 h-20 sm:w-24 sm:h-24 drop-shadow-[0_8px_18px_rgba(72,202,228,0.55)] will-change-transform"
                  fill="none"
                  aria-hidden="true"
                  animate={
                    phase === 'ignite'
                      ? { scale: [1, 1.18, 0.98], y: [0, -5, 10] }
                      : { scale: 1, y: 0 }
                  }
                  transition={{ duration: 0.42, ease: FLUID_EASE }}
                >
                  <defs>
                    <linearGradient id="dropShellStroke" x1="22" y1="10" x2="78" y2="88" gradientUnits="userSpaceOnUse">
                      <stop offset="0%" stopColor="#FFFFFF" />
                      <stop offset="30%" stopColor="#90E0EF" />
                      <stop offset="72%" stopColor="#00B4D8" />
                      <stop offset="100%" stopColor="#073B5C" />
                    </linearGradient>
                    <radialGradient id="dropInnerGlow" cx="44%" cy="62%" r="52%">
                      <stop offset="0%" stopColor="#90E0EF" stopOpacity="0.55" />
                      <stop offset="60%" stopColor="#0096C7" stopOpacity="0.28" />
                      <stop offset="100%" stopColor="#031D33" stopOpacity="0.1" />
                    </radialGradient>
                    <linearGradient id="dropLiquidFill" x1="50" y1="42" x2="50" y2="86" gradientUnits="userSpaceOnUse">
                      <stop offset="0%" stopColor="#48CAE4" stopOpacity="0.72" />
                      <stop offset="100%" stopColor="#0077B6" stopOpacity="0.92" />
                    </linearGradient>
                    <clipPath id="launchDropletClip">
                      <path d="M50 13C50 13 25 41.2 25 59.2C25 73.0071 36.1929 84.2 50 84.2C63.8071 84.2 75 73.0071 75 59.2C75 41.2 50 13 50 13Z" />
                    </clipPath>
                  </defs>

                  <path
                    d="M50 10C50 10 22 40.2 22 59.4C22 74.864 34.536 87.4 50 87.4C65.464 87.4 78 74.864 78 59.4C78 40.2 50 10 50 10Z"
                    fill="#48CAE4"
                    fillOpacity="0.14"
                  />

                  <g clipPath="url(#launchDropletClip)">
                    <rect x="20" y="10" width="60" height="80" fill="url(#dropInnerGlow)" />
                    <g transform="translate(0, 50)">
                      <g className="animate-wave-slow">
                        <path
                          d="M0 6 Q 15 0 30 6 T 60 6 T 90 6 T 120 6 T 150 6 V 42 H 0 Z"
                          fill="#90E0EF"
                          fillOpacity="0.38"
                        />
                      </g>
                      <g className="animate-wave-fast">
                        <path
                          d="M0 8 Q 15 14 30 8 T 60 8 T 90 8 T 120 8 T 150 8 V 42 H 0 Z"
                          fill="url(#dropLiquidFill)"
                        />
                      </g>
                    </g>
                    <circle cx="42" cy="76" r="1.4" fill="white" fillOpacity="0.65" className="animate-bubble-1" />
                    <circle cx="57" cy="78" r="1.1" fill="#90E0EF" fillOpacity="0.7" className="animate-bubble-2" />
                  </g>

                  <path
                    d="M50 13C50 13 25 41.2 25 59.2C25 73.0071 36.1929 84.2 50 84.2C63.8071 84.2 75 73.0071 75 59.2C75 41.2 50 13 50 13Z"
                    stroke="url(#dropShellStroke)"
                    strokeWidth="2.4"
                    strokeLinejoin="round"
                  />

                  <path
                    d="M36 45C32.8 51.5 32.2 58.6 34.2 65.5"
                    stroke="white"
                    strokeOpacity="0.72"
                    strokeWidth="2.8"
                    strokeLinecap="round"
                  />

                  <path
                    d="M50 35V54M50 54L59 62M50 54L41 61.5"
                    stroke="#E0FBFF"
                    strokeWidth="2.1"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <circle cx="50" cy="33.5" r="2.7" fill="#FFFFFF" />
                  <circle cx="59.8" cy="62.8" r="2.3" fill="#90E0EF" />
                  <circle cx="40.2" cy="62.3" r="2.3" fill="#10B981" />
                </motion.svg>
              </motion.button>
            </div>

            {/* Clean Editorial Launch Callout */}
            <motion.div
              animate={phase === 'idle' ? { opacity: 1, y: 0 } : { opacity: 0, y: 8 }}
              transition={{ duration: 0.22, ease: FLUID_EASE }}
              className="mt-8 space-y-1.5"
            >
              <p className="font-display text-xl sm:text-2xl font-bold tracking-tight text-white">
                Aqua<span className="text-[#48CAE4]">Intellect</span>
              </p>
              <p className="text-xs sm:text-sm text-[#9AD0EC] tracking-wide">
                Tap droplet to enter system
              </p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Phase 3: Bespoke Hydro-Ring Crest, Masked Wordmark & Zero-Re-Render Progress Reveal */}
      <AnimatePresence>
        {showRevealBrand && (
          <motion.div
            key="cinematic-brand-reveal"
            initial={{ opacity: 0, y: 14, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.44, ease: FLUID_EASE }}
            className="relative z-40 flex flex-col items-center text-center px-6 max-w-md w-full will-change-[transform,opacity]"
          >
            {/* Orbiting SVG Hydro-Telemetry Ring around AquaIntellect Crest */}
            <motion.div
              initial={{ scale: 0.86, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.42, ease: FLUID_EASE }}
              className="relative w-[120px] h-[120px] flex items-center justify-center mb-5"
            >
              <svg
                viewBox="0 0 120 120"
                className="absolute inset-0 w-full h-full"
                aria-hidden="true"
              >
                <defs>
                  <linearGradient id="hydroArcGrad" x1="0" y1="0" x2="120" y2="120" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#00B4D8" />
                    <stop offset="55%" stopColor="#48CAE4" />
                    <stop offset="100%" stopColor="#10B981" />
                  </linearGradient>
                </defs>
                <circle
                  cx="60"
                  cy="60"
                  r={RING_RADIUS}
                  fill="none"
                  stroke="rgba(255, 255, 255, 0.14)"
                  strokeWidth="2.5"
                />
                <circle
                  ref={ringCircleRef}
                  cx="60"
                  cy="60"
                  r={RING_RADIUS}
                  fill="none"
                  stroke="url(#hydroArcGrad)"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeDasharray={RING_CIRCUMFERENCE}
                  strokeDashoffset={RING_CIRCUMFERENCE}
                  transform="rotate(-90 60 60)"
                />
                <circle
                  ref={beadRef}
                  cx={60}
                  cy={60 - RING_RADIUS}
                  r="3.8"
                  fill="#E0FBFF"
                  style={{ opacity: 0 }}
                />
              </svg>

              {/* Central Glass Emblem with Light-Sweep Shimmer */}
              <div
                className="relative w-20 h-20 rounded-[24px] overflow-hidden flex items-center justify-center"
                style={{
                  background:
                    'linear-gradient(145deg, rgba(11, 79, 120, 0.92) 0%, rgba(7, 59, 92, 0.96) 45%, rgba(0, 180, 216, 0.85) 100%)',
                  boxShadow:
                    '0 0 36px rgba(72, 202, 228, 0.42), 0 16px 36px rgba(0, 0, 0, 0.45), inset 0 1px 1.5px rgba(255, 255, 255, 0.48)',
                  border: '1px solid rgba(144, 224, 239, 0.36)',
                }}
              >
                <span
                  aria-hidden="true"
                  className="absolute inset-y-0 w-10 bg-gradient-to-r from-transparent via-white/45 to-transparent animate-crest-shimmer pointer-events-none"
                />
                <svg
                  viewBox="0 0 64 64"
                  className="w-11 h-11"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d="M32 9C32 9 16 26.8 16 38.2C16 47.0366 23.1634 54.2 32 54.2C40.8366 54.2 48 47.0366 48 38.2C48 26.8 32 9 32 9Z"
                    fill="white"
                    fillOpacity="0.18"
                    stroke="white"
                    strokeWidth="2.4"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M32 25V37M32 37L38 42.2M32 37L26 41.8"
                    stroke="#90E0EF"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <circle cx="32" cy="23.5" r="2.2" fill="white" />
                  <circle cx="38.6" cy="42.8" r="1.9" fill="#90E0EF" />
                  <circle cx="25.4" cy="42.4" r="1.9" fill="#10B981" />
                </svg>
              </div>
            </motion.div>

            {/* Masked Wordmark Glide */}
            <div className="overflow-hidden">
              <motion.h1
                initial={{ y: '105%', opacity: 0 }}
                animate={{ y: '0%', opacity: 1 }}
                transition={{ duration: 0.44, delay: 0.06, ease: FLUID_EASE }}
                className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-white"
              >
                Aqua<span className="text-[#48CAE4]">Intellect</span>
              </motion.h1>
            </div>

            {/* Tagline Reveal */}
            <motion.p
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.16, ease: FLUID_EASE }}
              className="mt-2.5 text-sm sm:text-base font-medium text-[#D2EFFA] tracking-wide"
            >
              Smarter Water. Sustainable Future.
            </motion.p>

            {/* GPU-Scaled Progress Bar (zero React re-renders) */}
            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.36, delay: 0.24, ease: FLUID_EASE }}
              className="mt-7 w-56 sm:w-64"
            >
              <div className="h-[2.5px] w-full rounded-full bg-white/15 overflow-hidden">
                <div
                  ref={progressBarRef}
                  className="h-full w-full origin-left rounded-full will-change-transform"
                  style={{
                    transform: 'scaleX(0)',
                    background:
                      'linear-gradient(90deg, #00B4D8 0%, #48CAE4 60%, #10B981 100%)',
                    boxShadow: '0 0 10px rgba(72, 202, 228, 0.75)',
                  }}
                />
              </div>
              <div className="mt-2.5 flex items-center justify-between text-[11px] text-[#90C7E4]">
                <span>Preparing live dashboard</span>
                <span ref={pctLabelRef} className="font-mono-nums font-semibold text-[#D2EFFA]">
                  0%
                </span>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Quiet Campus Footer Attribution */}
      <div className="absolute bottom-[max(1.5rem,env(safe-area-inset-bottom))] inset-x-0 text-center px-6 z-30 pointer-events-none">
        <p className="text-[11px] sm:text-xs text-[#7DB0CE]/80 tracking-wide">
          Quezon City University · Smart Rainwater &amp; Distribution Platform
        </p>
      </div>
    </motion.div>
  );
};
