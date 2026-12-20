import React, { useEffect, useRef } from 'react';
import type { ThemeId } from '../../types';

export interface BreathingAuraCanvasProps {
  theme: ThemeId;
  className?: string;
}

interface ThemePalette {
  coreInner: string;
  coreMid: string;
  coreOuter: string;
  ringPrimary: string;
  ringSecondary: string;
  moteColor: string;
  haloAccent: string;
}

const PALETTES: Record<ThemeId, ThemePalette> = {
  washi: {
    coreInner: 'rgba(62, 99, 84, 0.16)',
    coreMid: 'rgba(184, 110, 67, 0.08)',
    coreOuter: 'rgba(62, 99, 84, 0)',
    ringPrimary: 'rgba(62, 99, 84, 0.18)',
    ringSecondary: 'rgba(184, 110, 67, 0.13)',
    moteColor: 'rgba(62, 99, 84, 0.28)',
    haloAccent: 'rgba(184, 110, 67, 0.09)',
  },
  sumi: {
    coreInner: 'rgba(115, 165, 142, 0.22)',
    coreMid: 'rgba(214, 154, 97, 0.10)',
    coreOuter: 'rgba(115, 165, 142, 0)',
    ringPrimary: 'rgba(115, 165, 142, 0.24)',
    ringSecondary: 'rgba(214, 154, 97, 0.16)',
    moteColor: 'rgba(214, 154, 97, 0.36)',
    haloAccent: 'rgba(115, 165, 142, 0.11)',
  },
  mist: {
    coreInner: 'rgba(47, 102, 104, 0.17)',
    coreMid: 'rgba(140, 106, 78, 0.08)',
    coreOuter: 'rgba(47, 102, 104, 0)',
    ringPrimary: 'rgba(47, 102, 104, 0.20)',
    ringSecondary: 'rgba(140, 106, 78, 0.13)',
    moteColor: 'rgba(47, 102, 104, 0.28)',
    haloAccent: 'rgba(47, 102, 104, 0.09)',
  },
};

interface Mote {
  angle: number;
  orbitRatio: number;
  speed: number;
  size: number;
  phase: number;
  alpha: number;
}

const createMotes = (count: number): Mote[] =>
  Array.from({ length: count }, (_, idx) => {
    const seed = (idx + 1) * 1.61803398875;
    return {
      angle: (seed * Math.PI * 2) % (Math.PI * 2),
      orbitRatio: 0.28 + ((idx * 0.173) % 0.62),
      speed: (idx % 2 === 0 ? 1 : -1) * (0.04 + (idx % 5) * 0.014),
      size: 1.2 + (idx % 4) * 0.55,
      phase: idx * 0.9,
      alpha: 0.35 + (idx % 4) * 0.15,
    };
  });

export const BreathingAuraCanvas: React.FC<BreathingAuraCanvasProps> = ({
  theme,
  className = '',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const themeRef = useRef<ThemeId>(theme);

  useEffect(() => {
    themeRef.current = theme;
  }, [theme]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const motes = createMotes(18);
    let width = 0;
    let height = 0;
    let rafId = 0;
    const startTime = performance.now();

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();

    const resizeObserver =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => resize())
        : null;
    resizeObserver?.observe(canvas);

    const drawOrganicRing = (
      cx: number,
      cy: number,
      baseRadius: number,
      wobbleAmp: number,
      t: number,
      seed: number,
      strokeStyle: string,
      lineWidth: number,
      alpha: number
    ) => {
      const segments = 96;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = strokeStyle;
      ctx.lineWidth = lineWidth;
      ctx.beginPath();

      for (let i = 0; i <= segments; i++) {
        const theta = (i / segments) * Math.PI * 2;
        const wave1 = Math.sin(theta * 3 + t * 0.35 + seed) * wobbleAmp;
        const wave2 = Math.cos(theta * 5 - t * 0.22 + seed * 1.7) * (wobbleAmp * 0.45);
        const wave3 = Math.sin(theta * 2 + t * 0.16 - seed) * (wobbleAmp * 0.35);
        const r = baseRadius + wave1 + wave2 + wave3;
        const x = cx + Math.cos(theta) * r;
        const y = cy + Math.sin(theta) * r;
        if (i === 0) {
          ctx.moveTo(x, y);
        } else {
          ctx.lineTo(x, y);
        }
      }

      ctx.closePath();
      ctx.stroke();
      ctx.restore();
    };

    const renderFrame = (now: number) => {
      const elapsedSec = prefersReducedMotion ? 2.0 : (now - startTime) / 1000;
      const palette = PALETTES[themeRef.current] ?? PALETTES.washi;

      ctx.clearRect(0, 0, width, height);

      // 8-second meditative breath cycle: 4s smooth inhale expand, 4s smooth exhale soften
      const cyclePos = (elapsedSec % 8) / 8;
      const breath = 0.5 - 0.5 * Math.cos(cyclePos * Math.PI * 2);
      // Slight gentle secondary drift so the ink aura feels alive
      const driftX = Math.sin(elapsedSec * 0.18) * 10;
      const driftY = Math.cos(elapsedSec * 0.14) * 7;

      // Anchor slightly right-of-center on wide cards so left editorial typography stays crisp
      const cx = (width > 640 ? width * 0.72 : width * 0.54) + driftX;
      const cy = height * 0.5 + driftY;
      const minDim = Math.min(width, height);
      const baseRadius = Math.max(minDim * 0.34, 96);

      // 1. Secondary distant ink-wash bloom (counter-breathing faintly)
      const haloX = cx - minDim * 0.24;
      const haloY = cy + minDim * 0.12;
      const haloR = baseRadius * (1.15 + (1 - breath) * 0.18);
      const haloGrad = ctx.createRadialGradient(haloX, haloY, 0, haloX, haloY, haloR);
      haloGrad.addColorStop(0, palette.haloAccent);
      haloGrad.addColorStop(1, palette.coreOuter);
      ctx.fillStyle = haloGrad;
      ctx.beginPath();
      ctx.arc(haloX, haloY, haloR, 0, Math.PI * 2);
      ctx.fill();

      // 2. Primary breathing core aura
      const auraR = baseRadius * (0.95 + breath * 0.42);
      const coreGrad = ctx.createRadialGradient(cx, cy, auraR * 0.04, cx, cy, auraR);
      coreGrad.addColorStop(0, palette.coreInner);
      coreGrad.addColorStop(0.55, palette.coreMid);
      coreGrad.addColorStop(1, palette.coreOuter);
      ctx.fillStyle = coreGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, auraR, 0, Math.PI * 2);
      ctx.fill();

      // 3. Concentric Zen ink-wash ripples (5 organic rings expanding with the breath)
      const ringCount = 5;
      for (let i = 0; i < ringCount; i++) {
        const layerProgress = i / (ringCount - 1);
        const phaseLag = (cyclePos - i * 0.055 + 1) % 1;
        const laggedBreath = 0.5 - 0.5 * Math.cos(phaseLag * Math.PI * 2);

        const radius =
          baseRadius * (0.36 + layerProgress * 0.88) + laggedBreath * (16 + i * 6.5);
        const wobble = 2.2 + layerProgress * 4.2;
        const alpha = (0.78 - layerProgress * 0.46) * (0.68 + laggedBreath * 0.32);
        const stroke = i % 2 === 0 ? palette.ringPrimary : palette.ringSecondary;
        const lineWidth = i === 0 ? 1.35 : 1.05 - layerProgress * 0.3;

        drawOrganicRing(
          cx,
          cy,
          radius,
          wobble,
          elapsedSec,
          i * 1.4,
          stroke,
          lineWidth,
          alpha
        );
      }

      // 4. Inner breathing core dot (enso-like quiet center)
      const innerR = 6 + breath * 5;
      ctx.save();
      ctx.fillStyle = palette.ringPrimary;
      ctx.globalAlpha = 0.45 + breath * 0.35;
      ctx.beginPath();
      ctx.arc(cx, cy, innerR, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // 5. Subtle floating breath motes
      for (const mote of motes) {
        const angle = mote.angle + elapsedSec * mote.speed;
        const r =
          baseRadius * mote.orbitRatio * (0.94 + breath * 0.24) +
          Math.sin(elapsedSec * 0.6 + mote.phase) * 5;
        const mx = cx + Math.cos(angle) * r;
        const my = cy + Math.sin(angle) * r;
        const twinkle = 0.5 + 0.5 * Math.sin(elapsedSec * 0.9 + mote.phase);

        ctx.save();
        ctx.fillStyle = palette.moteColor;
        ctx.globalAlpha = mote.alpha * twinkle;
        ctx.beginPath();
        ctx.arc(mx, my, mote.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      if (!prefersReducedMotion) {
        rafId = window.requestAnimationFrame(renderFrame);
      }
    };

    rafId = window.requestAnimationFrame(renderFrame);

    return () => {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
      }
      resizeObserver?.disconnect();
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none select-none block w-full h-full ${className}`}
    />
  );
};
