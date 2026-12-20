'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import styles from './ParticleCloudScene.module.css';

export type ParticleCloudState = 'loading' | 'ready' | 'fallback';

export interface ParticleCloudSceneProps {
  svgSrc?: string;
  samplingStep?: number;
  particleSize?: number;
  motionSensitivity?: number;
  maxParticles?: number;
  assemble?: boolean;
  fallback?: ReactNode;
  ariaLabel?: string;
  className?: string;
  onStateChange?: (state: ParticleCloudState) => void;
}

interface Particle {
  /** Normalized coordinates inside the sampled SVG frame [0..1]. */
  nx: number;
  ny: number;
  weight: number;
  opacity: number;
  sizeFactor: number;
  phase: number;
  seedX: number;
  seedY: number;
  /** Bottom-to-top staggered entrance start [0..1]. */
  enterStart: number;
  /** Displaced offset in CSS px driven by pointer repulsion. */
  ox: number;
  oy: number;
  colorIndex: number;
}

interface TokenPalette {
  colors: string[];
}

const DEFAULT_PARTICLE_SIZE = 2.6;
const DEFAULT_MOTION_SENSITIVITY = 1;
const ASSEMBLE_DURATION_S = 1.65;
const POINTER_RADIUS = 150;
const POINTER_MAX_PUSH = 36;
const PARALLAX_MAX_PX = 10;

const hashUnit = (a: number, b: number, salt: number): number => {
  let h = Math.imul(a ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(b + salt, 0xc2b2ae35);
  h ^= h >>> 15;
  h = Math.imul(h, 0x2c1b3c6d);
  h ^= h >>> 12;
  return ((h >>> 0) % 10000) / 10000;
};

const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);

const easeOutCubic = (t: number): number => 1 - Math.pow(1 - t, 3);

function readQualityProfile(viewportWidth: number) {
  if (viewportWidth < 640) {
    return { stride: 5, maxParticles: 2600, maxSampleDim: 220, dprCap: 1.5 };
  }
  if (viewportWidth < 1024) {
    return { stride: 4, maxParticles: 4200, maxSampleDim: 280, dprCap: 1.75 };
  }
  return { stride: 3, maxParticles: 6500, maxSampleDim: 340, dprCap: 2 };
}

function readTokenPalette(): TokenPalette {
  const root = getComputedStyle(document.documentElement);
  const pick = (name: string) => root.getPropertyValue(name).trim();
  const candidates = [
    pick('--color-accent-text'),
    pick('--color-accent-soft'),
    pick('--color-atmosphere'),
    pick('--color-text-primary'),
  ].filter(Boolean);

  if (candidates.length > 0) {
    return { colors: candidates };
  }
  const fallbackColor = getComputedStyle(document.body).color;
  return { colors: fallbackColor ? [fallbackColor] : [] };
}

function sampleParticlesFromImage(
  img: HTMLImageElement,
  stride: number,
  maxParticles: number,
  maxSampleDim: number,
  paletteLength: number
): { particles: Particle[]; aspect: number } | null {
  const natW = img.naturalWidth || Number(img.getAttribute('width')) || 1;
  const natH = img.naturalHeight || Number(img.getAttribute('height')) || 1;
  const aspect = Math.max(0.25, Math.min(4, natW / Math.max(1, natH)));

  const sampleW = aspect >= 1 ? maxSampleDim : Math.max(48, Math.round(maxSampleDim * aspect));
  const sampleH = aspect >= 1 ? Math.max(48, Math.round(maxSampleDim / aspect)) : maxSampleDim;

  const offscreen = document.createElement('canvas');
  offscreen.width = sampleW;
  offscreen.height = sampleH;
  const ctx = offscreen.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;

  ctx.clearRect(0, 0, sampleW, sampleH);
  try {
    ctx.drawImage(img, 0, 0, sampleW, sampleH);
  } catch {
    return null;
  }

  let data: Uint8ClampedArray;
  try {
    data = ctx.getImageData(0, 0, sampleW, sampleH).data;
  } catch {
    return null;
  }

  const safeStep = Math.max(1, Math.round(stride));
  const raw: { x: number; y: number; weight: number }[] = [];
  let minX = sampleW;
  let minY = sampleH;
  let maxX = 0;
  let maxY = 0;

  for (let y = 0; y < sampleH; y += safeStep) {
    for (let x = 0; x < sampleW; x += safeStep) {
      const idx = (y * sampleW + x) * 4;
      const alpha = data[idx + 3] / 255;
      if (alpha < 0.14) continue;

      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];
      const luma = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
      const weight = alpha * (0.35 + 0.65 * luma);
      if (weight < 0.16) continue;

      raw.push({ x, y, weight });
      if (x < minX) minX = x;
      if (y < minY) minY = y;
      if (x > maxX) maxX = x;
      if (y > maxY) maxY = y;
    }
  }

  if (raw.length === 0) return null;

  const spanX = Math.max(1, maxX - minX);
  const spanY = Math.max(1, maxY - minY);
  const targetCount = Math.min(raw.length, Math.max(80, maxParticles));
  const pickStep = raw.length / targetCount;
  const maxColorIdx = Math.max(0, paletteLength - 1);

  const particles: Particle[] = [];
  for (let i = 0; i < targetCount; i++) {
    const src = raw[Math.min(raw.length - 1, Math.floor(i * pickStep))];
    const nx = (src.x - minX) / spanX;
    const ny = (src.y - minY) / spanY;
    const jitterA = hashUnit(src.x, src.y, 11) - 0.5;
    const jitterB = hashUnit(src.x, src.y, 29) - 0.5;
    const phase = hashUnit(src.x, src.y, 53) * Math.PI * 2;
    const colorIndex = Math.min(maxColorIdx, Math.floor(clamp01(src.weight) * (maxColorIdx + 0.99)));

    // Bottom rows (ny near 1) enter first so the silhouette rises upward.
    const bottomOrder = 1 - ny;
    const enterStart = clamp01(bottomOrder * 0.52 + hashUnit(src.x, src.y, 71) * 0.14);

    particles.push({
      nx: clamp01(nx + jitterA * (safeStep / spanX) * 0.55),
      ny: clamp01(ny + jitterB * (safeStep / spanY) * 0.55),
      weight: src.weight,
      opacity: 0.28 + src.weight * 0.68,
      sizeFactor: 0.72 + src.weight * 0.85,
      phase,
      seedX: jitterA * 2,
      seedY: jitterB * 2,
      enterStart,
      ox: 0,
      oy: 0,
      colorIndex,
    });
  }

  return { particles, aspect: spanX / spanY };
}

export default function ParticleCloudScene({
  svgSrc,
  samplingStep,
  particleSize = DEFAULT_PARTICLE_SIZE,
  motionSensitivity = DEFAULT_MOTION_SENSITIVITY,
  maxParticles,
  assemble = true,
  fallback,
  ariaLabel,
  className = '',
  onStateChange,
}: ParticleCloudSceneProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const onStateChangeRef = useRef(onStateChange);
  const assembleRef = useRef(assemble);
  const [sceneState, setSceneState] = useState<ParticleCloudState>(svgSrc ? 'loading' : 'fallback');

  useEffect(() => {
    assembleRef.current = assemble;
  }, [assemble]);

  useEffect(() => {
    onStateChangeRef.current = onStateChange;
  }, [onStateChange]);

  useEffect(() => {
    onStateChangeRef.current?.(sceneState);
  }, [sceneState]);

  useEffect(() => {
    if (!svgSrc) {
      setSceneState('fallback');
      return undefined;
    }

    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) {
      setSceneState('fallback');
      return undefined;
    }

    let ctx: CanvasRenderingContext2D | null = null;
    try {
      ctx = canvas.getContext('2d');
    } catch {
      ctx = null;
    }
    if (!ctx) {
      setSceneState('fallback');
      return undefined;
    }

    const context = ctx;
    const reducedMotionQuery = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    const finePointerQuery = window.matchMedia?.('(hover: hover) and (pointer: fine)');
    let reducedMotion = reducedMotionQuery?.matches ?? false;
    let finePointer = finePointerQuery?.matches ?? false;

    let cancelled = false;
    let alive = true;
    let isVisible = true;
    let isTabHidden = document.hidden;
    let rafId = 0;
    let lastTime = performance.now();
    let elapsed = 0;
    let assembleClock = 0;
    let readyEmitted = false;

    let width = 1;
    let height = 1;
    let dpr = 1;
    let aspect = 1;
    let particles: Particle[] = [];
    let palette = readTokenPalette();
    let activeTier = readQualityProfile(window.innerWidth).maxSampleDim;

    const pointer = { x: 0, y: 0, nx: 0, ny: 0, inside: false };
    const parallax = { x: 0, y: 0 };

    const updateCanvasSize = () => {
      const profile = readQualityProfile(window.innerWidth);
      width = Math.max(1, container.clientWidth);
      height = Math.max(1, container.clientHeight);
      dpr = Math.min(window.devicePixelRatio || 1, profile.dprCap);
      const pw = Math.round(width * dpr);
      const ph = Math.round(height * dpr);
      if (canvas.width !== pw) canvas.width = pw;
      if (canvas.height !== ph) canvas.height = ph;
    };

    const drawFrame = (dt: number, staticMode: boolean) => {
      if (particles.length === 0 || palette.colors.length === 0) return;

      context.setTransform(dpr, 0, 0, dpr, 0, 0);
      context.clearRect(0, 0, width, height);

      const padFactor = width < 640 ? 0.9 : 0.84;
      const maxDrawW = width * padFactor;
      const maxDrawH = height * padFactor;
      let drawW = maxDrawW;
      let drawH = drawW / aspect;
      if (drawH > maxDrawH) {
        drawH = maxDrawH;
        drawW = drawH * aspect;
      }
      const originX = (width - drawW) / 2;
      const originY = (height - drawH) / 2;

      const sensitivity = staticMode ? 0 : Math.max(0, Math.min(2, motionSensitivity));
      const targetPx = !staticMode && finePointer && pointer.inside ? pointer.nx * PARALLAX_MAX_PX * sensitivity : 0;
      const targetPy = !staticMode && finePointer && pointer.inside ? pointer.ny * PARALLAX_MAX_PX * sensitivity : 0;
      const damp = 1 - Math.exp(-dt * 4.5);
      parallax.x += (targetPx - parallax.x) * damp;
      parallax.y += (targetPy - parallax.y) * damp;

      const progress = staticMode ? 1 : clamp01(assembleClock / ASSEMBLE_DURATION_S);
      const radiusSq = POINTER_RADIUS * POINTER_RADIUS;
      const activePointer = !staticMode && finePointer && pointer.inside && sensitivity > 0;
      const dropDistance = Math.min(110, drawH * 0.22);

      // Bucket fills by token color to avoid per-particle fillStyle state churn.
      const buckets: Particle[][] = palette.colors.map(() => []);
      for (const p of particles) {
        const idx = Math.min(buckets.length - 1, p.colorIndex);
        buckets[idx].push(p);
      }

      const damping = 1 - Math.exp(-dt * 8);

      for (let c = 0; c < buckets.length; c++) {
        const group = buckets[c];
        if (group.length === 0) continue;
        context.fillStyle = palette.colors[c];

        for (let i = 0; i < group.length; i++) {
          const p = group[i];
          const localProgress = staticMode ? 1 : clamp01((progress - p.enterStart) / 0.36);
          if (localProgress <= 0.005) continue;

          const eased = easeOutCubic(localProgress);
          const settle = 1 - eased;

          const driftX = staticMode ? 0 : Math.sin(elapsed * 0.7 + p.phase) * 1.4 * sensitivity;
          const driftY = staticMode ? 0 : Math.cos(elapsed * 0.55 + p.phase * 1.3) * 1.8 * sensitivity;

          let x = originX + p.nx * drawW + parallax.x + driftX + p.seedX * settle * 18;
          let y = originY + p.ny * drawH + parallax.y + driftY + settle * dropDistance;

          if (activePointer && localProgress > 0.85) {
            const dx = x - pointer.x;
            const dy = y - pointer.y;
            const dSq = dx * dx + dy * dy;
            if (dSq > 0.01 && dSq < radiusSq) {
              const dist = Math.sqrt(dSq);
              const force = (1 - dist / POINTER_RADIUS) * POINTER_MAX_PUSH * sensitivity;
              const targetOx = (dx / dist) * force;
              const targetOy = (dy / dist) * force;
              p.ox += (targetOx - p.ox) * damping;
              p.oy += (targetOy - p.oy) * damping;
            } else {
              p.ox += (0 - p.ox) * damping;
              p.oy += (0 - p.oy) * damping;
            }
          } else if (Math.abs(p.ox) > 0.02 || Math.abs(p.oy) > 0.02) {
            p.ox += (0 - p.ox) * damping;
            p.oy += (0 - p.oy) * damping;
          } else {
            p.ox = 0;
            p.oy = 0;
          }

          x += p.ox;
          y += p.oy;

          const size = Math.max(0.9, particleSize * p.sizeFactor * (0.65 + 0.35 * eased));
          context.globalAlpha = p.opacity * eased;
          context.fillRect(x - size * 0.5, y - size * 0.5, size, size);
        }
      }
      context.globalAlpha = 1;
    };

    const stopLoop = () => {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const loop = (now: number) => {
      rafId = 0;
      if (!alive || cancelled || !isVisible || isTabHidden || particles.length === 0) return;

      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      elapsed += dt;
      if (assembleClock < ASSEMBLE_DURATION_S && assembleRef.current) {
        assembleClock += dt;
      }

      drawFrame(dt, reducedMotion);

      if (!reducedMotion) {
        rafId = requestAnimationFrame(loop);
      }
    };

    const wake = () => {
      if (!alive || cancelled || particles.length === 0) return;
      if (reducedMotion) {
        stopLoop();
        drawFrame(0.016, true);
        return;
      }
      if (!isVisible || isTabHidden || rafId) return;
      lastTime = performance.now();
      rafId = requestAnimationFrame(loop);
    };

    let loadedImage: HTMLImageElement | null = null;

    const runSample = (img: HTMLImageElement) => {
      palette = readTokenPalette();
      const profile = readQualityProfile(window.innerWidth);
      activeTier = profile.maxSampleDim;

      const result = sampleParticlesFromImage(
        img,
        samplingStep ?? profile.stride,
        maxParticles ?? profile.maxParticles,
        profile.maxSampleDim,
        palette.colors.length
      );

      if (!result || result.particles.length === 0) {
        particles = [];
        setSceneState('fallback');
        return;
      }

      particles = result.particles;
      aspect = result.aspect;
      assembleClock = reducedMotion ? ASSEMBLE_DURATION_S : 0;
      updateCanvasSize();
      drawFrame(0.016, reducedMotion);

      if (!readyEmitted) {
        readyEmitted = true;
        setSceneState('ready');
      }
      wake();
    };

    setSceneState('loading');

    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      if (cancelled || !alive) return;
      loadedImage = img;
      runSample(img);
    };
    img.onerror = () => {
      if (cancelled || !alive) return;
      particles = [];
      setSceneState('fallback');
    };
    img.src = svgSrc;

    const onResize = () => {
      updateCanvasSize();
      const nextTier = readQualityProfile(window.innerWidth).maxSampleDim;
      if (loadedImage && nextTier !== activeTier) {
        runSample(loadedImage);
        return;
      }
      if (reducedMotion) {
        drawFrame(0.016, true);
      } else {
        wake();
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!finePointer || reducedMotion || e.pointerType === 'touch') return;
      const rect = container.getBoundingClientRect();
      const px = e.clientX - rect.left;
      const py = e.clientY - rect.top;
      pointer.x = px;
      pointer.y = py;
      pointer.nx = rect.width > 0 ? clamp01(px / rect.width) * 2 - 1 : 0;
      pointer.ny = rect.height > 0 ? clamp01(py / rect.height) * 2 - 1 : 0;
      pointer.inside = true;
    };

    const onPointerLeave = () => {
      pointer.inside = false;
    };

    const onVisibilityChange = () => {
      isTabHidden = document.hidden;
      if (isTabHidden) {
        stopLoop();
      } else {
        wake();
      }
    };

    const onReducedMotionChange = (e: MediaQueryListEvent) => {
      reducedMotion = e.matches;
      if (reducedMotion) {
        assembleClock = ASSEMBLE_DURATION_S;
        stopLoop();
        drawFrame(0.016, true);
      } else {
        wake();
      }
    };

    const onPointerCapChange = (e: MediaQueryListEvent) => {
      finePointer = e.matches;
      if (!finePointer) pointer.inside = false;
    };

    const resizeObserver = new ResizeObserver(onResize);
    resizeObserver.observe(container);

    const intersectionObserver = new IntersectionObserver(
      ([entry]) => {
        isVisible = entry.isIntersecting;
        if (!isVisible) {
          stopLoop();
        } else {
          wake();
        }
      },
      { threshold: 0.02 }
    );
    intersectionObserver.observe(container);

    const themeObserver = new MutationObserver(() => {
      palette = readTokenPalette();
      if (reducedMotion) {
        drawFrame(0.016, true);
      } else {
        wake();
      }
    });
    for (const node of [document.documentElement, document.body]) {
      if (node) {
        themeObserver.observe(node, { attributes: true, attributeFilter: ['class', 'style', 'data-theme'] });
      }
    }

    container.addEventListener('pointermove', onPointerMove, { passive: true });
    container.addEventListener('pointerleave', onPointerLeave, { passive: true });
    document.addEventListener('visibilitychange', onVisibilityChange);
    reducedMotionQuery?.addEventListener?.('change', onReducedMotionChange);
    finePointerQuery?.addEventListener?.('change', onPointerCapChange);

    return () => {
      cancelled = true;
      alive = false;
      stopLoop();
      img.onload = null;
      img.onerror = null;
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      themeObserver.disconnect();
      container.removeEventListener('pointermove', onPointerMove);
      container.removeEventListener('pointerleave', onPointerLeave);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      reducedMotionQuery?.removeEventListener?.('change', onReducedMotionChange);
      finePointerQuery?.removeEventListener?.('change', onPointerCapChange);
    };
  }, [svgSrc, samplingStep, particleSize, motionSensitivity, maxParticles]);

  const isReady = sceneState === 'ready';

  return (
    <div
      ref={containerRef}
      className={`${styles.root} ${className}`.trim()}
      role="img"
      aria-label={ariaLabel}
      data-scene-state={sceneState}
    >
      <div
        className={`${styles.fallbackLayer} ${isReady ? styles.hidden : ''}`.trim()}
        aria-hidden={isReady ? 'true' : undefined}
      >
        {fallback}
      </div>
      <canvas
        ref={canvasRef}
        className={`${styles.canvas} ${isReady ? styles.visible : ''}`.trim()}
        aria-hidden="true"
      />
    </div>
  );
}
