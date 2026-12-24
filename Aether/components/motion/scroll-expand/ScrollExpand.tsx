'use client';

import { forwardRef, useCallback, useImperativeHandle, useRef } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import styles from './ScrollExpand.module.css';

const clamp = (v: number, min: number, max: number): number =>
  v < min ? min : v > max ? max : v;

const smoothstep = (edge0: number, edge1: number, x: number): number => {
  const t = clamp((x - edge0) / (edge1 - edge0 || 1e-6), 0, 1);
  return t * t * (3 - 2 * t);
};

export interface ScrollExpandHandle {
  /**
   * Terapkan progres scroll 0..1 secara langsung tanpa RAF loop internal.
   * Dipanggil dari timeline GSAP/ScrollTrigger induk (Lenis + gsap.ticker).
   */
  applyProgress: (progress: number) => void;
}

export interface ScrollExpandProps {
  src: string;
  alt: string;
  title?: string;
  eyebrow?: string;
  scrollHint?: string;
  startWidth?: number;
  startHeight?: number;
  startRadius?: number;
  endRadius?: number;
  mediaZoom?: number;
  overlayScrim?: number;
  staticMode?: boolean;
  onMediaLoad?: () => void;
  children?: ReactNode;
  className?: string;
  style?: CSSProperties;
}

export const ScrollExpand = forwardRef<ScrollExpandHandle, ScrollExpandProps>(
  function ScrollExpand(
    {
      src,
      alt,
      title,
      eyebrow,
      scrollHint,
      startWidth = 34,
      startHeight = 46,
      startRadius = 6,
      endRadius = 0,
      mediaZoom = 1.28,
      overlayScrim = 0.62,
      staticMode = false,
      onMediaLoad,
      children,
      className = '',
      style,
    },
    ref,
  ) {
    const frameRef = useRef<HTMLDivElement | null>(null);
    const mediaRef = useRef<HTMLImageElement | null>(null);
    const scrimRef = useRef<HTMLDivElement | null>(null);
    const titleWrapRef = useRef<HTMLDivElement | null>(null);
    const titleRef = useRef<HTMLParagraphElement | null>(null);
    const overlayRef = useRef<HTMLDivElement | null>(null);
    const hintRef = useRef<HTMLDivElement | null>(null);

    const applyProgress = useCallback(
      (rawProgress: number) => {
        const frame = frameRef.current;
        const media = mediaRef.current;
        if (!frame || !media) return;

        const p = clamp(rawProgress, 0, 1);
        const e = smoothstep(0, 1, p);

        const w = startWidth + (100 - startWidth) * e;
        const h = startHeight + (100 - startHeight) * e;
        const ix = Math.max(0, (100 - w) / 2);
        const iy = Math.max(0, (100 - h) / 2);
        const r = startRadius + (endRadius - startRadius) * e;

        frame.style.clipPath = `inset(${iy}% ${ix}% ${iy}% ${ix}% round ${r}px)`;
        media.style.transform = `scale(${mediaZoom + (1 - mediaZoom) * e})`;

        if (scrimRef.current) {
          scrimRef.current.style.opacity = `${overlayScrim * e}`;
        }

        if (titleWrapRef.current) {
          const lift = smoothstep(0.68, 1, p);
          titleWrapRef.current.style.opacity = `${1 - lift}`;
          titleWrapRef.current.style.transform = `translate3d(0, ${-36 * lift}px, 0)`;
        }

        if (titleRef.current) {
          const stretch = smoothstep(0.1, 0.85, p);
          titleRef.current.style.transform = `scale(${1 + 0.08 * stretch}, ${1 + 0.02 * stretch})`;
        }

        if (hintRef.current) {
          const gone = smoothstep(0, 0.2, p);
          hintRef.current.style.opacity = `${1 - gone}`;
          hintRef.current.style.transform = `translate3d(0, ${10 * gone}px, 0)`;
        }

        if (overlayRef.current) {
          const inn = smoothstep(0.65, 1, p);
          overlayRef.current.style.opacity = `${inn}`;
          overlayRef.current.style.transform = `translate3d(0, ${18 * (1 - inn)}px, 0)`;
        }
      },
      [endRadius, mediaZoom, overlayScrim, startHeight, startRadius, startWidth],
    );

    useImperativeHandle(ref, () => ({ applyProgress }), [applyProgress]);

    return (
      <div
        className={`${styles.root} ${staticMode ? styles.staticMode : ''} ${className}`.trim()}
        style={style}
      >
        <div ref={frameRef} className={styles.frame}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            ref={mediaRef}
            className={styles.media}
            src={src}
            alt={alt}
            draggable={false}
            onLoad={onMediaLoad}
            onError={onMediaLoad}
          />
          <div ref={scrimRef} className={styles.scrim} />
          {children ? (
            <div ref={overlayRef} className={styles.overlay}>
              {children}
            </div>
          ) : null}
        </div>

        {title || eyebrow ? (
          <div ref={titleWrapRef} className={styles.titleWrap} aria-hidden="true">
            {eyebrow ? <span className="label-mono">{eyebrow}</span> : null}
            {title ? (
              <p ref={titleRef} className={styles.title}>
                {title}
              </p>
            ) : null}
          </div>
        ) : null}

        {scrollHint ? (
          <div ref={hintRef} className={styles.hint} aria-hidden="true">
            {scrollHint}
          </div>
        ) : null}
      </div>
    );
  },
);

export default ScrollExpand;
