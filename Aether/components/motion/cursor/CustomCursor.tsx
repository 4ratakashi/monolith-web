'use client';

import { useEffect, useRef } from 'react';
import styles from './CustomCursor.module.css';

const INTERACTIVE_SELECTOR = 'a, button, [role="button"], input, textarea, select, summary';

export function CustomCursor() {
  const ringRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const ring = ringRef.current;
    if (!ring) return undefined;

    const finePointer = window.matchMedia?.('(hover: hover) and (pointer: fine)');
    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (!finePointer?.matches || reducedMotion?.matches) return undefined;

    let x = -100;
    let y = -100;
    let tx = -100;
    let ty = -100;
    let rafId = 0;
    let visible = false;
    let hovering = false;

    const render = () => {
      rafId = 0;
      x += (tx - x) * 0.22;
      y += (ty - y) * 0.22;
      ring.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -50%) scale(${
        hovering ? 1.55 : 1
      })`;
      if (Math.abs(tx - x) > 0.2 || Math.abs(ty - y) > 0.2) {
        rafId = requestAnimationFrame(render);
      }
    };

    const wake = () => {
      if (!rafId) rafId = requestAnimationFrame(render);
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      tx = e.clientX;
      ty = e.clientY;
      if (!visible) {
        visible = true;
        x = tx;
        y = ty;
        ring.dataset.visible = 'true';
      }
      const target = e.target instanceof Element ? e.target.closest(INTERACTIVE_SELECTOR) : null;
      hovering = Boolean(target);
      ring.dataset.hover = hovering ? 'true' : 'false';
      wake();
    };

    const onLeave = () => {
      visible = false;
      ring.dataset.visible = 'false';
    };

    document.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('pointerleave', onLeave);

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      document.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerleave', onLeave);
    };
  }, []);

  return <div ref={ringRef} className={styles.cursor} aria-hidden="true" />;
}
