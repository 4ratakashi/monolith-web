'use client';

/**
 * Animation flow — GSAP ScrollTrigger scroll-in:
 *
 * Phase 0 — initial state (all hidden, set synchronously before paint):
 *   • headerBlock: opacity 0, y +28px
 *   • layout (the two-column grid): opacity 0, y +20px
 *   • chatColumn: opacity 0, x −24px
 *   • mediaColumn: opacity 0, x +24px
 *
 * Phase 1 — section enters viewport (trigger: top 85% of viewport):
 *   • headerBlock fades + slides up — duration 0.72s, ease power3.out
 *
 * Phase 2 — 120ms after headerBlock completes:
 *   • layout wrapper opacity 1 (instant, just reveals container)
 *   • chatColumn slides in from left — duration 0.65s, ease power3.out
 *   • mediaColumn slides in from right — duration 0.65s, delay +0.08s
 *
 * All transforms animate only opacity + translate (no width/height/filter).
 * prefers-reduced-motion: durations collapsed to 0.01s, transforms zeroed.
 */

import { useRef } from 'react';
import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import ScrollTrigger from 'gsap/ScrollTrigger';
import HalftoneReveal from '@/components/motion/halftone-reveal/HalftoneReveal';
import { useIntroBridgeControl } from '@/components/sections/home/hero-intro/HeroIntroBridge';
import { INTRO_ASSETS } from './intro-assets';
import { IntroAudioCard } from './IntroAudioCard';
import { IntroChat } from './IntroChat';
import type { IntroCopy, IntroLocale } from './intro-types';
import shared from '../shared/HomeSection.module.css';
import styles from './Introduction.module.css';

gsap.registerPlugin(ScrollTrigger);

export function IntroductionView({
  copy,
  locale,
}: {
  copy: IntroCopy;
  locale: IntroLocale;
}) {
  const sectionRef = useRef<HTMLElement>(null);
  const headerRef = useRef<HTMLDivElement>(null);
  const layoutRef = useRef<HTMLDivElement>(null);
  const chatColRef = useRef<HTMLDivElement>(null);
  const mediaColRef = useRef<HTMLDivElement>(null);
  const bridge = useIntroBridgeControl();

  useGSAP(
    () => {
      const section = sectionRef.current;
      const header = headerRef.current;
      const layout = layoutRef.current;
      const chatCol = chatColRef.current;
      const mediaCol = mediaColRef.current;
      if (!section || !header || !layout || !chatCol || !mediaCol) return;

      const reduced =
        typeof window.matchMedia === 'function' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      const dur = reduced ? 0.01 : undefined; // collapses all durations when reduced

      // ── Set initial hidden state before paint ──────────────────────────────
      gsap.set(header, { opacity: 0, y: reduced ? 0 : 28 });
      gsap.set(layout, { opacity: 0 });
      gsap.set(chatCol, { opacity: 0, x: reduced ? 0 : -24 });
      gsap.set(mediaCol, { opacity: 0, x: reduced ? 0 : 24 });

      const useBridge = Boolean(bridge?.isBridged && !reduced);

      // ── Timeline (bridge-driven when inside HeroIntroBridge, else ScrollTrigger)
      const tl = gsap.timeline(
        useBridge
          ? { paused: true }
          : {
              scrollTrigger: {
                trigger: section,
                start: 'top 85%',
                once: true,
              },
            },
      );

      // Phase 1 — header block slides up
      tl.to(header, {
        opacity: 1,
        y: 0,
        duration: dur ?? 0.72,
        ease: 'power3.out',
      });

      // Phase 2 — columns slide in from their sides, staggered slightly
      tl.to(
        layout,
        { opacity: 1, duration: 0.01 },
        '-=0.3', // overlap — layout becomes visible mid header animation
      );

      tl.to(
        chatCol,
        {
          opacity: 1,
          x: 0,
          duration: dur ?? 0.65,
          ease: 'power3.out',
        },
        '<', // start same time as layout reveal
      );

      tl.to(
        mediaCol,
        {
          opacity: 1,
          x: 0,
          duration: dur ?? 0.65,
          ease: 'power3.out',
        },
        '<0.08', // 80ms stagger after chatCol
      );

      if (useBridge && bridge) {
        bridge.registerIntroAnimation(tl);
        return () => {
          bridge.registerIntroAnimation(null);
        };
      }

      if (reduced && bridge?.isBridged) {
        tl.progress(1);
      }
      return undefined;
    },
    { scope: sectionRef, dependencies: [bridge?.isBridged, locale], revertOnUpdate: true },
  );

  return (
    <section
      ref={sectionRef}
      id="introduction"
      className={`${shared.section} ${styles.section}`}
      aria-labelledby="introduction-heading"
    >
      <div className={shared.inner}>
        {/* Header block — animates first */}
        <div ref={headerRef} className={styles.headerBlock}>
          <div className={shared.eyebrow}>
            <span className={shared.eyebrowIndex}>{copy.index}</span>
            <span className={shared.eyebrowLine} aria-hidden="true" />
            <span>{copy.label}</span>
          </div>
          <h2 id="introduction-heading" className={styles.header}>
            {copy.header}
          </h2>
        </div>

        {/* Two-column layout — animates second */}
        <div ref={layoutRef} className={styles.layout}>
          {/* Chat column — slides in from left */}
          <div ref={chatColRef}>
            <IntroChat copy={copy} />
          </div>

          {/* Media column — slides in from right */}
          <div ref={mediaColRef} className={styles.mediaColumn}>
            <div className={styles.photoFrame}>
              {INTRO_ASSETS.portraitReady ? (
                <HalftoneReveal
                  src={INTRO_ASSETS.portraitSrc}
                  fit="cover"
                  mode="mono"
                  className={styles.halftone}
                  style={{ width: '100%', height: '100%' }}
                />
              ) : (
                <div
                  className={styles.photoPending}
                  role="img"
                  aria-label={copy.photoAlt}
                >
                  <span>{copy.photoPending}</span>
                </div>
              )}
            </div>

            <IntroAudioCard copy={copy.audio} />
          </div>
        </div>
      </div>
    </section>
  );
}
