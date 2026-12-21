'use client';

import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import styles from './CustomCursor.module.css';

type CursorMode = 'default' | 'interactive' | 'particle' | 'slider' | 'native';

const TEXT_INPUT_SELECTOR =
  'textarea, [contenteditable="true"], [contenteditable=""], input:not([type]), input[type="text"], input[type="email"], input[type="password"], input[type="search"], input[type="url"], input[type="tel"], input[type="number"]';
const SLIDER_SELECTOR = 'input[type="range"]';
const PARTICLE_SELECTOR = '[data-cursor="particle"]';
const INTERACTIVE_SELECTOR =
  'a, button, [role="button"], select, summary, label[for], input[type="checkbox"], input[type="radio"], input[type="color"], input[type="button"], input[type="submit"], input[type="reset"]';

const RING_BASE_SIZE = 28;
const RING_LERP = 0.18;
const BRACKET_LERP = 0.28;
const BRACKET_PADDING = 4;
const ROTATION_LERP = 0.24;
const SLIDER_STAR_SCALE = 1.45;
const EPSILON = 0.15;

export function CustomCursor() {
  const pathname = usePathname();
  const rootRef = useRef<HTMLDivElement>(null);
  const starRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);
  const tlRef = useRef<HTMLDivElement>(null);
  const trRef = useRef<HTMLDivElement>(null);
  const blRef = useRef<HTMLDivElement>(null);
  const brRef = useRef<HTMLDivElement>(null);
  const resetStateRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    resetStateRef.current?.();
  }, [pathname]);

  useEffect(() => {
    const root = rootRef.current;
    const star = starRef.current;
    const ring = ringRef.current;
    const tl = tlRef.current;
    const tr = trRef.current;
    const bl = blRef.current;
    const br = brRef.current;
    if (!root || !star || !ring || !tl || !tr || !bl || !br) return undefined;

    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
    if (!finePointer.matches) return undefined;

    const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let reducedMotion = reducedMotionQuery.matches;

    let rafId = 0;
    let visible = false;
    let mode: CursorMode = 'default';
    let draggingSlider = false;
    let interactiveEl: Element | null = null;
    let particleEl: HTMLElement | null = null;

    let tx = -100;
    let ty = -100;
    let rx = -100;
    let ry = -100;
    let currentRingScale = 1;
    let targetRingScale = 1;
    let starScale = 1;
    let targetStarScale = 1;
    let angle = 0;
    let targetAngle = 0;

    let bLeft = -100;
    let bTop = -100;
    let bRight = -100;
    let bBottom = -100;

    const syncDocumentAttr = () => {
      if (visible && mode !== 'native') {
        document.documentElement.dataset.customCursor = 'active';
      } else {
        delete document.documentElement.dataset.customCursor;
      }
    };

    const applyMode = (nextMode: CursorMode) => {
      const prevMode = mode;
      mode = nextMode;
      root.dataset.mode = nextMode;

      if (nextMode === 'slider') {
        targetStarScale = SLIDER_STAR_SCALE;
      } else {
        targetStarScale = 1;
      }

      if (nextMode === 'particle' && particleEl) {
        const parsed = Number(particleEl.dataset.cursorRadius);
        const diameter = Number.isFinite(parsed) && parsed > 0 ? Math.max(RING_BASE_SIZE, parsed * 2) : RING_BASE_SIZE;
        targetRingScale = diameter / RING_BASE_SIZE;
      } else {
        targetRingScale = 1;
      }

      if (nextMode === 'interactive' && prevMode !== 'interactive' && interactiveEl) {
        const rect = interactiveEl.getBoundingClientRect();
        if (bLeft < -50 || reducedMotion) {
          bLeft = rect.left - BRACKET_PADDING;
          bTop = rect.top - BRACKET_PADDING;
          bRight = rect.right + BRACKET_PADDING;
          bBottom = rect.bottom + BRACKET_PADDING;
        }
      }

      syncDocumentAttr();
    };

    const resolveTarget = (target: EventTarget | null) => {
      if (draggingSlider) {
        applyMode('slider');
        return;
      }
      if (!(target instanceof Element)) {
        interactiveEl = null;
        particleEl = null;
        applyMode('default');
        return;
      }
      if (target.closest(TEXT_INPUT_SELECTOR)) {
        interactiveEl = null;
        particleEl = null;
        applyMode('native');
        return;
      }
      if (target.closest(SLIDER_SELECTOR)) {
        interactiveEl = null;
        particleEl = null;
        applyMode('slider');
        return;
      }
      const nextInteractive = target.closest(INTERACTIVE_SELECTOR);
      if (nextInteractive) {
        interactiveEl = nextInteractive;
        particleEl = null;
        applyMode('interactive');
        return;
      }
      const nextParticle = target.closest(PARTICLE_SELECTOR);
      if (nextParticle instanceof HTMLElement) {
        interactiveEl = null;
        particleEl = nextParticle;
        applyMode('particle');
        return;
      }
      interactiveEl = null;
      particleEl = null;
      applyMode('default');
    };

    const render = () => {
      rafId = 0;

      const starFactor = reducedMotion ? 1 : ROTATION_LERP;
      angle += (targetAngle - angle) * starFactor;
      if (Math.abs(targetAngle - angle) < EPSILON) angle = targetAngle;

      starScale += (targetStarScale - starScale) * (reducedMotion ? 1 : 0.22);
      if (Math.abs(targetStarScale - starScale) < 0.01) starScale = targetStarScale;

      star.style.transform = `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0) translate(-50%, -50%) rotate(${angle.toFixed(2)}deg) scale(${starScale.toFixed(3)})`;

      const ringFactor = reducedMotion ? 1 : RING_LERP;
      rx += (tx - rx) * ringFactor;
      ry += (ty - ry) * ringFactor;
      if (Math.abs(tx - rx) < EPSILON) rx = tx;
      if (Math.abs(ty - ry) < EPSILON) ry = ty;

      currentRingScale += (targetRingScale - currentRingScale) * ringFactor;
      if (Math.abs(targetRingScale - currentRingScale) < 0.01) {
        currentRingScale = targetRingScale;
      }

      ring.style.transform = `translate3d(${rx.toFixed(1)}px, ${ry.toFixed(1)}px, 0) translate(-50%, -50%) scale(${currentRingScale.toFixed(3)})`;

      let bracketsMoving = false;
      if (mode === 'interactive' && interactiveEl && interactiveEl.isConnected) {
        const rect = interactiveEl.getBoundingClientRect();
        const tLeft = rect.left - BRACKET_PADDING;
        const tTop = rect.top - BRACKET_PADDING;
        const tRight = rect.right + BRACKET_PADDING;
        const tBottom = rect.bottom + BRACKET_PADDING;
        const bracketFactor = reducedMotion ? 1 : BRACKET_LERP;

        bLeft += (tLeft - bLeft) * bracketFactor;
        bTop += (tTop - bTop) * bracketFactor;
        bRight += (tRight - bRight) * bracketFactor;
        bBottom += (tBottom - bBottom) * bracketFactor;

        if (
          Math.abs(tLeft - bLeft) > EPSILON ||
          Math.abs(tTop - bTop) > EPSILON ||
          Math.abs(tRight - bRight) > EPSILON ||
          Math.abs(tBottom - bBottom) > EPSILON
        ) {
          bracketsMoving = true;
        } else {
          bLeft = tLeft;
          bTop = tTop;
          bRight = tRight;
          bBottom = tBottom;
        }

        tl.style.transform = `translate3d(${bLeft.toFixed(1)}px, ${bTop.toFixed(1)}px, 0)`;
        tr.style.transform = `translate3d(${bRight.toFixed(1)}px, ${bTop.toFixed(1)}px, 0) translateX(-100%)`;
        bl.style.transform = `translate3d(${bLeft.toFixed(1)}px, ${bBottom.toFixed(1)}px, 0) translateY(-100%)`;
        br.style.transform = `translate3d(${bRight.toFixed(1)}px, ${bBottom.toFixed(1)}px, 0) translate(-100%, -100%)`;
      } else if (mode === 'interactive') {
        interactiveEl = null;
        applyMode('default');
      }

      const moving =
        rx !== tx ||
        ry !== ty ||
        currentRingScale !== targetRingScale ||
        starScale !== targetStarScale ||
        angle !== targetAngle ||
        bracketsMoving;

      if (moving && visible) {
        rafId = requestAnimationFrame(render);
      }
    };

    const wake = () => {
      if (!rafId) rafId = requestAnimationFrame(render);
    };

    const hideCursor = () => {
      visible = false;
      draggingSlider = false;
      interactiveEl = null;
      particleEl = null;
      root.dataset.visible = 'false';
      applyMode('default');
      syncDocumentAttr();
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const resetState = () => {
      draggingSlider = false;
      interactiveEl = null;
      particleEl = null;
      applyMode('default');
      wake();
    };
    resetStateRef.current = resetState;

    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerType === 'touch') return;
      tx = event.clientX;
      ty = event.clientY;
      if (!visible) {
        visible = true;
        rx = tx;
        ry = ty;
        bLeft = tx - RING_BASE_SIZE / 2;
        bTop = ty - RING_BASE_SIZE / 2;
        bRight = tx + RING_BASE_SIZE / 2;
        bBottom = ty + RING_BASE_SIZE / 2;
        root.dataset.visible = 'true';
      }
      resolveTarget(event.target);
      wake();
    };

    const onPointerDown = (event: PointerEvent) => {
      if (event.pointerType === 'touch') return;
      tx = event.clientX;
      ty = event.clientY;
      if (event.target instanceof Element && event.target.closest(SLIDER_SELECTOR)) {
        draggingSlider = true;
      }
      resolveTarget(event.target);
      if (!reducedMotion && mode !== 'native') {
        targetAngle += 45;
      }
      wake();
    };

    const onPointerUp = (event: PointerEvent) => {
      if (event.pointerType === 'touch') return;
      if (draggingSlider) {
        draggingSlider = false;
        resolveTarget(event.target);
        wake();
      }
    };

    const onScroll = () => {
      if (visible && mode === 'interactive' && interactiveEl) {
        wake();
      }
    };

    const onVisibilityChange = () => {
      if (document.hidden) hideCursor();
    };

    const onReducedMotionChange = (event: MediaQueryListEvent) => {
      reducedMotion = event.matches;
      if (reducedMotion) {
        angle = 0;
        targetAngle = 0;
        rx = tx;
        ry = ty;
      }
      wake();
    };

    root.dataset.visible = 'false';
    root.dataset.mode = 'default';

    document.addEventListener('pointermove', onPointerMove, { passive: true });
    document.addEventListener('pointerdown', onPointerDown, { passive: true });
    document.addEventListener('pointerup', onPointerUp, { passive: true });
    document.addEventListener('pointercancel', onPointerUp, { passive: true });
    document.addEventListener('pointerleave', hideCursor);
    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('scroll', onScroll, { passive: true, capture: true });
    window.addEventListener('blur', hideCursor);
    reducedMotionQuery.addEventListener('change', onReducedMotionChange);

    return () => {
      resetStateRef.current = null;
      if (rafId) cancelAnimationFrame(rafId);
      delete document.documentElement.dataset.customCursor;
      document.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('pointerup', onPointerUp);
      document.removeEventListener('pointercancel', onPointerUp);
      document.removeEventListener('pointerleave', hideCursor);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('scroll', onScroll, { capture: true });
      window.removeEventListener('blur', hideCursor);
      reducedMotionQuery.removeEventListener('change', onReducedMotionChange);
    };
  }, []);

  return (
    <div ref={rootRef} className={styles.root} aria-hidden="true">
      <div ref={ringRef} className={styles.ring} />
      <div ref={tlRef} className={`${styles.bracket} ${styles.bracketTl}`} />
      <div ref={trRef} className={`${styles.bracket} ${styles.bracketTr}`} />
      <div ref={blRef} className={`${styles.bracket} ${styles.bracketBl}`} />
      <div ref={brRef} className={`${styles.bracket} ${styles.bracketBr}`} />
      <div ref={starRef} className={styles.star}>
        <svg viewBox="0 0 24 24" className={styles.starSvg} aria-hidden="true">
          <path d="M12 1L14.6 9.4L23 12L14.6 14.6L12 23L9.4 14.6L1 12L9.4 9.4Z" />
        </svg>
      </div>
    </div>
  );
}
