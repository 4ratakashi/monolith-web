'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import ScrollTrigger from 'gsap/ScrollTrigger';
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
  const eyebrowRef = useRef<HTMLDivElement>(null);
  const titleWordsRef = useRef<(HTMLSpanElement | null)[]>([]);
  const thoughtLinesRef = useRef<(HTMLParagraphElement | null)[]>([]);
  const bubblesRef = useRef<(HTMLDivElement | null)[]>([]);
  const ctaLeftRef = useRef<HTMLAnchorElement>(null);
  const ctaRightRef = useRef<HTMLAnchorElement>(null);
  const pixelControllerRef = useRef<IntroPixelPortraitController | null>(null);
  const [staticMode, setStaticMode] = useState(false);

  const words = useMemo(() => copy.header.split(/\s+/).filter(Boolean), [copy.header]);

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
      if (!section) return;

      const mm = gsap.matchMedia();

      mm.add('(max-width: 1023px), (prefers-reduced-motion: reduce)', () => {
        setStaticMode(true);
        pixelControllerRef.current?.setProgress(1);
      });

      mm.add('(min-width: 1024px) and (prefers-reduced-motion: no-preference)', () => {
        setStaticMode(false);

        const eyebrow = eyebrowRef.current;
        const titleWords = titleWordsRef.current.filter(Boolean) as HTMLElement[];
        const thoughtLines = thoughtLinesRef.current.filter(Boolean) as HTMLElement[];
        const bubbles = bubblesRef.current.filter(Boolean) as HTMLElement[];
        const ctaLeft = ctaLeftRef.current;
        const ctaRight = ctaRightRef.current;

        // 1. Header eyebrow + title words
        if (eyebrow) {
          gsap.fromTo(
            eyebrow,
            { opacity: 0, y: 18 },
            {
              opacity: 1,
              y: 0,
              ease: 'power2.out',
              scrollTrigger: {
                trigger: eyebrow,
                start: 'top 88%',
                end: 'top 64%',
                scrub: 0.4,
                invalidateOnRefresh: true,
              },
            },
          );
        }

        if (titleWords.length) {
          gsap.fromTo(
            titleWords,
            { opacity: 0, y: 24 },
            {
              opacity: 1,
              y: 0,
              stagger: 0.08,
              ease: 'power2.out',
              scrollTrigger: {
                trigger: titleWords[0],
                start: 'top 86%',
                end: 'top 56%',
                scrub: 0.4,
                invalidateOnRefresh: true,
              },
            },
          );
        }

        // 2. Thought lines: appear one by one, then fade out as pushed upward
        thoughtLines.forEach((line) => {
          const tl = gsap.timeline({
            scrollTrigger: {
              trigger: line,
              start: 'top 84%',
              end: 'top 16%',
              scrub: 0.4,
              invalidateOnRefresh: true,
            },
          });
          tl.fromTo(
            line,
            { opacity: 0, y: 28 },
            { opacity: 1, y: 0, duration: 0.3, ease: 'power2.out' },
          )
            .to(line, { opacity: 1, y: 0, duration: 0.38 })
            .to(line, { opacity: 0, y: -20, duration: 0.32, ease: 'power2.in' });
        });

        // 3. Conversation bubbles (AI left -> right, User right -> left)
        bubbles.forEach((bubble, index) => {
          const isUser = index > 0 && index % 2 === 1;
          gsap.fromTo(
            bubble,
            { opacity: 0, x: isUser ? 48 : -48 },
            {
              opacity: 1,
              x: 0,
              ease: 'power3.out',
              scrollTrigger: {
                trigger: bubble,
                start: 'top 85%',
                end: 'top 54%',
                scrub: 0.5,
                invalidateOnRefresh: true,
              },
            },
          );
        });

        // 4. End CTAs (left & right)
        if (ctaLeft) {
          gsap.fromTo(
            ctaLeft,
            { opacity: 0, x: -40 },
            {
              opacity: 1,
              x: 0,
              ease: 'power3.out',
              scrollTrigger: {
                trigger: ctaLeft,
                start: 'top 90%',
                end: 'top 66%',
                scrub: 0.45,
                invalidateOnRefresh: true,
              },
            },
          );
        }

        if (ctaRight) {
          gsap.fromTo(
            ctaRight,
            { opacity: 0, x: 40 },
            {
              opacity: 1,
              x: 0,
              ease: 'power3.out',
              scrollTrigger: {
                trigger: ctaRight,
                start: 'top 90%',
                end: 'top 66%',
                scrub: 0.45,
                invalidateOnRefresh: true,
              },
            },
          );
        }

        // 5. Sticky portrait pixel shatter scrubbed by section progress
        pixelControllerRef.current?.setProgress(0);
        ScrollTrigger.create({
          trigger: section,
          start: 'top 60px',
          end: 'bottom bottom',
          scrub: true,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            const mapped = (self.progress - 0.18) / 0.64;
            pixelControllerRef.current?.setProgress(
              Math.min(1, Math.max(0, mapped)),
            );
          },
          onLeave: () => pixelControllerRef.current?.setProgress(1),
          onLeaveBack: () => pixelControllerRef.current?.setProgress(0),
        });
      });

      return () => mm.revert();
    },
    { scope: sectionRef, dependencies: [locale], revertOnUpdate: true },
  );

  return (
    <section
      ref={sectionRef}
      id="introduction"
      className={styles.section}
      aria-labelledby="introduction-heading"
    >
      <div className={styles.inner}>
        <div className={styles.leftColumn}>
          <header className={styles.headerBlock}>
            <div ref={eyebrowRef} className={shared.eyebrow}>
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

          <div className={styles.thoughtBlock}>
            {copy.thinkingSteps.map((step, index) => (
              <p
                key={`${locale}-t-${index}`}
                ref={(el) => {
                  thoughtLinesRef.current[index] = el;
                }}
                className={styles.thoughtLine}
              >
                {step}
              </p>
            ))}
          </div>

          <div className={styles.conversation}>
            {messages.map((msg, index) => (
              <div
                key={`${locale}-${msg.id}`}
                ref={(el) => {
                  bubblesRef.current[index] = el;
                }}
                className={
                  msg.role === 'user' ? styles.messageUser : styles.messageAi
                }
              >
                <p>{msg.text}</p>
              </div>
            ))}
          </div>

          <div className={styles.ctaRow}>
            <Link
              ref={ctaLeftRef}
              href="/projects"
              className={styles.ctaPrimary}
            >
              {copy.viewProjects}
            </Link>
            <a
              ref={ctaRightRef}
              href="#oracle-preview"
              className={styles.ctaSecondary}
            >
              {copy.readOracle}
            </a>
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
            <IntroAudioCard copy={copy.audio} locale={locale} />
          </div>
        </aside>
      </div>
    </section>
  );
}
