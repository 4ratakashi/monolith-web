'use client';

import { useEffect, useMemo, useRef } from 'react';
import Link from 'next/link';
import { useIntroBridgeControl } from '@/components/sections/home/hero-intro/HeroIntroBridge';
import { INTRO_ASSETS } from './intro-assets';
import { IntroAudioCard } from './IntroAudioCard';
import {
  IntroPixelPortrait,
  type IntroPixelPortraitController,
} from './IntroPixelPortrait';
import type { IntroCopy, IntroLocale } from './intro-types';
import shared from '../shared/HomeSection.module.css';
import styles from './Introduction.module.css';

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
  const bridge = useIntroBridgeControl();
  const staticMode = Boolean(bridge?.staticMode);

  const eyebrowRef = useRef<HTMLDivElement>(null);
  const titleWordsRef = useRef<(HTMLSpanElement | null)[]>([]);
  const mediaRef = useRef<HTMLDivElement>(null);
  const thoughtStageRef = useRef<HTMLDivElement>(null);
  const thoughtLinesRef = useRef<(HTMLParagraphElement | null)[]>([]);
  const chatStageRef = useRef<HTMLDivElement>(null);
  const chatTrackRef = useRef<HTMLDivElement>(null);
  const bubblesRef = useRef<(HTMLDivElement | null)[]>([]);
  const ctaLeftRef = useRef<HTMLAnchorElement>(null);
  const ctaRightRef = useRef<HTMLAnchorElement>(null);
  const pixelControllerRef = useRef<IntroPixelPortraitController | null>(null);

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
    if (!bridge) return undefined;
    bridge.registerIntroElements({
      eyebrow: eyebrowRef.current,
      titleWords: titleWordsRef.current.filter(Boolean) as HTMLElement[],
      media: mediaRef.current,
      thoughtStage: thoughtStageRef.current,
      thoughtLines: thoughtLinesRef.current.filter(Boolean) as HTMLElement[],
      chatStage: chatStageRef.current,
      chatTrack: chatTrackRef.current,
      bubbles: bubblesRef.current.filter(Boolean) as HTMLElement[],
      ctaLeft: ctaLeftRef.current,
      ctaRight: ctaRightRef.current,
      pixelControllerRef,
    });
    return () => {
      bridge.registerIntroElements(null);
    };
  }, [bridge, locale]);

  return (
    <section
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
                <span
                  key={`${locale}-w-${index}`}
                  ref={(el) => {
                    titleWordsRef.current[index] = el;
                  }}
                  className={styles.titleWord}
                >
                  {word}{' '}
                </span>
              ))}
            </h2>
          </header>

          <div className={styles.storyArea}>
            <div ref={thoughtStageRef} className={styles.thoughtStage}>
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

            <div ref={chatStageRef} className={styles.chatStage}>
              <div ref={chatTrackRef} className={styles.chatTrack}>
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
            </div>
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

        <div ref={mediaRef} className={styles.rightColumn}>
          <IntroPixelPortrait
            sources={INTRO_ASSETS.portraitSources}
            alt={copy.photoAlt}
            staticMode={staticMode}
            controllerRef={pixelControllerRef}
          />
          <IntroAudioCard copy={copy.audio} locale={locale} />
        </div>
      </div>
    </section>
  );
}
