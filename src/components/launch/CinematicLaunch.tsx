/**
 * @file CinematicLaunch.tsx
 * @description Bespoke, physics-driven pre-launch and cinematic opening
 * experience for AquaIntellect. Features an interactive 3D-tilting glass app
 * icon with live sloshing liquid inside its glowing droplet, a 60fps HTML5
 * Canvas caustic light-shaft, hydro-ripple, and aquatic particle engine,
 * continuous droplet-to-flowing-water wave metamorphosis, an orbiting SVG
 * crest progress reveal with "Smarter Water. Sustainable Future.", and a
 * seamless liquid dissolve into the staggered dashboard reveal.
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronRight } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';

type LaunchPhase = 'idle' | 'ignite' | 'flow' | 'reveal' | 'dissolve';

interface CinematicLaunchProps {
  /** Called right as the exit dissolve begins so the dashboard can stagger in beneath */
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

export const CinematicLaunch: React.FC<CinematicLaunchProps> = ({
  onRevealDashboard,
  onFinished,
}) => {
  const [phase, setPhase] = useState<LaunchPhase>('idle');
  const [loadPct, setLoadPct] = useState(0);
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

  // 60fps Canvas: Volumetric Caustics, Circular Refraction Ripples & Aquatic Particles
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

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
      const isBokeh = Math.random() < 0.16;
      particles.push({
        x: cx + (Math.random() - 0.5) * spreadX * 2,
        y: initial ? Math.random() * height : height + 16,
        vx: (Math.random() - 0.5) * 0.2,
        vy: -(0.24 + Math.random() * 0.52),
        radius: isBokeh ? 5 + Math.random() * 7 : 1 + Math.random() * 2.3,
        alpha: isBokeh ? 0.06 + Math.random() * 0.08 : 0.18 + Math.random() * 0.45,
        hue: pickHue(),
        life: initial ? Math.random() * 220 : 0,
        maxLife: 240 + Math.random() * 240,
        wobblePhase: Math.random() * Math.PI * 2,
        wobbleSpeed: 0.015 + Math.random() * 0.024,
        bokeh: isBokeh,
      });
    };

    for (let i = 0; i < (reducedMotionRef.current ? 14 : 42); i++) {
      spawnAmbient(true);
    }

    let frame = 0;
    let lastIdleRippleFrame = -60;
    let burstFired = false;
    let flowBubblesFired = false;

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

    const render = () => {
      frame += 1;
      const time = frame * 0.016;
      ctx.clearRect(0, 0, width, height);
      const currentPhase = phaseRef.current;

      // 1. Subtle Volumetric Underwater Light Shafts
      if (!reducedMotionRef.current) {
        ctx.save();
        const beamCount = 4;
        for (let b = 0; b < beamCount; b++) {
          const sway = Math.sin(time * 0.45 + b * 1.4) * 32;
          const baseX = width * (0.18 + b * 0.22) + sway;
          const beamW = Math.max(70, width * 0.12);
          const grad = ctx.createLinearGradient(baseX, 0, baseX - 90, height * 0.88);
          const intensity =
            currentPhase === 'flow' || currentPhase === 'reveal' ? 0.055 : 0.032;
          grad.addColorStop(0, `rgba(144, 224, 239, ${intensity})`);
          grad.addColorStop(0.55, `rgba(0, 180, 216, ${intensity * 0.45})`);
          grad.addColorStop(1, 'rgba(0, 180, 216, 0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.moveTo(baseX - beamW * 0.35, 0);
          ctx.lineTo(baseX + beamW * 0.45, 0);
          ctx.lineTo(baseX + beamW * 0.9 - 140, height * 0.92);
          ctx.lineTo(baseX - beamW * 0.9 - 140, height * 0.92);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      }

      // Drain any interactive touch/pointer ripples on the background surface
      while (pendingRippleRef.current.length > 0) {
        const pt = pendingRippleRef.current.shift()!;
        ripples.push({
          x: pt.x,
          y: pt.y,
          radius: 6,
          maxRadius: 150,
          speed: 2.3,
          alpha: 0.42,
          lineWidth: 1.5,
          echo: true,
        });
      }

      // Gentle ambient circular ripples radiating from center icon while idle
      if (
        currentPhase === 'idle' &&
        !reducedMotionRef.current &&
        frame - lastIdleRippleFrame >= 78
      ) {
        lastIdleRippleFrame = frame;
        ripples.push({
          x: width * 0.5,
          y: height * 0.46,
          radius: 58,
          maxRadius: Math.min(width, height) * 0.44,
          speed: 1.25,
          alpha: 0.36,
          lineWidth: 1.4,
          echo: true,
        });
      }

      // Ignition multi-band shockwave rings + radial droplet particle burst
      if (currentPhase === 'ignite' && !burstFired && !reducedMotionRef.current) {
        burstFired = true;
        const cx = width * 0.5;
        const cy = height * 0.46;
        const maxDiag = Math.hypot(width, height) * 0.65;

        [0, 1, 2, 3, 4].forEach((idx) => {
          ripples.push({
            x: cx,
            y: cy,
            radius: 42 - idx * 8,
            maxRadius: maxDiag,
            speed: 8.2 - idx * 0.75,
            alpha: 0.78 - idx * 0.11,
            lineWidth: idx === 0 ? 2.8 : 1.6,
            echo: idx % 2 === 0,
          });
        });

        for (let i = 0; i < 74; i++) {
          const angle = (Math.PI * 2 * i) / 74 + (Math.random() - 0.5) * 0.18;
          const speed = 2.6 + Math.random() * 7.2;
          particles.push({
            x: cx + Math.cos(angle) * 18,
            y: cy + Math.sin(angle) * 18,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed - 0.9,
            radius: 1.4 + Math.random() * 3.4,
            alpha: 0.6 + Math.random() * 0.38,
            hue: pickHue(),
            life: 0,
            maxLife: 78 + Math.random() * 58,
            wobblePhase: Math.random() * Math.PI * 2,
            wobbleSpeed: 0.05,
          });
        }
      }

      // Effervescent stream during full-screen water surge
      if (currentPhase === 'flow' && !flowBubblesFired && !reducedMotionRef.current) {
        flowBubblesFired = true;
        for (let i = 0; i < 48; i++) {
          particles.push({
            x: Math.random() * width,
            y: height * (0.52 + Math.random() * 0.52),
            vx: (Math.random() - 0.5) * 0.75,
            vy: -(2.0 + Math.random() * 3.8),
            radius: 1.4 + Math.random() * 3.8,
            alpha: 0.32 + Math.random() * 0.5,
            hue: pickHue(),
            life: 0,
            maxLife: 115 + Math.random() * 85,
            wobblePhase: Math.random() * Math.PI * 2,
            wobbleSpeed: 0.042,
          });
        }
      }

      // Draw & update circular refraction ripples
      for (let i = ripples.length - 1; i >= 0; i--) {
        const r = ripples[i];
        r.radius += r.speed;
        const progress = r.radius / r.maxRadius;
        if (progress >= 1) {
          ripples.splice(i, 1);
          continue;
        }
        const fade = Math.pow(1 - progress, 1.55);
        ctx.beginPath();
        ctx.arc(r.x, r.y, Math.max(1, r.radius), 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(72, 202, 228, ${r.alpha * fade})`;
        ctx.lineWidth = r.lineWidth * (1 - progress * 0.45);
        ctx.stroke();

        if (r.echo && r.radius > 14) {
          ctx.beginPath();
          ctx.arc(r.x, r.y, Math.max(1, r.radius - 10), 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(144, 224, 239, ${r.alpha * fade * 0.38})`;
          ctx.lineWidth = 1;
          ctx.stroke();
        }
      }

      // Spawn ambient bubbles
      if (!reducedMotionRef.current && particles.length < 48 && Math.random() < 0.28) {
        spawnAmbient(false);
      }

      // Draw & update particles
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.life += 1;
        p.wobblePhase += p.wobbleSpeed;

        if (currentPhase === 'ignite') {
          p.vx *= 0.962;
          p.vy = p.vy * 0.962 - 0.028;
        }

        p.x += p.vx + Math.sin(p.wobblePhase) * 0.3;
        p.y += p.vy;

        const progress = p.life / p.maxLife;
        const fadeIn = Math.min(1, p.life / 18);
        const fadeOut = Math.max(0, 1 - Math.pow(progress, 2.2));
        const drawAlpha = p.alpha * fadeIn * fadeOut;

        if (p.life >= p.maxLife || p.y < -24) {
          particles.splice(i, 1);
          continue;
        }

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fillStyle = getColor(p.hue, drawAlpha);
        ctx.fill();

        if (!p.bokeh && p.radius > 2.2) {
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.radius * 2.25, 0, Math.PI * 2);
          ctx.fillStyle = getColor(p.hue, drawAlpha * 0.16);
          ctx.fill();
        }
      }

      animId = window.requestAnimationFrame(render);
    };

    animId = window.requestAnimationFrame(render);

    return () => {
      window.cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  // Smooth loading percentage counter during reveal phase
  useEffect(() => {
    if (phase !== 'reveal') return;
    let rafId = 0;
    const duration = reducedMotionRef.current ? 300 : 1140;
    const start = performance.now();

    const step = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setLoadPct(Math.round(eased * 100));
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
    setPhase('dissolve');
    onRevealDashboard();
    schedule(() => {
      onFinished();
    }, 280);
  }, [onFinished, onRevealDashboard, schedule]);

  const handleIconTap = useCallback(() => {
    // Prevent repeated taps from triggering overlapping animations
    if (triggeredRef.current || phaseRef.current !== 'idle') return;
    triggeredRef.current = true;
    setIsPressed(false);
    setTilt({ rx: 0, ry: 0, gx: 50, gy: 35 });

    if (reducedMotionRef.current) {
      setPhase('reveal');
      schedule(() => {
        if (skippedRef.current) return;
        setPhase('dissolve');
        onRevealDashboard();
      }, 650);
      schedule(() => {
        if (skippedRef.current) return;
        onFinished();
      }, 1050);
      return;
    }

    // Phase 1 (0s -> 0.58s): Icon blooms, releases shockwaves & particle burst
    setPhase('ignite');

    // Phase 2 (0.58s -> 1.65s): Droplet expands into full-screen flowing water wave
    schedule(() => {
      if (skippedRef.current) return;
      setPhase('flow');
    }, 580);

    // Phase 3 (1.65s -> 3.05s): Crest ring, wordmark, tagline & loading reveal
    schedule(() => {
      if (skippedRef.current) return;
      setPhase('reveal');
    }, 1650);

    // Phase 4 (3.05s -> 3.56s): Seamless dissolve into staggered dashboard
    schedule(() => {
      if (skippedRef.current) return;
      setPhase('dissolve');
      onRevealDashboard();
    }, 3050);

    schedule(() => {
      if (skippedRef.current) return;
      onFinished();
    }, 3560);
  }, [onFinished, onRevealDashboard, schedule]);

  // Interactive 3D perspective tilt + live specular sheen tracking on idle
  const handleStagePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (phase !== 'idle' || reducedMotionRef.current || !iconButtonRef.current) return;
    const rect = iconButtonRef.current.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = Math.max(-1, Math.min(1, (e.clientX - cx) / 180));
    const dy = Math.max(-1, Math.min(1, (e.clientY - cy) / 180));
    setTilt({
      rx: -dy * 10,
      ry: dx * 10,
      gx: 50 + dx * 28,
      gy: 35 + dy * 28,
    });
  };

  // Tapping anywhere outside the icon spawns subtle interactive water ripples
  const handleBackdropPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (phase !== 'idle' || reducedMotionRef.current) return;
    const target = e.target as HTMLElement;
    if (target.closest('button')) return;
    pendingRippleRef.current.push({ x: e.clientX, y: e.clientY });
  };

  const isAnimating = phase !== 'idle';
  const showWaterWave = phase === 'flow' || phase === 'reveal' || phase === 'dissolve';
  const showRevealBrand = phase === 'reveal' || phase === 'dissolve';

  // Ring progress geometry for Phase 3 crest
  const ringRadius = 50;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - loadPct / 100);
  const beadAngleRad = ((loadPct / 100) * 360 - 90) * (Math.PI / 180);
  const beadX = 60 + ringRadius * Math.cos(beadAngleRad);
  const beadY = 60 + ringRadius * Math.sin(beadAngleRad);

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label="AquaIntellect Application Launch"
      onPointerMove={handleStagePointerMove}
      onPointerDown={handleBackdropPointerDown}
      onPointerLeave={() => setTilt({ rx: 0, ry: 0, gx: 50, gy: 35 })}
      initial={{ opacity: 1 }}
      animate={
        phase === 'dissolve'
          ? { opacity: 0, scale: 1.05, filter: 'blur(6px)' }
          : { opacity: 1, scale: 1, filter: 'blur(0px)' }
      }
      transition={{ duration: skippedRef.current ? 0.26 : 0.52, ease: [0.16, 1, 0.3, 1] }}
      className="fixed inset-0 z-[100] overflow-hidden select-none flex flex-col items-center justify-center bg-[#020B15]"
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

      {/* Ambient Underwater Caustic Halo */}
      <div
        aria-hidden="true"
        className="absolute left-1/2 top-[46%] -translate-x-1/2 -translate-y-1/2 w-[380px] h-[380px] sm:w-[520px] sm:h-[520px] rounded-full pointer-events-none animate-caustic-breath"
        style={{
          background:
            'radial-gradient(circle, rgba(0, 180, 216, 0.25) 0%, rgba(72, 202, 228, 0.09) 42%, transparent 72%)',
          filter: 'blur(26px)',
        }}
      />

      {/* 60fps Canvas Water Particle, Ripple & Caustic Layer */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none z-10"
      />

      {/* Top Skip Control for Returning Users (>= 44px touch target) */}
      <div className="absolute top-[max(1rem,env(safe-area-inset-top))] right-[max(1rem,env(safe-area-inset-right))] sm:top-6 sm:right-6 z-50">
        <button
          type="button"
          onClick={handleSkip}
          className="min-h-[44px] px-4 py-2 rounded-full bg-white/[0.07] hover:bg-white/[0.15] active:scale-95 border border-white/15 backdrop-blur-md text-xs sm:text-sm font-medium text-[#CBEAF8] hover:text-white inline-flex items-center gap-1 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#48CAE4]"
        >
          <span>{isReturningUser ? 'Skip Intro' : 'Skip'}</span>
          <ChevronRight className="w-4 h-4 opacity-80" />
        </button>
      </div>

      {/* Expanding Liquid Droplet Core Lens (bridges icon tap into rising flood) */}
      <AnimatePresence>
        {phase === 'flow' && (
          <motion.div
            key="liquid-lens-morph"
            aria-hidden="true"
            initial={{ scale: 0.28, opacity: 0.92 }}
            animate={{ scale: 18, opacity: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.96, ease: [0.22, 1, 0.36, 1] }}
            className="absolute left-1/2 top-[46%] -translate-x-1/2 -translate-y-1/2 w-28 h-28 rounded-full pointer-events-none z-20"
            style={{
              background:
                'radial-gradient(circle, rgba(144, 224, 239, 0.72) 0%, rgba(0, 180, 216, 0.44) 44%, rgba(7, 59, 92, 0.18) 76%, transparent 100%)',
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
          duration: 1.06,
          ease: [0.22, 1, 0.36, 1],
        }}
        className="absolute inset-x-0 bottom-0 h-[120vh] pointer-events-none z-20"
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
              'linear-gradient(180deg, rgba(0, 128, 178, 0.94) 0%, rgba(7, 59, 92, 0.98) 26%, #042035 66%, #020D1A 100%)',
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
                'radial-gradient(ellipse at 50% 36%, rgba(72, 202, 228, 0.36) 0%, rgba(16, 185, 129, 0.14) 38%, transparent 72%)',
            }}
          />
        </div>
      </motion.div>

      {/* Center Interactive Stage: 3D-Tilting Glass Icon + Sloshing Droplet (idle -> ignite) */}
      <AnimatePresence>
        {!showRevealBrand && (
          <motion.div
            key="clickable-icon-stage"
            initial={{ opacity: 0, scale: 0.92 }}
            animate={
              phase === 'idle'
                ? { opacity: 1, scale: 1 }
                : phase === 'ignite'
                ? { opacity: 1, scale: 1.12 }
                : { opacity: 0, scale: 1.32, y: 28 }
            }
            exit={{ opacity: 0, scale: 1.24 }}
            transition={{ duration: phase === 'idle' ? 0.55 : 0.48, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-30 flex flex-col items-center text-center px-6 -mt-8"
          >
            {/* Volumetric Glow Aura behind Icon */}
            <div className="relative flex items-center justify-center" style={{ perspective: '760px' }}>
              <motion.div
                aria-hidden="true"
                animate={
                  phase === 'ignite'
                    ? { scale: 1.7, opacity: 1 }
                    : isPressed
                    ? { scale: 0.92, opacity: 0.85 }
                    : { scale: 1, opacity: 0.65 }
                }
                transition={{ duration: 0.38 }}
                className="absolute w-40 h-40 sm:w-48 sm:h-48 rounded-full pointer-events-none"
                style={{
                  background:
                    'radial-gradient(circle, rgba(72, 202, 228, 0.58) 0%, rgba(0, 180, 216, 0.22) 50%, transparent 76%)',
                  filter: 'blur(20px)',
                }}
              />

              {/* Clickable App Icon Button with 3D Tilt & Specular Tracking */}
              <motion.button
                ref={iconButtonRef}
                type="button"
                disabled={isAnimating}
                onClick={handleIconTap}
                onPointerDown={() => phase === 'idle' && setIsPressed(true)}
                onPointerUp={() => setIsPressed(false)}
                onPointerCancel={() => setIsPressed(false)}
                whileHover={phase === 'idle' ? { scale: 1.04, y: -2 } : undefined}
                whileTap={phase === 'idle' ? { scale: 0.94 } : undefined}
                aria-label="Launch AquaIntellect Smart Water Dashboard"
                className="group relative w-30 h-30 sm:w-36 sm:h-36 rounded-[34px] sm:rounded-[38px] flex items-center justify-center cursor-pointer disabled:cursor-default focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#90E0EF] focus-visible:ring-offset-4 focus-visible:ring-offset-[#020B15]"
                style={{
                  transform:
                    phase === 'idle'
                      ? `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`
                      : undefined,
                  transition: 'transform 160ms cubic-bezier(0.16, 1, 0.3, 1), box-shadow 300ms ease',
                  background:
                    'linear-gradient(148deg, #0C5682 0%, #073B5C 40%, #032138 74%, #0082B3 100%)',
                  boxShadow:
                    phase === 'ignite'
                      ? '0 0 68px rgba(72, 202, 228, 0.9), 0 22px 54px rgba(0, 180, 216, 0.6), inset 0 1.5px 2px rgba(255, 255, 255, 0.65)'
                      : '0 0 42px rgba(0, 180, 216, 0.38), 0 24px 52px rgba(0, 0, 0, 0.65), inset 0 1.5px 2px rgba(255, 255, 255, 0.45)',
                }}
              >
                {/* Live Specular Glass Reflection Layer */}
                <span
                  aria-hidden="true"
                  className="absolute inset-0 rounded-[34px] sm:rounded-[38px] pointer-events-none transition-opacity duration-200"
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
                  className="relative w-20 h-20 sm:w-24 sm:h-24 drop-shadow-[0_8px_22px_rgba(72,202,228,0.6)]"
                  fill="none"
                  aria-hidden="true"
                  animate={
                    phase === 'ignite'
                      ? { scale: [1, 1.22, 0.96], y: [0, -4, 16] }
                      : { scale: 1, y: 0 }
                  }
                  transition={{ duration: 0.56, ease: [0.16, 1, 0.3, 1] }}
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

                  {/* Outer ambient halo inside glass */}
                  <path
                    d="M50 10C50 10 22 40.2 22 59.4C22 74.864 34.536 87.4 50 87.4C65.464 87.4 78 74.864 78 59.4C78 40.2 50 10 50 10Z"
                    fill="#48CAE4"
                    fillOpacity="0.14"
                  />

                  {/* Clipped Live Liquid Wave Inside Droplet */}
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
                    {/* Tiny rising micro-bubbles inside droplet */}
                    <circle cx="42" cy="76" r="1.4" fill="white" fillOpacity="0.65" className="animate-bubble-1" />
                    <circle cx="57" cy="78" r="1.1" fill="#90E0EF" fillOpacity="0.7" className="animate-bubble-2" />
                  </g>

                  {/* Crisp Glass Droplet Outline */}
                  <path
                    d="M50 13C50 13 25 41.2 25 59.2C25 73.0071 36.1929 84.2 50 84.2C63.8071 84.2 75 73.0071 75 59.2C75 41.2 50 13 50 13Z"
                    stroke="url(#dropShellStroke)"
                    strokeWidth="2.4"
                    strokeLinejoin="round"
                  />

                  {/* Specular Curved Refraction Highlight */}
                  <path
                    d="M36 45C32.8 51.5 32.2 58.6 34.2 65.5"
                    stroke="white"
                    strokeOpacity="0.72"
                    strokeWidth="2.8"
                    strokeLinecap="round"
                  />

                  {/* Precision IoT Telemetry Filament inside Droplet */}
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
              animate={phase === 'idle' ? { opacity: 1, y: 0 } : { opacity: 0, y: 10 }}
              transition={{ duration: 0.24 }}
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

      {/* Phase 3: Bespoke Hydro-Ring Crest, Masked Wordmark & Tagline Reveal */}
      <AnimatePresence>
        {showRevealBrand && (
          <motion.div
            key="cinematic-brand-reveal"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.48, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-40 flex flex-col items-center text-center px-6 max-w-md w-full"
          >
            {/* Orbiting SVG Hydro-Telemetry Ring around AquaIntellect Crest */}
            <motion.div
              initial={{ scale: 0.82, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.46, ease: [0.16, 1, 0.3, 1] }}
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
                {/* Faint track circle */}
                <circle
                  cx="60"
                  cy="60"
                  r={ringRadius}
                  fill="none"
                  stroke="rgba(255, 255, 255, 0.14)"
                  strokeWidth="2.5"
                />
                {/* Progressive glowing hydro-ring */}
                <circle
                  cx="60"
                  cy="60"
                  r={ringRadius}
                  fill="none"
                  stroke="url(#hydroArcGrad)"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringOffset}
                  transform="rotate(-90 60 60)"
                />
                {/* Luminous orbiting bead */}
                {loadPct > 2 && loadPct < 100 && (
                  <circle
                    cx={beadX}
                    cy={beadY}
                    r="3.8"
                    fill="#E0FBFF"
                    style={{ filter: 'drop-shadow(0 0 6px rgba(144,224,239,0.95))' }}
                  />
                )}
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
                transition={{ duration: 0.52, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
                className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-white"
              >
                Aqua<span className="text-[#48CAE4]">Intellect</span>
              </motion.h1>
            </div>

            {/* Tagline Reveal */}
            <motion.p
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.26, ease: [0.16, 1, 0.3, 1] }}
              className="mt-2.5 text-sm sm:text-base font-medium text-[#D2EFFA] tracking-wide"
            >
              Smarter Water. Sustainable Future.
            </motion.p>

            {/* Minimalist Telemetry Synchronization Bar */}
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.38, delay: 0.38, ease: [0.16, 1, 0.3, 1] }}
              className="mt-7 w-56 sm:w-64"
            >
              <div className="h-[2.5px] w-full rounded-full bg-white/15 overflow-hidden">
                <div
                  className="h-full rounded-full transition-[width] duration-75"
                  style={{
                    width: `${loadPct}%`,
                    background:
                      'linear-gradient(90deg, #00B4D8 0%, #48CAE4 60%, #10B981 100%)',
                    boxShadow: '0 0 12px rgba(72, 202, 228, 0.85)',
                  }}
                />
              </div>
              <div className="mt-2.5 flex items-center justify-between text-[11px] text-[#90C7E4]">
                <span>Preparing live dashboard</span>
                <span className="font-mono-nums font-semibold text-[#D2EFFA]">{loadPct}%</span>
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
