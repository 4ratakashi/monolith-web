'use client';

import { useEffect, useRef, useState } from 'react';
import styles from './HeroAsciiIcon.module.css';

const HERO_SVG_SRC = '/assets/images/hero/aether-icon.svg';
const GRID_ROWS = 18;
const PARTICLE_CHARS = ['\u00b7', ':', '+', '*'];
const EDGE_CHAR = '\u00b7';
const SOLID_COVERAGE = 0.55;
const EDGE_COVERAGE = 0.2;
const SUPER_SAMPLING = 4;
const CHAR_ASPECT = 0.6;
const REPULSION_RADIUS = 90;
const REPULSION_STRENGTH = 18;
const ASSEMBLE_DURATION_MS = 900;
const ASSEMBLE_STAGGER_MS = 550;

type Cell = { char: string; dx: number; dy: number; delay: number };

type GlyphNode = {
  el: HTMLElement;
  x: number;
  y: number;
  ox: number;
  oy: number;
};

export function HeroAsciiIcon() {
  const [rows, setRows] = useState<Cell[][]>([]);
  const [phase, setPhase] = useState<'seed' | 'live' | 'settled'>('seed');
  const containerRef = useRef<HTMLPreElement>(null);

  useEffect(() => {
    let cancelled = false;
    const img = new Image();
    img.src = HERO_SVG_SRC;
    img.onload = () => {
      if (cancelled) return;
      const srcW = Math.max(1, img.naturalWidth);
      const srcH = Math.max(1, img.naturalHeight);
      const aspect = srcW / srcH;
      const rowCount = GRID_ROWS;
      const cols = Math.max(8, Math.round((rowCount * aspect) / CHAR_ASPECT));
      const sampleW = cols * SUPER_SAMPLING;
      const sampleH = rowCount * SUPER_SAMPLING;
      const canvas = document.createElement('canvas');
      canvas.width = sampleW;
      canvas.height = sampleH;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) return;
      ctx.drawImage(img, 0, 0, sampleW, sampleH);
      const data = ctx.getImageData(0, 0, sampleW, sampleH).data;
      const coverage = (row: number, col: number) => {
        let sum = 0;
        for (let y = 0; y < SUPER_SAMPLING; y++) {
          for (let x = 0; x < SUPER_SAMPLING; x++) {
            const px = col * SUPER_SAMPLING + x;
            const py = row * SUPER_SAMPLING + y;
            sum += data[(py * sampleW + px) * 4 + 3];
          }
        }
        return sum / (SUPER_SAMPLING * SUPER_SAMPLING * 255);
      };
      const grid: (Cell | null)[][] = [];
      let minRow = rowCount;
      let maxRow = -1;
      let minCol = cols;
      let maxCol = -1;
      for (let row = 0; row < rowCount; row++) {
        const line: (Cell | null)[] = [];
        for (let col = 0; col < cols; col++) {
          const cov = coverage(row, col);
          let cell: Cell | null = null;
          if (cov >= SOLID_COVERAGE) {
            const presence = 0.28 + cov * 0.62;
            if (Math.random() < presence) {
              const weight = Math.min(
                PARTICLE_CHARS.length - 1,
                Math.max(0, Math.round(cov * 3 + (Math.random() - 0.5) * 2))
              );
              cell = {
                char: PARTICLE_CHARS[weight],
                dx: (Math.random() - 0.5) * 90,
                dy: (Math.random() - 0.5) * 60,
                delay: Math.random() * ASSEMBLE_STAGGER_MS,
              };
            }
          } else if (cov >= EDGE_COVERAGE) {
            cell = {
              char: EDGE_CHAR,
              dx: (Math.random() - 0.5) * 90,
              dy: (Math.random() - 0.5) * 60,
              delay: Math.random() * ASSEMBLE_STAGGER_MS,
            };
          }
          line.push(cell);
          if (cell) {
            if (row < minRow) minRow = row;
            if (row > maxRow) maxRow = row;
            if (col < minCol) minCol = col;
            if (col > maxCol) maxCol = col;
          }
        }
        grid.push(line);
      }
      if (maxRow < 0) return;
      const pad = 1;
      const top = Math.max(0, minRow - pad);
      const bottom = Math.min(rowCount - 1, maxRow + pad);
      const left = Math.max(0, minCol - pad);
      const right = Math.min(cols - 1, maxCol + pad);
      const cropped: Cell[][] = [];
      for (let row = top; row <= bottom; row++) {
        const line = grid[row].slice(left, right + 1);
        while (line.length && line[line.length - 1] === null) line.pop();
        cropped.push(line as Cell[]);
      }
      setRows(cropped);
    };
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!rows.length) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setPhase('settled');
      return;
    }
    let settleTimer = 0;
    const frame = requestAnimationFrame(() => {
      setPhase('live');
      settleTimer = window.setTimeout(
        () => setPhase('settled'),
        ASSEMBLE_DURATION_MS + ASSEMBLE_STAGGER_MS + 120
      );
    });
    return () => {
      cancelAnimationFrame(frame);
      if (settleTimer) clearTimeout(settleTimer);
    };
  }, [rows]);

  useEffect(() => {
    if (!rows.length) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const container = containerRef.current;
    if (!container) return;

    let nodes: GlyphNode[] = [];
    const measure = () => {
      const box = container.getBoundingClientRect();
      nodes = Array.from(container.querySelectorAll<HTMLElement>(`.${styles.glyph}`)).map(
        (el) => {
          const rect = el.getBoundingClientRect();
          return {
            el,
            x: rect.left + rect.width / 2 - box.left,
            y: rect.top + rect.height / 2 - box.top,
            ox: 0,
            oy: 0,
          };
        }
      );
    };
    measure();
    const resizeObserver = new ResizeObserver(measure);
    resizeObserver.observe(container);

    const pointer = { x: 0, y: 0, inside: false };
    let raf = 0;
    let last = 0;

    const tick = (now: number) => {
      raf = 0;
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
      last = now;
      let moving = false;
      const ease = Math.min(1, dt * 12);
      for (const node of nodes) {
        let tx = 0;
        let ty = 0;
        if (pointer.inside) {
          const dx = node.x - pointer.x;
          const dy = node.y - pointer.y;
          const dist = Math.hypot(dx, dy);
          if (dist > 0.001 && dist < REPULSION_RADIUS) {
            const force =
              Math.pow(1 - dist / REPULSION_RADIUS, 2) * REPULSION_STRENGTH;
            tx = (dx / dist) * force;
            ty = (dy / dist) * force;
          }
        }
        node.ox += (tx - node.ox) * ease;
        node.oy += (ty - node.oy) * ease;
        const settled = Math.abs(node.ox) < 0.05 && Math.abs(node.oy) < 0.05;
        if (!settled || tx || ty) moving = true;
        node.el.style.transform = settled
          ? ''
          : `translate(${node.ox.toFixed(2)}px, ${node.oy.toFixed(2)}px)`;
      }
      if (moving) raf = requestAnimationFrame(tick);
    };

    const wake = () => {
      if (!raf) {
        last = performance.now();
        raf = requestAnimationFrame(tick);
      }
    };

    const onMove = (event: PointerEvent) => {
      const box = container.getBoundingClientRect();
      pointer.x = event.clientX - box.left;
      pointer.y = event.clientY - box.top;
      pointer.inside = true;
      wake();
    };
    const onLeave = () => {
      pointer.inside = false;
      wake();
    };

    container.addEventListener('pointermove', onMove);
    container.addEventListener('pointerleave', onLeave);
    wake();

    return () => {
      cancelAnimationFrame(raf);
      resizeObserver.disconnect();
      container.removeEventListener('pointermove', onMove);
      container.removeEventListener('pointerleave', onLeave);
      nodes.forEach((node) => {
        node.el.style.transform = '';
      });
    };
  }, [rows]);

  if (!rows.length) return null;

  return (
    <pre ref={containerRef} className={styles.ascii} aria-hidden="true">
      {rows.map((line, rowIndex) => (
        <span key={rowIndex} className={styles.row}>
          {line.map((cell, colIndex) =>
            cell === null ? (
              ' '
            ) : (
              <span
                key={colIndex}
                className={`${styles.glyph} ${phase === 'live' ? styles.glyphAssembling : ''}`}
                style={{
                  transitionDelay: `${cell.delay}ms`,
                  ...(phase === 'seed'
                    ? {
                        opacity: 0,
                        transform: `translate(${cell.dx.toFixed(1)}px, ${cell.dy.toFixed(1)}px)`,
                      }
                    : null),
                }}
              >
                {cell.char}
              </span>
            )
          )}
        </span>
      ))}
    </pre>
  );
}
