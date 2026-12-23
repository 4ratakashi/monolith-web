'use client';

import { useEffect, useRef, useState, type RefObject } from 'react';
import styles from './Introduction.module.css';

export interface IntroPixelPortraitController {
  setProgress: (progress: number) => void;
}

const DPR_CAP = 2;
const BLOCK_GRID_COLS = 16;
const BLOCK_GRID_ROWS = 20;

interface BlockMeta {
  col: number;
  row: number;
  dx: number;
  dy: number;
  rot: number;
  fadeStart: number;
}

function seededUnit(seed: number): number {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

function buildBlocks(): BlockMeta[] {
  const blocks: BlockMeta[] = [];
  for (let row = 0; row < BLOCK_GRID_ROWS; row++) {
    for (let col = 0; col < BLOCK_GRID_COLS; col++) {
      const idx = row * BLOCK_GRID_COLS + col + 1;
      const angle = seededUnit(idx * 1.37) * Math.PI * 2;
      const radius = 0.45 + seededUnit(idx * 2.91) * 2.15;
      blocks.push({
        col,
        row,
        dx: Math.cos(angle) * radius,
        dy: Math.sin(angle) * radius * 0.85,
        rot: (seededUnit(idx * 4.13) - 0.5) * 1.15,
        fadeStart: seededUnit(idx * 5.71) * 0.45,
      });
    }
  }
  return blocks;
}

const BLOCKS = buildBlocks();

function drawTokenPlaceholder(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
) {
  const stylesRoot = getComputedStyle(document.documentElement);
  const bg = stylesRoot.getPropertyValue('--color-bg-surface').trim();
  const fg = stylesRoot.getPropertyValue('--color-text-primary').trim();
  const accent = stylesRoot.getPropertyValue('--color-accent-text').trim();
  const muted = stylesRoot.getPropertyValue('--color-text-muted').trim();

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  ctx.strokeStyle = muted;
  ctx.globalAlpha = 0.22;
  ctx.lineWidth = 1;
  const step = Math.max(18, Math.round(width / 14));
  for (let x = step; x < width; x += step) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
    ctx.stroke();
  }
  for (let y = step; y < height; y += step) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }

  ctx.globalAlpha = 0.85;
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.arc(width * 0.5, height * 0.36, width * 0.17, 0, Math.PI * 2);
  ctx.fill();

  ctx.globalAlpha = 0.65;
  ctx.fillStyle = fg;
  ctx.beginPath();
  ctx.arc(width * 0.5, height * 0.88, width * 0.34, Math.PI, 0);
  ctx.fill();

  ctx.globalAlpha = 1;
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  image: HTMLImageElement,
  width: number,
  height: number,
) {
  const imgRatio = image.naturalWidth / Math.max(1, image.naturalHeight);
  const canvasRatio = width / Math.max(1, height);
  let sx = 0;
  let sy = 0;
  let sw = image.naturalWidth;
  let sh = image.naturalHeight;

  if (imgRatio > canvasRatio) {
    sw = image.naturalHeight * canvasRatio;
    sx = (image.naturalWidth - sw) / 2;
  } else {
    sh = image.naturalWidth / canvasRatio;
    sy = (image.naturalHeight - sh) * 0.25;
  }

  ctx.drawImage(image, sx, sy, sw, sh, 0, 0, width, height);
}

export function IntroPixelPortrait({
  sources,
  alt,
  staticMode,
  controllerRef,
}: {
  sources: readonly string[];
  alt: string;
  staticMode: boolean;
  controllerRef?: RefObject<IntroPixelPortraitController | null>;
}) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [staticFallback, setStaticFallback] = useState(false);
  const progressRef = useRef(0);
  const primarySrc = sources[0] ?? '';

  useEffect(() => {
    if (staticMode) {
      if (controllerRef) controllerRef.current = null;
      return undefined;
    }

    const wrapper = wrapperRef.current;
    const canvas = canvasRef.current;
    if (!wrapper || !canvas) return undefined;

    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    const sourceCanvas = document.createElement('canvas');
    const sourceCtx = sourceCanvas.getContext('2d');
    if (!sourceCtx) return undefined;

    let image: HTMLImageElement | null = null;
    let imageReady = false;
    let inView = true;
    let tabAwake = !document.hidden;
    let cssWidth = 0;
    let cssHeight = 0;
    let dpr = 1;
    let rafId = 0;
    let disposed = false;

    const paintSource = () => {
      if (cssWidth <= 0 || cssHeight <= 0) return;
      sourceCanvas.width = Math.max(1, Math.round(cssWidth * dpr));
      sourceCanvas.height = Math.max(1, Math.round(cssHeight * dpr));
      sourceCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      sourceCtx.clearRect(0, 0, cssWidth, cssHeight);

      if (imageReady && image && image.naturalWidth > 0) {
        drawCoverImage(sourceCtx, image, cssWidth, cssHeight);
      } else {
        drawTokenPlaceholder(sourceCtx, cssWidth, cssHeight);
      }
    };

    const drawFrame = () => {
      rafId = 0;
      if (disposed || !inView || !tabAwake || cssWidth <= 0 || cssHeight <= 0) return;

      const p = Math.min(1, Math.max(0, progressRef.current));
      const breakAmount = p <= 0 || p >= 1 ? 0 : Math.pow(Math.sin(p * Math.PI), 0.78);

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, cssWidth, cssHeight);

      if (breakAmount <= 0.004) {
        ctx.drawImage(sourceCanvas, 0, 0, cssWidth, cssHeight);
        return;
      }

      const cellW = cssWidth / BLOCK_GRID_COLS;
      const cellH = cssHeight / BLOCK_GRID_ROWS;
      const srcCellW = sourceCanvas.width / BLOCK_GRID_COLS;
      const srcCellH = sourceCanvas.height / BLOCK_GRID_ROWS;
      const scatterScale = Math.min(cssWidth, cssHeight) * 0.13;
      const shrinkage = 1 - breakAmount * 0.16;
      const drawW = cellW * shrinkage;
      const drawH = cellH * shrinkage;
      const halfDrawW = -drawW / 2;
      const halfDrawH = -drawH / 2;

      for (let i = 0; i < BLOCKS.length; i++) {
        const block = BLOCKS[i];
        const cx = (block.col + 0.5) * cellW;
        const cy = (block.row + 0.5) * cellH;
        const tx = block.dx * scatterScale * breakAmount;
        const ty = block.dy * scatterScale * breakAmount;
        const angle = block.rot * breakAmount;
        const alpha = Math.max(
          0.2,
          1 - Math.max(0, breakAmount - block.fadeStart) * 0.9,
        );

        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(cx + tx, cy + ty);
        ctx.rotate(angle);
        ctx.drawImage(
          sourceCanvas,
          block.col * srcCellW,
          block.row * srcCellH,
          srcCellW,
          srcCellH,
          halfDrawW,
          halfDrawH,
          drawW,
          drawH,
        );
        ctx.restore();
      }
      ctx.globalAlpha = 1;
    };

    const scheduleDraw = () => {
      if (disposed || !inView || !tabAwake || rafId !== 0) return;
      rafId = requestAnimationFrame(drawFrame);
    };

    const resize = () => {
      const rect = wrapper.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      cssWidth = rect.width;
      cssHeight = rect.height;
      dpr = Math.min(window.devicePixelRatio || 1, DPR_CAP);
      canvas.width = Math.max(1, Math.round(cssWidth * dpr));
      canvas.height = Math.max(1, Math.round(cssHeight * dpr));
      paintSource();
      scheduleDraw();
    };

    if (controllerRef) {
      controllerRef.current = {
        setProgress: (next: number) => {
          const clamped = Math.min(1, Math.max(0, next));
          if (Math.abs(clamped - progressRef.current) < 0.0015) return;
          progressRef.current = clamped;
          scheduleDraw();
        },
      };
    }

    if (primarySrc) {
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => {
        if (disposed) return;
        image = img;
        imageReady = true;
        paintSource();
        scheduleDraw();
      };
      img.onerror = () => {
        if (disposed) return;
        imageReady = false;
        paintSource();
        scheduleDraw();
      };
      img.src = primarySrc;
    }

    const ro = new ResizeObserver(resize);
    ro.observe(wrapper);

    const io = new IntersectionObserver(
      ([entry]) => {
        inView = Boolean(entry?.isIntersecting);
        if (inView) scheduleDraw();
      },
      { threshold: 0.01 },
    );
    io.observe(wrapper);

    const onVisibility = () => {
      tabAwake = !document.hidden;
      if (tabAwake) scheduleDraw();
    };
    document.addEventListener('visibilitychange', onVisibility);

    resize();

    return () => {
      disposed = true;
      if (rafId) cancelAnimationFrame(rafId);
      ro.disconnect();
      io.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      if (controllerRef) controllerRef.current = null;
    };
  }, [controllerRef, primarySrc, staticMode]);

  if (staticMode) {
    return (
      <div className={styles.photoWrap}>
        {primarySrc && !staticFallback ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={primarySrc}
            alt={alt}
            className={styles.photoStatic}
            onError={() => setStaticFallback(true)}
          />
        ) : (
          <div className={styles.photoFallback} role="img" aria-label={alt} />
        )}
      </div>
    );
  }

  return (
    <div ref={wrapperRef} className={styles.photoWrap}>
      <canvas
        ref={canvasRef}
        className={styles.photoCanvas}
        role="img"
        aria-label={alt}
      />
    </div>
  );
}
