'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import ScrollTrigger from 'gsap/ScrollTrigger';
import ThoughtLine from '@/components/typography/thought-line/ThoughtLine';
import StarBorder from '@/components/ui/star-button/StarButton';
import { INTRO_ASSETS } from './intro-assets';
import { IntroAudioCard } from './IntroAudioCard';
import {
  IntroPixelPortrait,
  type IntroPixelPortraitController,
} from './IntroPixelPortrait';
import type { IntroCopy, IntroLocale } from './intro-types';
import shared from '../shared/HomeSection.module.css';
import styles from './Introduction.module.css';

gsap.registerPlugin(ScrollTrigger);

type Message = {
  id: string;
  role: 'ai' | 'user';
  text: string;
};

export function IntroductionView({
  copy,
  locale,
}: {
  copy: IntroCopy;
  locale: IntroLocale;
}) {
  const sectionRef = useRef<HTMLElement>(null);
  const columnsRef = useRef<HTMLDivElement>(null);
  const outlineBgRef = useRef<HTMLSpanElement>(null);
  const titleWordsRef = useRef<(HTMLSpanElement | null)[]>([]);
  const dividerRefs = useRef<(HTMLDivElement | null)[]>([]);
  const thoughtSectionRef = useRef<HTMLDivElement>(null);
  const thoughtLineFillRef = useRef<HTMLSpanElement>(null);
  const thoughtItemsRef = useRef<(HTMLDivElement | null)[]>([]);
  const bubblesRef = useRef<(HTMLDivElement | null)[]>([]);
  const ctaLeftRef = useRef<HTMLDivElement>(null);
  const ctaRightRef = useRef<HTMLDivElement>(null);
  const pixelControllerRef = useRef<IntroPixelPortraitController | null>(null);
  const [staticMode, setStaticMode] = useState(false);
  const [activeThoughtIdx, setActiveThoughtIdx] = useState(-1);
  const [settledThoughtIdx, setSettledThoughtIdx] = useState(-1);

  const words = useMemo(
    () => copy.header.split(/\s+/).filter(Boolean),
    [copy.header],
  );

  const messages = useMemo<Message[]>(() => {
    const list: Message[] = [{ id: 'greeting', role: 'ai', text: copy.greeting }];
    copy.questions.forEach((pair, idx) => {
      list.push({ id: `q-${idx}`, role: 'user', text: pair.question });
      list.push({ id: `a-${idx}`, role: 'ai', text: pair.answer });
    });
    return list;
  }, [copy.greeting, copy.questions]);

  useEffect(() => {
    let active = true;
    document.fonts?.ready.then(() => {
      if (active) ScrollTrigger.refresh();
    });
    return () => {
      active = false;
    };
  }, [locale]);

  useGSAP(
    () => {
      const section = sectionRef.current;
      const columns = columnsRef.current;
      if (!section || !columns) return;

      const mm = gsap.matchMedia();

      mm.add('(max-width: 1023px), (prefers-reduced-motion: reduce)', () => {
        setStaticMode(true);
        setActiveThoughtIdx(-1);
        setSettledThoughtIdx(copy.thinkingSteps.length - 1);
        pixelControllerRef.current?.setProgress(1);
      });

      mm.add(
        '(min-width: 1024px) and (prefers-reduced-motion: no-preference)',
        () => {
          setStaticMode(false);
          setActiveThoughtIdx(0);
          setSettledThoughtIdx(-1);

          const outlineBg = outlineBgRef.current;
          const titleWords = titleWordsRef.current.filter(
            Boolean,
          ) as HTMLElement[];
          const dividers = dividerRefs.current.filter(Boolean) as HTMLElement[];
          const thoughtSection = thoughtSectionRef.current;
          const thoughtFill = thoughtLineFillRef.current;
          const thoughtItems = thoughtItemsRef.current.filter(
            Boolean,
          ) as HTMLElement[];
          const bubbles = bubblesRef.current.filter(Boolean) as HTMLElement[];
          const ctaLeft = ctaLeftRef.current;
          const ctaRight = ctaRightRef.current;

          if (outlineBg) {
            gsap.fromTo(
              outlineBg,
              { yPercent: -12 },
              {
                yPercent: 22,
                ease: 'none',
                scrollTrigger: {
                  trigger: columns,
                  start: 'top 60px',
                  end: 'bottom bottom',
                  scrub: 0.6,
                  invalidateOnRefresh: true,
                },
              },
            );
          }

          if (titleWords.length) {
            gsap.fromTo(
              titleWords,
              { y: 0, opacity: 1 },
              {
                y: -14,
                opacity: 0.85,
                stagger: 0.03,
                ease: 'none',
                scrollTrigger: {
                  trigger: columns,
                  start: 'top 60px',
                  end: 'top -26%',
                  scrub: 0.4,
                  invalidateOnRefresh: true,
                },
              },
            );
          }

          dividers.forEach((line) => {
            gsap.fromTo(
              line,
              { scaleX: 0 },
              {
                scaleX: 1,
                ease: 'power2.out',
                scrollTrigger: {
                  trigger: line,
                  start: 'top 90%',
                  end: 'top 65%',
                  scrub: 0.45,
                  invalidateOnRefresh: true,
                },
              },
            );
          });

          if (thoughtSection && thoughtItems.length > 0) {
            const totalSteps = thoughtItems.length;

            if (thoughtFill) {
              gsap.fromTo(
                thoughtFill,
                { scaleY: 0 },
                {
                  scaleY: 1,
                  ease: 'none',
                  scrollTrigger: {
                    trigger: thoughtSection,
                    start: 'top 68%',
                    end: 'bottom 46%',
                    scrub: 0.35,
                    invalidateOnRefresh: true,
                  },
                },
              );
            }

            thoughtItems.forEach((item, index) => {
              gsap.fromTo(
                item,
                {
                  opacity: index === 0 ? 1 : 0.22,
                  x: index === 0 ? 0 : -18,
                },
                {
                  opacity: 1,
                  x: 0,
                  ease: 'power2.out',
                  scrollTrigger: {
                    trigger: item,
                    start: 'top 80%',
                    end: 'top 56%',
                    scrub: 0.35,
                    invalidateOnRefresh: true,
                  },
                },
              );
            });

            ScrollTrigger.create({
              trigger: thoughtSection,
              start: 'top 68%',
              end: 'bottom 42%',
              scrub: true,
              invalidateOnRefresh: true,
              onUpdate: (self) => {
                const scaled = self.progress * totalSteps;
                const current = Math.min(totalSteps - 1, Math.floor(scaled));
                const settled =
                  self.progress >= 0.96
                    ? totalSteps - 1
                    : Math.max(-1, current - 1);
                setActiveThoughtIdx(self.progress >= 0.96 ? -1 : current);
                setSettledThoughtIdx(settled);
              },
              onLeave: () => {
                setActiveThoughtIdx(-1);
                setSettledThoughtIdx(totalSteps - 1);
              },
              onLeaveBack: () => {
                setActiveThoughtIdx(0);
                setSettledThoughtIdx(-1);
              },
            });
          }

          bubbles.forEach((bubble, index) => {
            const isUser = index > 0 && index % 2 === 1;
            gsap.fromTo(
              bubble,
              { opacity: 0, x: isUser ? 42 : -42, y: 12 },
              {
                opacity: 1,
                x: 0,
                y: 0,
                ease: 'power3.out',
                scrollTrigger: {
                  trigger: bubble,
                  start: 'top 88%',
                  end: 'top 60%',
                  scrub: 0.45,
                  invalidateOnRefresh: true,
                },
              },
            );
          });

          if (ctaLeft) {
            gsap.fromTo(
              ctaLeft,
              { opacity: 0, x: -48 },
              {
                opacity: 1,
                x: 0,
                ease: 'power3.out',
                scrollTrigger: {
                  trigger: ctaLeft,
                  start: 'top 94%',
                  end: 'top 74%',
                  scrub: 0.4,
                  invalidateOnRefresh: true,
                },
              },
            );
          }

          if (ctaRight) {
            gsap.fromTo(
              ctaRight,
              { opacity: 0, x: 48 },
              {
                opacity: 1,
                x: 0,
                ease: 'power3.out',
                scrollTrigger: {
                  trigger: ctaRight,
                  start: 'top 94%',
                  end: 'top 74%',
                  scrub: 0.4,
                  invalidateOnRefresh: true,
                },
              },
            );
          }

          pixelControllerRef.current?.setProgress(0);
          ScrollTrigger.create({
            trigger: columns,
            start: 'top 60px',
            end: 'bottom bottom',
            scrub: true,
            invalidateOnRefresh: true,
            onUpdate: (self) => {
              const mapped = (self.progress - 0.08) / 0.84;
              pixelControllerRef.current?.setProgress(
                Math.min(1, Math.max(0, mapped)),
              );
            },
            onLeave: () => pixelControllerRef.current?.setProgress(1),
            onLeaveBack: () => pixelControllerRef.current?.setProgress(0),
          });
        },
      );

      return () => mm.revert();
    },
    {
      scope: sectionRef,
      dependencies: [locale, copy.thinkingSteps.length],
      revertOnUpdate: true,
    },
  );

  return (
    <section
      ref={sectionRef}
      id="introduction"
      className={styles.section}
      aria-labelledby="introduction-heading"
    >
      <div className={styles.outlineLayer} aria-hidden="true">
        <span ref={outlineBgRef} className={styles.outlineWord}>
          {copy.outlineBg}
        </span>
      </div>

      <div ref={columnsRef} className={styles.columns}>
        <div className={styles.leftColumn}>
          <header className={styles.headerBlock}>
            <div className={shared.eyebrow}>
              <span className={shared.eyebrowIndex}>{copy.index}</span>
              <span className={shared.eyebrowLine} aria-hidden="true" />
              <span>{copy.label}</span>
            </div>
            <h2 id="introduction-heading" className={styles.header}>
              {words.map((word, index) => (
                <span key={`${locale}-w-${index}`}>
                  <span
                    ref={(el) => {
                      titleWordsRef.current[index] = el;
                    }}
                    className={styles.titleWord}
                  >
                    {word}
                  </span>
                  {index < words.length - 1 ? ' ' : null}
                </span>
              ))}
            </h2>
          </header>

          <div
            ref={(el) => {
              dividerRefs.current[0] = el;
            }}
            className={styles.hairline}
            aria-hidden="true"
          />

          <div ref={thoughtSectionRef} className={styles.thoughtRail}>
            <span className={styles.railTrack} aria-hidden="true">
              <span ref={thoughtLineFillRef} className={styles.railFill} />
            </span>

            {copy.thinkingSteps.map((step, index) => {
              const stepNumber = String(index + 1).padStart(2, '0');
              const isWorking = !staticMode && index === activeThoughtIdx;
              const isSettled = staticMode || index <= settledThoughtIdx;

              return (
                <div
                  key={`${locale}-t-${index}`}
                  ref={(el) => {
                    thoughtItemsRef.current[index] = el;
                  }}
                  className={styles.thoughtItem}
                  data-active={isWorking ? '' : undefined}
                  data-settled={isSettled ? '' : undefined}
                >
                  <span className={styles.thoughtIndex}>{stepNumber}</span>
                  <span className={styles.thoughtNode} aria-hidden="true" />
                  <div className={styles.thoughtContent}>
                    <ThoughtLine
                      label={step}
                      doneLabel={step}
                      working={isWorking}
                      glyph="sparkle"
                      color="var(--color-text-primary)"
                      glyphColor="var(--color-accent-text)"
                      fontSize={15}
                      collapsible={false}
                      collapseOnSettle={false}
                      showTimer={false}
                      shimmer={true}
                      shimmerDuration={2}
                      breathPeriod={1.8}
                      breathDepth={0.42}
                      settleDuration={320}
                      settleBlur={1.5}
                      className={styles.thoughtLineWidget}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div
            ref={(el) => {
              dividerRefs.current[1] = el;
            }}
            className={styles.hairline}
            aria-hidden="true"
          />

          <div className={styles.conversation}>
            {messages.map((msg, index) => {
              const isUser = msg.role === 'user';
              return (
                <div
                  key={`${locale}-${msg.id}`}
                  ref={(el) => {
                    bubblesRef.current[index] = el;
                  }}
                  className={
                    isUser ? styles.messageGroupUser : styles.messageGroupAi
                  }
                >
                  <span className={styles.messageLabel}>
                    {isUser ? copy.bubbleUserLabel : copy.bubbleAiLabel}
                  </span>
                  <div className={isUser ? styles.messageUser : styles.messageAi}>
                    <p>{msg.text}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <aside className={styles.rightColumn}>
          <div className={styles.stickyMedia}>
            <IntroPixelPortrait
              sources={INTRO_ASSETS.portraitSources}
              alt={copy.photoAlt}
              staticMode={staticMode}
              controllerRef={pixelControllerRef}
            />
            <div className={styles.audioBar}>
              <IntroAudioCard copy={copy.audio} locale={locale} />
            </div>
          </div>
        </aside>
      </div>

      <div
        ref={(el) => {
          dividerRefs.current[2] = el;
        }}
        className={styles.ctaDivider}
        aria-hidden="true"
      />

      <div className={styles.ctaRow}>
        <div ref={ctaLeftRef} className={styles.ctaMotionSlot}>
          <StarBorder
            as={Link}
            href="/projects"
            className={styles.ctaPrimary}
            radius={0}
            thickness={1}
            stars={2}
            glow={0.9}
            sparkle={true}
            trailLength={0.42}
            duration={3.2}
            hover="lap"
            color="var(--color-accent-text)"
            trailColor="var(--color-accent)"
            backgroundColor="var(--color-bg-surface)"
            textColor="var(--color-text-primary)"
            borderColor="var(--color-accent-soft)"
          >
            {copy.viewProjects}
          </StarBorder>
        </div>

        <div ref={ctaRightRef} className={styles.ctaMotionSlot}>
          <StarBorder
            as="a"
            href="#oracle-preview"
            className={styles.ctaSecondary}
            radius={0}
            thickness={1}
            stars={1}
            glow={0.35}
            sparkle={false}
            trailLength={0.2}
            duration={5.6}
            hover="reveal"
            theme="dark"
          >
            {copy.readOracle}
          </StarBorder>
        </div>
      </div>
    </section>
  );
}
