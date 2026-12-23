'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from 'react';
import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import ScrollTrigger from 'gsap/ScrollTrigger';
import type { IntroPixelPortraitController } from '@/components/sections/home/introduction/IntroPixelPortrait';
import styles from './HeroIntroBridge.module.css';

gsap.registerPlugin(ScrollTrigger);

export interface HeroIntroTransitionCopy {
  heading: string;
  description?: string;
}

export interface IntroTimelineElements {
  eyebrow: HTMLElement | null;
  titleWords: HTMLElement[];
  media: HTMLElement | null;
  thoughtStage: HTMLElement | null;
  thoughtLines: HTMLElement[];
  chatStage: HTMLElement | null;
  chatTrack: HTMLElement | null;
  bubbles: HTMLElement[];
  ctaLeft: HTMLElement | null;
  ctaRight: HTMLElement | null;
  pixelControllerRef: RefObject<IntroPixelPortraitController | null>;
}

interface HeroIntroContextValue {
  isBridged: boolean;
  staticMode: boolean;
  exitProgressRef: RefObject<number>;
  skipToIntro: () => void;
  registerIntroElements: (elements: IntroTimelineElements | null) => void;
}

const HeroIntroContext = createContext<HeroIntroContextValue | null>(null);

export function useHeroExitProgress(): RefObject<number> | null {
  return useContext(HeroIntroContext)?.exitProgressRef ?? null;
}

export function useIntroBridgeControl() {
  return useContext(HeroIntroContext);
}

interface LenisLike {
  scrollTo?: (
    target: number | HTMLElement,
    options?: { duration?: number; immediate?: boolean },
  ) => void;
}

function getLenis(): LenisLike | undefined {
  return (window as Window & { __lenis__?: LenisLike }).__lenis__;
}

function computeTrackShift(
  stage: HTMLElement | null,
  track: HTMLElement | null,
  bubble: HTMLElement | undefined,
): number {
  if (!stage || !track || !bubble) return 0;
  const stageH = stage.clientHeight;
  if (stageH <= 0) return 0;
  const bottom = bubble.offsetTop + bubble.offsetHeight;
  return bottom > stageH ? -(bottom - stageH) : 0;
}

export function HeroIntroBridge({
  hero,
  introduction,
  copy,
  locale,
}: {
  hero: ReactNode;
  introduction: ReactNode;
  copy: HeroIntroTransitionCopy;
  locale: string;
}) {
  const bridgeRef = useRef<HTMLDivElement>(null);
  const heroSlotRef = useRef<HTMLDivElement>(null);
  const introSlotRef = useRef<HTMLDivElement>(null);
  const curtainRef = useRef<HTMLDivElement>(null);
  const headingRef = useRef<HTMLParagraphElement>(null);
  const revealBarRef = useRef<HTMLSpanElement>(null);

  const exitProgressRef = useRef(0);
  const scrollTriggerRef = useRef<ScrollTrigger | null>(null);
  const introStartRatioRef = useRef(0);
  const introElementsRef = useRef<IntroTimelineElements | null>(null);
  const [staticMode, setStaticMode] = useState(false);

  const registerIntroElements = useCallback((elements: IntroTimelineElements | null) => {
    introElementsRef.current = elements;
  }, []);

  const skipToIntro = useCallback(() => {
    const st = scrollTriggerRef.current;
    const targetY = st
      ? Math.round(st.start + (st.end - st.start) * introStartRatioRef.current)
      : (() => {
          const el = document.getElementById('introduction');
          return el ? el.getBoundingClientRect().top + window.scrollY - 60 : 0;
        })();

    const prefersReduced =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const lenis = getLenis();

    if (lenis?.scrollTo) {
      lenis.scrollTo(targetY, prefersReduced ? { immediate: true } : { duration: 1.1 });
      return;
    }

    window.scrollTo({
      top: targetY,
      behavior: prefersReduced ? 'instant' : 'smooth',
    });
  }, []);

  useEffect(() => {
    const onClickAnchor = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;
      const anchor = target?.closest?.('a[href="#introduction"], a[href="/#introduction"]');
      if (!anchor) return;
      event.preventDefault();
      skipToIntro();
    };
    document.addEventListener('click', onClickAnchor);
    return () => document.removeEventListener('click', onClickAnchor);
  }, [skipToIntro]);

  useGSAP(
    () => {
      const bridge = bridgeRef.current;
      const heroSlot = heroSlotRef.current;
      const introSlot = introSlotRef.current;
      const curtain = curtainRef.current;
      const heading = headingRef.current;
      const revealBar = revealBarRef.current;
      if (!bridge || !heroSlot || !introSlot || !curtain || !heading || !revealBar) {
        return;
      }

      const mm = gsap.matchMedia();

      const clearStaticIntro = () => {
        const els = introElementsRef.current;
        if (!els) return;
        const targets = [
          els.eyebrow,
          els.media,
          els.thoughtStage,
          els.chatStage,
          els.chatTrack,
          els.ctaLeft,
          els.ctaRight,
          ...els.titleWords,
          ...els.thoughtLines,
          ...els.bubbles,
        ].filter(Boolean) as HTMLElement[];
        if (targets.length) gsap.set(targets, { clearProps: 'all' });
        els.pixelControllerRef.current?.setProgress(1);
      };

      const buildMasterTimeline = () => {
        setStaticMode(false);
        exitProgressRef.current = 0;

        const heroMeta = heroSlot.querySelector<HTMLElement>('[data-hero-exit="meta"]');
        const heroTitle = heroSlot.querySelector<HTMLElement>('[data-hero-exit="title"]');
        const heroSecondary = heroSlot.querySelector<HTMLElement>('[data-hero-exit="secondary"]');
        const heroDesc = heroSlot.querySelector<HTMLElement>('[data-hero-exit="description"]');
        const heroCta = heroSlot.querySelector<HTMLElement>('[data-hero-exit="cta"]');
        const heroCard = heroSlot.querySelector<HTMLElement>('[data-hero-exit="card"]');
        const heroBg = heroSlot.querySelector<HTMLElement>('[data-hero-exit="bg"]');
        const intro = introElementsRef.current;

        const swappedState = { active: false };
        const setLayerSwap = (showIntro: boolean) => {
          if (swappedState.active === showIntro) return;
          swappedState.active = showIntro;
          if (showIntro) {
            gsap.set(heroSlot, { opacity: 0, visibility: 'hidden', pointerEvents: 'none' });
            gsap.set(introSlot, { opacity: 1, visibility: 'visible', pointerEvents: 'auto' });
          } else {
            gsap.set(heroSlot, { opacity: 1, visibility: 'visible', pointerEvents: 'auto' });
            gsap.set(introSlot, { opacity: 0, visibility: 'hidden', pointerEvents: 'none' });
          }
        };

        // Initial states
        gsap.set(heroSlot, { opacity: 1, visibility: 'visible', pointerEvents: 'auto' });
        gsap.set(introSlot, { opacity: 0, visibility: 'hidden', pointerEvents: 'none' });
        gsap.set(curtain, { clipPath: 'inset(0 0 0 100%)' });
        gsap.set(heading, { opacity: 0, clipPath: 'inset(0 100% 0 0)' });
        gsap.set(revealBar, { scaleX: 0, transformOrigin: 'left center' });

        if (intro) {
          if (intro.eyebrow) gsap.set(intro.eyebrow, { opacity: 0, y: 16 });
          if (intro.titleWords.length) gsap.set(intro.titleWords, { opacity: 0, y: 24 });
          if (intro.media) gsap.set(intro.media, { opacity: 0, x: 32 });
          if (intro.thoughtStage) gsap.set(intro.thoughtStage, { opacity: 1 });
          if (intro.thoughtLines.length) gsap.set(intro.thoughtLines, { opacity: 0, y: 20 });
          if (intro.chatStage) gsap.set(intro.chatStage, { opacity: 1 });
          if (intro.chatTrack) gsap.set(intro.chatTrack, { y: 0 });
          intro.bubbles.forEach((bubble, index) => {
            const isUser = index > 0 && index % 2 === 1;
            gsap.set(bubble, { opacity: 0, x: isUser ? 44 : -44 });
          });
          if (intro.ctaLeft) gsap.set(intro.ctaLeft, { opacity: 0, x: -36 });
          if (intro.ctaRight) gsap.set(intro.ctaRight, { opacity: 0, x: 36 });
          intro.pixelControllerRef.current?.setProgress(0);
        }

        const tl = gsap.timeline({
          defaults: { ease: 'none' },
          scrollTrigger: {
            trigger: bridge,
            start: 'top 60px',
            end: '+=560%',
            pin: true,
            pinSpacing: true,
            scrub: 0.5,
            anticipatePin: 1,
            invalidateOnRefresh: true,
            onUpdate: () => {
              const t = tl.time();
              const curtainInEnd = tl.labels.curtainInEnd ?? 1.15;
              const introStart = tl.labels.introStart ?? 2.55;

              exitProgressRef.current = Math.min(1, Math.max(0, t / 0.9));
              setLayerSwap(t >= curtainInEnd);

              // Pixel shatter runs strictly inside 45%–80% of the intro timeline (introStart + 4.5 -> + 8.0)
              const pixelRaw = (t - (introStart + 4.5)) / 3.5;
              const pixelProgress = Math.min(1, Math.max(0, pixelRaw));
              introElementsRef.current?.pixelControllerRef.current?.setProgress(pixelProgress);
            },
            onLeave: () => {
              exitProgressRef.current = 1;
              setLayerSwap(true);
              introElementsRef.current?.pixelControllerRef.current?.setProgress(1);
            },
            onLeaveBack: () => {
              exitProgressRef.current = 0;
              setLayerSwap(false);
              introElementsRef.current?.pixelControllerRef.current?.setProgress(0);
            },
          },
        });

        scrollTriggerRef.current = tl.scrollTrigger ?? null;

        // ── 1. Hero exit (0.00 → 0.90) ────────────────────────────────────────
        tl.addLabel('heroExit', 0);
        if (heroMeta) {
          tl.to(heroMeta, { opacity: 0, y: -14, duration: 0.42, ease: 'power2.in' }, 'heroExit');
        }
        if (heroTitle) {
          tl.to(
            heroTitle,
            { opacity: 0, y: -24, clipPath: 'inset(0 0 100% 0)', duration: 0.6, ease: 'power2.in' },
            'heroExit+=0.06',
          );
        }
        if (heroSecondary) {
          tl.to(heroSecondary, { opacity: 0, y: -20, duration: 0.56, ease: 'power2.in' }, 'heroExit+=0.12');
        }
        if (heroDesc) {
          tl.to(heroDesc, { opacity: 0, y: -14, duration: 0.5, ease: 'power2.in' }, 'heroExit+=0.18');
        }
        if (heroCta) {
          tl.to(heroCta, { opacity: 0, y: 12, duration: 0.42, ease: 'power2.in' }, 'heroExit+=0.22');
        }
        if (heroCard) {
          tl.to(heroCard, { opacity: 0, x: 80, duration: 0.68, ease: 'power2.in' }, 'heroExit+=0.1');
        }
        if (heroBg) {
          tl.to(heroBg, { opacity: 0.14, duration: 0.78, ease: 'power1.in' }, 'heroExit+=0.12');
        }

        // ── 2. Dark curtain enters right → left until full (0.70 → 1.15) ──────
        tl.addLabel('curtainIn', 0.7);
        tl.fromTo(
          curtain,
          { clipPath: 'inset(0 0 0 100%)' },
          { clipPath: 'inset(0 0 0 0%)', duration: 0.45, ease: 'power2.inOut' },
          'curtainIn',
        );
        tl.addLabel('curtainInEnd', 1.15);

        // ── 3. Opening text revealed via sliding color block (1.20 → 2.00) ────
        tl.addLabel('interludeReveal', 1.2);
        tl.to(
          revealBar,
          { scaleX: 1, transformOrigin: 'left center', duration: 0.28, ease: 'power2.inOut' },
          'interludeReveal',
        );
        tl.to(
          heading,
          { opacity: 1, clipPath: 'inset(0 0% 0 0)', duration: 0.02 },
          'interludeReveal+=0.28',
        );
        tl.to(
          revealBar,
          { scaleX: 0, transformOrigin: 'right center', duration: 0.28, ease: 'power2.inOut' },
          'interludeReveal+=0.30',
        );
        tl.to(heading, { opacity: 0, duration: 0.18, ease: 'power2.in' }, 'interludeReveal+=0.68');

        // ── 4. Curtain shrinks right → left to expose Intro (2.05 → 2.55) ─────
        tl.addLabel('curtainOut', 2.05);
        tl.to(
          curtain,
          { clipPath: 'inset(0 100% 0 0)', duration: 0.5, ease: 'power2.inOut' },
          'curtainOut',
        );

        // ── 5. Intro sequence (0–100% = 10.0 units, strictly after curtainOut) ─
        const introStart = 2.55;
        tl.addLabel('introStart', introStart);

        if (intro) {
          // 0–10% (0.0 → 1.0): label 02 + title words + portrait enter
          if (intro.eyebrow) {
            tl.to(intro.eyebrow, { opacity: 1, y: 0, duration: 0.45, ease: 'power3.out' }, introStart);
          }
          if (intro.titleWords.length) {
            const wordStagger = Math.min(0.1, 0.55 / Math.max(1, intro.titleWords.length));
            tl.to(
              intro.titleWords,
              {
                opacity: 1,
                y: 0,
                duration: 0.4,
                stagger: wordStagger,
                ease: 'power3.out',
              },
              introStart + 0.12,
            );
          }
          if (intro.media) {
            tl.to(intro.media, { opacity: 1, x: 0, duration: 0.85, ease: 'power3.out' }, introStart + 0.15);
          }

          // 10–25% (1.0 → 2.5): thought lines one by one, then fade out
          if (intro.thoughtLines.length) {
            const thoughtCount = intro.thoughtLines.length;
            const slotDuration = 1.35 / thoughtCount;
            intro.thoughtLines.forEach((line, idx) => {
              const startAt = introStart + 1.0 + idx * slotDuration;
              tl.to(
                line,
                { opacity: 1, y: 0, duration: slotDuration * 0.42, ease: 'power2.out' },
                startAt,
              );
              if (idx < thoughtCount - 1) {
                tl.to(
                  line,
                  { opacity: 0.25, y: -8, duration: slotDuration * 0.35, ease: 'power1.out' },
                  startAt + slotDuration * 0.65,
                );
              }
            });
          }
          if (intro.thoughtStage) {
            tl.to(
              intro.thoughtStage,
              { opacity: 0, y: -12, duration: 0.25, ease: 'power2.in' },
              introStart + 2.25,
            );
          }

          // 25–35% (2.5 → 3.5): AI greeting bubble (left → right)
          const greeting = intro.bubbles[0];
          if (greeting) {
            tl.to(
              greeting,
              { opacity: 1, x: 0, duration: 0.72, ease: 'power3.out' },
              introStart + 2.5,
            );
          }

          // 35–80% (3.5 → 8.0): 3 Q&A pairs alternating, old bubbles push up via transform
          const qaBubbles = intro.bubbles.slice(1);
          if (qaBubbles.length) {
            const step = 4.5 / qaBubbles.length;
            qaBubbles.forEach((bubble, idx) => {
              const startAt = introStart + 3.5 + idx * step;
              tl.to(
                bubble,
                { opacity: 1, x: 0, duration: step * 0.62, ease: 'power3.out' },
                startAt,
              );
              if (intro.chatTrack && intro.chatStage) {
                tl.to(
                  intro.chatTrack,
                  {
                    y: () => computeTrackShift(intro.chatStage, intro.chatTrack, bubble),
                    duration: step * 0.55,
                    ease: 'power2.out',
                  },
                  startAt,
                );
              }
            });
          }

          // 80–90% (8.0 → 9.0): pixel shatter completes (handled in onUpdate), conversation dims
          if (intro.chatStage) {
            tl.to(
              intro.chatStage,
              { opacity: 0.42, duration: 0.9, ease: 'power1.out' },
              introStart + 8.0,
            );
          }

          // 90–100% (9.0 → 10.0): CTAs enter from sides, then hold briefly before unpin
          if (intro.ctaLeft) {
            tl.to(
              intro.ctaLeft,
              { opacity: 1, x: 0, duration: 0.55, ease: 'power3.out' },
              introStart + 9.0,
            );
          }
          if (intro.ctaRight) {
            tl.to(
              intro.ctaRight,
              { opacity: 1, x: 0, duration: 0.55, ease: 'power3.out' },
              introStart + 9.0,
            );
          }
        }

        // Hold marker so timeline always finishes cleanly at introStart + 10.0
        tl.addLabel('introEnd', introStart + 10.0);
        tl.to({}, { duration: 0.001 }, introStart + 10.0);

        introStartRatioRef.current = tl.duration() > 0 ? introStart / tl.duration() : 0;
        ScrollTrigger.refresh();
      };

      mm.add('(prefers-reduced-motion: reduce), (max-width: 1023px)', () => {
        setStaticMode(true);
        exitProgressRef.current = 0;
        scrollTriggerRef.current = null;
        introStartRatioRef.current = 0;
        gsap.set(heroSlot, { clearProps: 'all' });
        gsap.set(introSlot, { clearProps: 'all' });
        gsap.set(curtain, { clearProps: 'all' });
        clearStaticIntro();
      });

      mm.add('(min-width: 1024px) and (prefers-reduced-motion: no-preference)', () => {
        buildMasterTimeline();
      });

      if (window.location.hash === '#introduction') {
        requestAnimationFrame(() => skipToIntro());
      }

      return () => {
        scrollTriggerRef.current = null;
        exitProgressRef.current = 0;
        mm.revert();
      };
    },
    { scope: bridgeRef, dependencies: [locale], revertOnUpdate: true },
  );

  const contextValue = useMemo<HeroIntroContextValue>(
    () => ({
      isBridged: true,
      staticMode,
      exitProgressRef,
      skipToIntro,
      registerIntroElements,
    }),
    [staticMode, skipToIntro, registerIntroElements],
  );

  return (
    <HeroIntroContext.Provider value={contextValue}>
      <div
        ref={bridgeRef}
        className={staticMode ? `${styles.bridge} ${styles.staticMode}` : styles.bridge}
        data-locale={locale}
      >
        <div ref={heroSlotRef} className={styles.heroSlot}>
          {hero}
        </div>

        <div ref={introSlotRef} className={styles.introSlot}>
          {introduction}
        </div>

        <div ref={curtainRef} className={styles.curtain} aria-hidden="true">
          <div className={styles.curtainInner}>
            <div className={styles.revealLine}>
              <p ref={headingRef} className={styles.heading}>
                {copy.heading}
              </p>
              <span ref={revealBarRef} className={styles.revealBar} aria-hidden="true" />
            </div>
          </div>
        </div>
      </div>
    </HeroIntroContext.Provider>
  );
}
