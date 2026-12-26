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
  staticMode: boolean;
  exitProgressRef: RefObject<number>;
  skipToIntro: () => void;
}

const HeroIntroContext = createContext<HeroIntroContextValue | null>(null);

export function useHeroExitProgress(): RefObject<number> | null {
  return useContext(HeroIntroContext)?.exitProgressRef ?? null;
}

export function useIntroBridgeControl() {
  return useContext(HeroIntroContext);
}

interface LenisLike {
  scrollTo?: (target: number | HTMLElement, options?: { duration?: number; immediate?: boolean }) => void;
}

function getLenis(): LenisLike | undefined {
  return (window as Window & { __lenis__?: LenisLike }).__lenis__;
}

export function HeroIntroBridge({
  hero,
  copy,
  locale,
}: {
  hero: ReactNode;
  copy: HeroIntroTransitionCopy;
  locale: string;
}) {
  const bridgeRef = useRef<HTMLDivElement>(null);
  const heroSlotRef = useRef<HTMLDivElement>(null);
  const curtainRef = useRef<HTMLDivElement>(null);
  const headingRef = useRef<HTMLParagraphElement>(null);
  const descriptionRef = useRef<HTMLParagraphElement>(null);
  const revealBarRef = useRef<HTMLSpanElement>(null);

  const exitProgressRef = useRef(0);
  const scrollTriggerRef = useRef<ScrollTrigger | null>(null);
  const [staticMode, setStaticMode] = useState(false);

  const skipToIntro = useCallback(() => {
    const st = scrollTriggerRef.current;
    const targetY = st
      ? Math.max(0, st.end + 2)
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

  useEffect(() => {
    let active = true;
    document.fonts?.ready.then(() => {
      if (active) ScrollTrigger.refresh();
    });
    return () => {
      active = false;
    };
  }, []);

  useGSAP(
    () => {
      const bridge = bridgeRef.current;
      const heroSlot = heroSlotRef.current;
      const curtain = curtainRef.current;
      const heading = headingRef.current;
      const description = descriptionRef.current;
      const revealBar = revealBarRef.current;
      if (!bridge || !heroSlot || !curtain || !heading || !description || !revealBar) {
        return;
      }

      const mm = gsap.matchMedia();

      const buildTransition = () => {
        setStaticMode(false);
        exitProgressRef.current = 0;

        const heroMeta = heroSlot.querySelector<HTMLElement>('[data-hero-exit="meta"]');
        const heroTitle = heroSlot.querySelector<HTMLElement>('[data-hero-exit="title"]');
        const heroSecondary = heroSlot.querySelector<HTMLElement>('[data-hero-exit="secondary"]');
        const heroDesc = heroSlot.querySelector<HTMLElement>('[data-hero-exit="description"]');
        const heroCard = heroSlot.querySelector<HTMLElement>('[data-hero-exit="card"]');
        const heroBg = heroSlot.querySelector<HTMLElement>('[data-hero-exit="bg"]');

        const heroHiddenState = { active: false };

        const setHeroHidden = (hidden: boolean) => {
          if (heroHiddenState.active === hidden) return;
          heroHiddenState.active = hidden;
          if (hidden) {
            gsap.set(heroSlot, { opacity: 0, visibility: 'hidden', pointerEvents: 'none' });
          } else {
            gsap.set(heroSlot, { opacity: 1, visibility: 'visible', pointerEvents: 'auto' });
          }
        };

        gsap.set(heroSlot, { opacity: 1, visibility: 'visible', pointerEvents: 'auto' });
        gsap.set(curtain, { clipPath: 'inset(0 0 0 100%)', visibility: 'hidden' });
        gsap.set(heading, { opacity: 0, y: 24, clipPath: 'inset(0 0 100% 0)' });
        gsap.set(description, { opacity: 1, y: 0, clipPath: 'inset(0 100% 0 0)' });
        gsap.set(revealBar, { scaleX: 0, transformOrigin: 'left center' });

        const tl = gsap.timeline({
          defaults: { ease: 'none' },
          scrollTrigger: {
            trigger: bridge,
            start: 'top 60px',
            end: '+=212%',
            pin: true,
            pinSpacing: true,
            scrub: 0.6,
            anticipatePin: 1,
            invalidateOnRefresh: true,
            refreshPriority: 1,
            onRefresh: () => {
              const t = tl.time();
              exitProgressRef.current = Math.min(1, Math.max(0, t / 0.9));
              setHeroHidden(t >= 1.24);
              const pinEnd = tl.scrollTrigger?.end ?? Infinity;
              if (window.scrollY < pinEnd) {
                gsap.set(curtain, { visibility: t >= 0.78 ? 'visible' : 'hidden' });
              }
            },
            onUpdate: () => {
              const t = tl.time();
              exitProgressRef.current = Math.min(1, Math.max(0, t / 0.9));
              setHeroHidden(t >= 1.24);
              gsap.set(curtain, { visibility: t >= 0.78 ? 'visible' : 'hidden' });
            },
            onLeave: () => {
              exitProgressRef.current = 1;
              setHeroHidden(true);
              gsap.set(curtain, { visibility: 'visible' });
            },
            onLeaveBack: () => {
              exitProgressRef.current = 0;
              setHeroHidden(false);
              gsap.set(curtain, { visibility: 'hidden', clipPath: 'inset(0 0 0 100%)' });
            },
          },
        });

        const pinSt = tl.scrollTrigger;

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
        if (heroCard) {
          tl.to(
            heroCard,
            { opacity: 0, x: 72, duration: 0.72, ease: 'power2.in' },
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

        // 3. Interlude heading + description text block reveal (1.28 -> 2.12)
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
        // Brief hold after reveal completes before curtain opens over Introduction.
        tl.to({}, { duration: 0.1 }, 2.02);

        // 4. Unpinned curtain shrinks right-to-left directly over Introduction state 01.
        const curtainTl = gsap.timeline({
          defaults: { ease: 'none' },
          scrollTrigger: {
            trigger: bridge,
            start: () => (pinSt ? pinSt.end : 0),
            end: () => (pinSt ? pinSt.end + window.innerHeight * 0.55 : window.innerHeight * 0.55),
            scrub: 0.6,
            invalidateOnRefresh: true,
            refreshPriority: 1,
            onEnter: () => {
              gsap.set(curtain, { visibility: 'visible' });
            },
            onEnterBack: () => {
              gsap.set(curtain, { visibility: 'visible' });
            },
            onLeave: () => {
              gsap.set(curtain, { visibility: 'hidden', clipPath: 'inset(0 100% 0 0)' });
            },
            onLeaveBack: () => {
              gsap.set(curtain, { clipPath: 'inset(0 0 0 0%)', visibility: 'visible' });
              gsap.set(heading, { opacity: 1, y: 0 });
              gsap.set(description, { opacity: 1, y: 0 });
            },
            onRefresh: (self) => {
              if (self.progress >= 1) {
                gsap.set(curtain, { visibility: 'hidden', clipPath: 'inset(0 100% 0 0)' });
              } else if (self.progress > 0) {
                gsap.set(curtain, { visibility: 'visible' });
              }
            },
          },
        });

        curtainTl.fromTo(
          heading,
          { opacity: 1, y: 0 },
          { opacity: 0, y: -16, duration: 0.22, ease: 'power2.in', immediateRender: false },
          0,
        );
        curtainTl.fromTo(
          description,
          { opacity: 1, y: 0 },
          { opacity: 0, y: -12, duration: 0.22, ease: 'power2.in', immediateRender: false },
          0.02,
        );
        curtainTl.fromTo(
          curtain,
          { clipPath: 'inset(0 0 0 0%)' },
          { clipPath: 'inset(0 100% 0 0)', duration: 0.55, ease: 'power2.inOut', immediateRender: false },
          0.04,
        );

        scrollTriggerRef.current = curtainTl.scrollTrigger ?? pinSt ?? null;
      };

      mm.add('(max-width: 1023px), (prefers-reduced-motion: reduce)', () => {
        setStaticMode(true);
        exitProgressRef.current = 0;
        scrollTriggerRef.current = null;
        gsap.set(heroSlot, { clearProps: 'all' });
        gsap.set(curtain, { clearProps: 'all' });
      });

      mm.add('(min-width: 1024px) and (prefers-reduced-motion: no-preference)', () => {
        buildTransition();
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
    }),
    [staticMode, skipToIntro],
  );

  return (
    <HeroIntroContext.Provider value={contextValue}>
      <div
        ref={bridgeRef}
        className={staticMode ? `${styles.bridge} ${styles.reducedMode}` : styles.bridge}
        data-locale={locale}
      >
        <div ref={heroSlotRef} className={styles.heroSlot}>
          {hero}
        </div>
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
    </HeroIntroContext.Provider>
  );
}
