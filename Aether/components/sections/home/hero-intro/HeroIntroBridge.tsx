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
import styles from './HeroIntroBridge.module.css';

gsap.registerPlugin(ScrollTrigger);

export interface HeroIntroTransitionCopy {
  heading: string;
  description: string;
}

interface HeroIntroContextValue {
  isBridged: boolean;
  reducedMotion: boolean;
  exitProgressRef: RefObject<number>;
  skipToIntro: () => void;
  registerIntroAnimation: (tl: gsap.core.Timeline | null) => void;
}

const HeroIntroContext = createContext<HeroIntroContextValue | null>(null);

export function useHeroExitProgress(): RefObject<number> | null {
  return useContext(HeroIntroContext)?.exitProgressRef ?? null;
}

export function useIntroBridgeControl() {
  return useContext(HeroIntroContext);
}

interface LenisLike {
  on?: (event: string, cb: () => void) => void;
  off?: (event: string, cb: () => void) => void;
  scrollTo?: (target: number | HTMLElement, options?: { duration?: number; immediate?: boolean }) => void;
}

function getLenis(): LenisLike | undefined {
  return (window as Window & { __lenis__?: LenisLike }).__lenis__;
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
  const descriptionRef = useRef<HTMLParagraphElement>(null);
  const revealBarRef = useRef<HTMLSpanElement>(null);

  const exitProgressRef = useRef(0);
  const scrollTriggerRef = useRef<ScrollTrigger | null>(null);
  const introTimelineRef = useRef<gsap.core.Timeline | null>(null);
  const [reducedMotion, setReducedMotion] = useState(false);

  const registerIntroAnimation = useCallback((tl: gsap.core.Timeline | null) => {
    introTimelineRef.current = tl;
  }, []);

  const skipToIntro = useCallback(() => {
    const st = scrollTriggerRef.current;
    const targetY = st
      ? Math.max(0, st.end - 4)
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
    const lenis = getLenis();
    if (!lenis?.on) return undefined;
    const onLenisScroll = () => ScrollTrigger.update();
    lenis.on('scroll', onLenisScroll);
    return () => {
      lenis.off?.('scroll', onLenisScroll);
    };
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
      const description = descriptionRef.current;
      const revealBar = revealBarRef.current;
      if (!bridge || !heroSlot || !introSlot || !curtain || !heading || !description || !revealBar) {
        return;
      }

      const mm = gsap.matchMedia();

      const buildTransition = (isMobile: boolean) => {
        setReducedMotion(false);
        exitProgressRef.current = 0;

        const heroMeta = heroSlot.querySelector<HTMLElement>('[data-hero-exit="meta"]');
        const heroTitle = heroSlot.querySelector<HTMLElement>('[data-hero-exit="title"]');
        const heroSecondary = heroSlot.querySelector<HTMLElement>('[data-hero-exit="secondary"]');
        const heroDesc = heroSlot.querySelector<HTMLElement>('[data-hero-exit="description"]');
        const heroCta = heroSlot.querySelector<HTMLElement>('[data-hero-exit="cta"]');
        const heroCard = heroSlot.querySelector<HTMLElement>('[data-hero-exit="card"]');
        const heroBg = heroSlot.querySelector<HTMLElement>('[data-hero-exit="bg"]');

        const endDistance = isMobile ? '+=180%' : '+=270%';
        const swappedState = { active: false };
        const introRevealedState = { active: false };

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

        const setIntroRevealed = (revealed: boolean) => {
          if (introRevealedState.active === revealed) return;
          introRevealedState.active = revealed;
          const introTl = introTimelineRef.current;
          if (!introTl) return;
          if (revealed) introTl.play();
          else introTl.reverse();
        };

        gsap.set(heroSlot, { opacity: 1, visibility: 'visible', pointerEvents: 'auto' });
        gsap.set(introSlot, { opacity: 0, visibility: 'hidden', pointerEvents: 'none' });
        gsap.set(curtain, { clipPath: 'inset(0 0 0 100%)' });
        gsap.set(heading, { opacity: 0, y: 24, clipPath: 'inset(0 0 100% 0)' });
        gsap.set(description, { clipPath: 'inset(0 100% 0 0)' });
        gsap.set(revealBar, { scaleX: 0, transformOrigin: 'left center' });

        const tl = gsap.timeline({
          defaults: { ease: 'none' },
          scrollTrigger: {
            trigger: bridge,
            start: 'top 60px',
            end: endDistance,
            pin: true,
            pinSpacing: true,
            scrub: 0.6,
            anticipatePin: 1,
            invalidateOnRefresh: true,
            onUpdate: (self) => {
              const t = tl.time();
              const scatter = Math.min(1, Math.max(0, t / 0.9));
              exitProgressRef.current = scatter;

              // Swap hero/intro layers only while the dark curtain covers 100% of the viewport.
              if (t >= 1.24) setLayerSwap(true);
              else setLayerSwap(false);

              if (t >= 2.22 || self.progress >= 0.98) setIntroRevealed(true);
              else setIntroRevealed(false);
            },
            onLeave: () => {
              exitProgressRef.current = 1;
              setLayerSwap(true);
              setIntroRevealed(true);
            },
            onLeaveBack: () => {
              exitProgressRef.current = 0;
              setLayerSwap(false);
              setIntroRevealed(false);
            },
          },
        });

        scrollTriggerRef.current = tl.scrollTrigger ?? null;

        // 1. Hero exits (0.0 -> 1.0)
        if (heroMeta) {
          tl.to(heroMeta, { opacity: 0, y: -14, duration: 0.45, ease: 'power2.in' }, 0);
        }
        if (heroTitle) {
          tl.to(
            heroTitle,
            { opacity: 0, y: -24, clipPath: 'inset(0 0 100% 0)', duration: 0.65, ease: 'power2.in' },
            0.06,
          );
        }
        if (heroSecondary) {
          tl.to(heroSecondary, { opacity: 0, y: -22, duration: 0.6, ease: 'power2.in' }, 0.14);
        }
        if (heroDesc) {
          tl.to(heroDesc, { opacity: 0, y: -14, duration: 0.55, ease: 'power2.in' }, 0.2);
        }
        if (heroCta) {
          tl.to(heroCta, { opacity: 0, y: 12, duration: 0.45, ease: 'power2.in' }, 0.24);
        }
        if (heroCard) {
          tl.to(
            heroCard,
            { opacity: 0, x: isMobile ? 0 : 72, y: isMobile ? 36 : 0, duration: 0.72, ease: 'power2.in' },
            0.12,
          );
        }
        if (heroBg) {
          tl.to(heroBg, { opacity: 0.18, duration: 0.85, ease: 'power1.in' }, 0.15);
        }

        // 2. Dark curtain enters right-to-left over Hero (0.78 -> 1.24)
        tl.fromTo(
          curtain,
          { clipPath: 'inset(0 0 0 100%)' },
          { clipPath: 'inset(0 0 0 0%)', duration: 0.46, ease: 'power2.inOut' },
          0.78,
        );

        // 3. Interlude heading + description text block reveal (1.28 -> 2.02)
        tl.to(
          heading,
          { opacity: 1, y: 0, clipPath: 'inset(0 0 0% 0)', duration: 0.34, ease: 'power3.out' },
          1.28,
        );
        tl.to(
          revealBar,
          { scaleX: 1, transformOrigin: 'left center', duration: 0.26, ease: 'power2.inOut' },
          1.46,
        );
        tl.to(description, { clipPath: 'inset(0 0% 0 0)', duration: 0.04 }, 1.72);
        tl.to(
          revealBar,
          { scaleX: 0, transformOrigin: 'right center', duration: 0.26, ease: 'power2.inOut' },
          1.76,
        );

        // 4. Dark curtain shrinks right-to-left to reveal Introduction (2.1 -> 2.65)
        tl.to(
          heading,
          { opacity: 0, y: -16, duration: 0.22, ease: 'power2.in' },
          2.08,
        );
        tl.to(
          description,
          { opacity: 0, y: -12, duration: 0.22, ease: 'power2.in' },
          2.1,
        );
        tl.to(
          curtain,
          { clipPath: 'inset(0 100% 0 0)', duration: 0.55, ease: 'power2.inOut' },
          2.12,
        );
      };

      mm.add('(prefers-reduced-motion: reduce)', () => {
        setReducedMotion(true);
        exitProgressRef.current = 0;
        scrollTriggerRef.current = null;
        gsap.set(heroSlot, { clearProps: 'all' });
        gsap.set(introSlot, { opacity: 1, visibility: 'visible', pointerEvents: 'auto' });
        introTimelineRef.current?.progress(1);
      });

      mm.add('(min-width: 1024px) and (prefers-reduced-motion: no-preference)', () => {
        buildTransition(false);
      });

      mm.add('(max-width: 1023px) and (prefers-reduced-motion: no-preference)', () => {
        buildTransition(true);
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
      reducedMotion,
      exitProgressRef,
      skipToIntro,
      registerIntroAnimation,
    }),
    [reducedMotion, skipToIntro, registerIntroAnimation],
  );

  return (
    <HeroIntroContext.Provider value={contextValue}>
      <div
        ref={bridgeRef}
        className={reducedMotion ? `${styles.bridge} ${styles.reducedMode}` : styles.bridge}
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
            <div className={styles.headingMask}>
              <p ref={headingRef} className={styles.heading}>
                {copy.heading}
              </p>
            </div>
            <div className={styles.revealLine}>
              <p ref={descriptionRef} className={styles.description}>
                {copy.description}
              </p>
              <span ref={revealBarRef} className={styles.revealBar} aria-hidden="true" />
            </div>
          </div>
        </div>
      </div>
    </HeroIntroContext.Provider>
  );
}
