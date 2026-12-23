'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { Check, Loader2 } from 'lucide-react';
import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import ScrollTrigger from 'gsap/ScrollTrigger';
import ThoughtLine from '@/components/typography/thought-line/ThoughtLine';
import StarBorder from '@/components/ui/star-button/StarButton';
import { INTRO_ASSETS } from './intro-assets';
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

type ThoughtProgressState = {
  activeIdx: number;
  settledIdx: number;
};

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const easeOutCubic = (t: number) => 1 - (1 - t) ** 3;

export function IntroductionView({
  copy,
  locale,
}: {
  copy: IntroCopy;
  locale: IntroLocale;
}) {
  const sectionRef = useRef<HTMLElement>(null);
  const columnsRef = useRef<HTMLDivElement>(null);
  const rightColumnRef = useRef<HTMLElement>(null);
  const stickyMediaRef = useRef<HTMLDivElement>(null);
  const outlineBgRef = useRef<HTMLSpanElement>(null);
  const titleWordsRef = useRef<(HTMLSpanElement | null)[]>([]);
  const dividerRefs = useRef<(HTMLDivElement | null)[]>([]);
  const thoughtLineFillRef = useRef<HTMLSpanElement>(null);
  const thoughtItemsRef = useRef<(HTMLDivElement | null)[]>([]);
  const bubblesRef = useRef<(HTMLDivElement | null)[]>([]);
  const ctaLeftRef = useRef<HTMLDivElement>(null);
  const ctaRightRef = useRef<HTMLDivElement>(null);
  const pixelControllerRef = useRef<IntroPixelPortraitController | null>(null);

  const [staticMode, setStaticMode] = useState(false);
  const [thoughtState, setThoughtState] = useState<ThoughtProgressState>({
    activeIdx: -1,
    settledIdx: -1,
  });
  const thoughtStateRef = useRef<ThoughtProgressState>({
    activeIdx: -1,
    settledIdx: -1,
  });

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
      const rightColumn = rightColumnRef.current;
      const stickyMedia = stickyMediaRef.current;
      if (!section || !columns || !rightColumn || !stickyMedia) return;

      const updateThoughtState = (activeIdx: number, settledIdx: number) => {
        if (
          thoughtStateRef.current.activeIdx === activeIdx &&
          thoughtStateRef.current.settledIdx === settledIdx
        ) {
          return;
        }
        thoughtStateRef.current = { activeIdx, settledIdx };
        setThoughtState({ activeIdx, settledIdx });
      };

      const mm = gsap.matchMedia();

      mm.add('(max-width: 1023px), (prefers-reduced-motion: reduce)', () => {
        setStaticMode(true);
        updateThoughtState(-1, copy.thinkingSteps.length - 1);
        stickyMedia.style.transform = '';
        pixelControllerRef.current?.setProgress(1);
      });

      mm.add(
        '(min-width: 1024px) and (prefers-reduced-motion: no-preference)',
        () => {
          setStaticMode(false);
          updateThoughtState(-1, -1);

          const outlineBg = outlineBgRef.current;
          const titleWords = titleWordsRef.current.filter(
            Boolean,
          ) as HTMLElement[];
          const dividers = dividerRefs.current.filter(Boolean) as HTMLElement[];
          const thoughtFill = thoughtLineFillRef.current;
          const thoughtItems = thoughtItemsRef.current.filter(
            Boolean,
          ) as HTMLElement[];
          const bubbles = bubblesRef.current.filter(Boolean) as HTMLElement[];
          const ctaLeft = ctaLeftRef.current;
          const ctaRight = ctaRightRef.current;
          const totalSteps = thoughtItems.length;
          const totalBubbles = bubbles.length;

          let maxShift = 0;

          const measureShift = () => {
            maxShift = Math.max(
              0,
              rightColumn.offsetHeight - stickyMedia.offsetHeight,
            );
          };

          const getBridgeEnd = () => {
            const bridgeSt = ScrollTrigger.getAll().find(
              (t) =>
                Boolean(t.vars.pin) &&
                t.trigger instanceof Node &&
                t.trigger.contains(section),
            );
            if (bridgeSt) return bridgeSt.end;
            return section.getBoundingClientRect().top + window.scrollY - 60;
          };

          const applyProgress = (rawProgress: number) => {
            const p = clamp01(rawProgress);

            stickyMedia.style.transform = `translate3d(0, ${(p * maxShift).toFixed(2)}px, 0)`;

            const pixelP = clamp01((p - 0.08) / 0.84);
            pixelControllerRef.current?.setProgress(pixelP);

            if (outlineBg) {
              const yPct = -8 + p * 26;
              outlineBg.style.transform = `translate3d(-0.04em, ${yPct.toFixed(2)}%, 0)`;
            }

            if (titleWords.length) {
              const tP = clamp01(p / 0.2);
              const shiftY = -12 * tP;
              const op = 1 - 0.14 * tP;
              titleWords.forEach((word) => {
                word.style.transform = `translate3d(0, ${shiftY.toFixed(2)}px, 0)`;
                word.style.opacity = op.toFixed(3);
              });
            }

            if (dividers[0]) {
              const d0 = easeOutCubic(clamp01(p / 0.1));
              dividers[0].style.transform = `scaleX(${d0.toFixed(4)})`;
            }
            if (dividers[1]) {
              const d1 = easeOutCubic(clamp01((p - 0.28) / 0.12));
              dividers[1].style.transform = `scaleX(${d1.toFixed(4)})`;
            }
            if (dividers[2]) {
              const d2 = easeOutCubic(clamp01((p - 0.78) / 0.12));
              dividers[2].style.transform = `scaleX(${d2.toFixed(4)})`;
            }

            const railP = clamp01((p - 0.02) / 0.34);
            if (thoughtFill) {
              thoughtFill.style.transform = `scaleY(${railP.toFixed(4)})`;
            }

            if (totalSteps > 0) {
              const slice = 1 / totalSteps;
              thoughtItems.forEach((item, index) => {
                const startAt = Math.max(0, index * slice * 0.82);
                const localP = easeOutCubic(
                  clamp01((railP - startAt) / (slice * 1.1)),
                );
                const baseOpacity = index === 0 ? 0.85 : 0.2;
                const opacity = baseOpacity + (1 - baseOpacity) * localP;
                const offsetX = index === 0 ? 0 : -16 * (1 - localP);
                item.style.opacity = opacity.toFixed(3);
                item.style.transform = `translate3d(${offsetX.toFixed(2)}px, 0, 0)`;
              });

              if (p <= 0.015) {
                updateThoughtState(-1, -1);
              } else if (railP >= 0.96) {
                updateThoughtState(-1, totalSteps - 1);
              } else {
                const activeIdx = Math.min(
                  totalSteps - 1,
                  Math.floor(railP * totalSteps),
                );
                updateThoughtState(activeIdx, activeIdx - 1);
              }
            }

            if (totalBubbles > 0) {
              const span = 0.62 / totalBubbles;
              bubbles.forEach((bubble, index) => {
                const isUser = index > 0 && index % 2 === 1;
                const startAt = 0.24 + index * span * 0.82;
                const localP = easeOutCubic(
                  clamp01((p - startAt) / (span * 1.35)),
                );
                const offsetX = (isUser ? 44 : -44) * (1 - localP);
                const offsetY = 14 * (1 - localP);
                bubble.style.opacity = localP.toFixed(3);
                bubble.style.transform = `translate3d(${offsetX.toFixed(2)}px, ${offsetY.toFixed(2)}px, 0)`;
              });
            }

            const ctaP = easeOutCubic(clamp01((p - 0.82) / 0.16));
            if (ctaLeft) {
              ctaLeft.style.opacity = ctaP.toFixed(3);
              ctaLeft.style.transform = `translate3d(${(-48 * (1 - ctaP)).toFixed(2)}px, 0, 0)`;
            }
            if (ctaRight) {
              ctaRight.style.opacity = ctaP.toFixed(3);
              ctaRight.style.transform = `translate3d(${(48 * (1 - ctaP)).toFixed(2)}px, 0, 0)`;
            }
          };

          measureShift();
          applyProgress(0);

          const masterTrigger = ScrollTrigger.create({
            id: 'aether-intro-master',
            refreshPriority: -1,
            start: () => Math.max(0, getBridgeEnd()),
            end: () => {
              measureShift();
              const travel = Math.max(window.innerHeight * 0.9, maxShift);
              return Math.max(1, getBridgeEnd() + travel);
            },
            scrub: true,
            invalidateOnRefresh: true,
            onRefresh: (self) => {
              measureShift();
              applyProgress(self.progress);
            },
            onUpdate: (self) => {
              applyProgress(self.progress);
            },
            onLeave: () => applyProgress(1),
            onLeaveBack: () => applyProgress(0),
          });

          const ro = new ResizeObserver(() => {
            measureShift();
            applyProgress(masterTrigger.progress);
          });
          ro.observe(columns);
          ro.observe(stickyMedia);

          return () => {
            ro.disconnect();
            masterTrigger.kill();
            stickyMedia.style.transform = '';
          };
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

          <div className={styles.thoughtRail}>
            <span className={styles.railTrack} aria-hidden="true">
              <span ref={thoughtLineFillRef} className={styles.railFill} />
            </span>

            {copy.thinkingSteps.map((step, index) => {
              const stepNumber = String(index + 1).padStart(2, '0');
              const isWorking =
                !staticMode && index === thoughtState.activeIdx;
              const isSettled =
                staticMode || index <= thoughtState.settledIdx;

              const statusGlyph = isWorking ? (
                <Loader2
                  size={14}
                  strokeWidth={2}
                  className={styles.glyphSpin}
                  aria-hidden="true"
                />
              ) : isSettled ? (
                <Check
                  size={14}
                  strokeWidth={2.4}
                  className={styles.glyphDone}
                  aria-hidden="true"
                />
              ) : (
                <span className={styles.glyphPending} aria-hidden="true" />
              );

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
                      glyph={statusGlyph}
                      color="var(--color-text-primary)"
                      glyphColor={
                        isWorking || isSettled
                          ? 'var(--color-accent-text)'
                          : 'var(--color-text-muted)'
                      }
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

        <aside ref={rightColumnRef} className={styles.rightColumn}>
          <div ref={stickyMediaRef} className={styles.stickyMedia}>
            <IntroPixelPortrait
              sources={INTRO_ASSETS.portraitSources}
              alt={copy.photoAlt}
              staticMode={staticMode}
              controllerRef={pixelControllerRef}
            />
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
            glow={0.42}
            sparkle={true}
            trailLength={0.32}
            duration={3.8}
            hover="lap"
            color="var(--color-accent-text)"
            trailColor="var(--color-accent)"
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
            glow={0.28}
            sparkle={false}
            trailLength={0.18}
            duration={5.8}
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
