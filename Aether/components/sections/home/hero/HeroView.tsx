'use client';

import { useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import TechText from '@/components/typography/tech-text/TechText';
import SplitText from '@/components/typography/split-text/SplitText';
import { useIntroReveal } from '@/components/ui/intro/IntroGate';
import { useHeroExitProgress } from '@/components/sections/home/hero-intro/HeroIntroBridge';
import { HeroParticleIcon } from './HeroParticleIcon';
import { useParticleConfig } from './ParticleConfigProvider';
import { HeroEditorSlot, type HeroEditorCopy } from './HeroEditorSlot';
import styles from './Hero.module.css';

const Topography = dynamic(
  () => import('@/components/motion/background-topography/BgTopography'),
  { ssr: false }
);

const HERO_SHAPE_STRENGTH = 0;
const DESKTOP_QUERY = '(min-width: 1024px)';
const DEFAULT_TITLE_FONT_SIZE = 96;

export interface HeroCopy {
  index: string;
  label: string;
  titlePrimary: string;
  titleSecondary: string;
  scrollHint: string;
  customize: string;
  editor: HeroEditorCopy;
}

function splitPosterLines(text: string): [string] | [string, string] {
  const words = text.trim().split(/\s+/);
  if (words.length >= 3) {
    return [words.slice(0, 2).join(' '), words.slice(2).join(' ')];
  }
  if (words.length === 2) {
    return [words[0], words[1]];
  }
  return [words.join(' ')];
}

function computeTitleFontSize(): number {
  return Math.round(Math.min(window.innerWidth * 0.065, window.innerHeight * 0.12));
}

export function HeroView({ copy }: { copy: HeroCopy }) {
  const [topoColor, setTopoColor] = useState<string | null>(null);
  const [isDesktop, setIsDesktop] = useState(false);
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [titleFontSize, setTitleFontSize] = useState(DEFAULT_TITLE_FONT_SIZE);
  const customizeButtonRef = useRef<HTMLButtonElement>(null);
  const {
    config: particleConfig,
    updateConfig: handleParticleChange,
    resetConfig: handleParticleReset,
  } = useParticleConfig();
  const revealStarted = useIntroReveal();
  const exitProgressRef = useHeroExitProgress();

  const titleLines = splitPosterLines(copy.titlePrimary);

  useEffect(() => {
    const value = getComputedStyle(document.documentElement)
      .getPropertyValue('--color-accent-text')
      .trim();
    if (value) setTopoColor(value);
  }, []);

  useEffect(() => {
    const mq = window.matchMedia(DESKTOP_QUERY);
    const sync = () => {
      setIsDesktop(mq.matches);
      if (!mq.matches) setIsEditorOpen(false);
      setTitleFontSize(computeTitleFontSize());
    };
    const onResize = () => setTitleFontSize(computeTitleFontSize());
    sync();
    mq.addEventListener('change', sync);
    window.addEventListener('resize', onResize, { passive: true });
    return () => {
      mq.removeEventListener('change', sync);
      window.removeEventListener('resize', onResize);
    };
  }, []);

  useEffect(() => {
    if (!isEditorOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsEditorOpen(false);
        customizeButtonRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isEditorOpen]);

  return (
    <section
      className={styles.hero}
      aria-labelledby="hero-primary-heading"
    >
      {revealStarted && topoColor ? (
        <div className={styles.heroBackground} data-hero-exit="bg" aria-hidden="true">
          <Topography
            color={topoColor}
            lineCount={26}
            lineWidth={1.1}
            elevation={0.9}
            tilt={30}
            speed={0.18}
            morph={0.16}
            glow={0.42}
            fog={0.4}
            brightness={0.78}
            opacity={0.65}
            mouseInteraction={false}
            clickEffect="none"
            shape={
              HERO_SHAPE_STRENGTH > 0
                ? {
                    src: '/assets/images/hero/aether-icon.svg',
                    strength: HERO_SHAPE_STRENGTH,
                    revealSeconds: 2.8,
                  }
                : undefined
            }
          />
        </div>
      ) : null}
      <div className={styles.heroBottomFade} aria-hidden="true" />

      <div
        className={
          revealStarted ? `${styles.inner} ${styles.innerEntered}` : styles.inner
        }
      >
        <div className={styles.metaRow} data-hero-exit="meta">
          <span className={styles.metaIndex}>{copy.index}</span>
          <span className={styles.metaDivider} aria-hidden="true" />
          <span>{copy.label}</span>
        </div>

        {isDesktop ? (
          <div className={styles.customizeWrap} data-hero-exit="card">
            <button
              ref={customizeButtonRef}
              type="button"
              className={styles.customizeButton}
              aria-expanded={isEditorOpen}
              aria-controls="hero-particle-editor"
              onClick={() => setIsEditorOpen((open) => !open)}
            >
              {copy.customize}
            </button>

            {isEditorOpen ? (
              <div id="hero-particle-editor" className={styles.editorOverlay}>
                <HeroEditorSlot
                  active
                  config={particleConfig}
                  copy={copy.editor}
                  onChange={handleParticleChange}
                  onReset={handleParticleReset}
                  onClose={() => {
                    setIsEditorOpen(false);
                    customizeButtonRef.current?.focus();
                  }}
                />
              </div>
            ) : null}
          </div>
        ) : null}

        <div className={styles.iconStage}>
          <HeroParticleIcon
            active={revealStarted}
            config={particleConfig}
            exitProgressRef={exitProgressRef}
            className={styles.particleIcon}
          />
        </div>

        <h1 id="hero-primary-heading" className={styles.srHeading}>
          {copy.titlePrimary}
        </h1>

        <div className={styles.bottomLeft}>
          <div className={styles.titleBlock} data-hero-exit="title" aria-hidden="true">
            {revealStarted
              ? titleLines.map((line) => (
                  <div key={line} className={styles.titleLine}>
                    <TechText
                      text={line}
                      fontFamily="var(--font-zzz), sans-serif"
                      fontWeight={700}
                      fontSize={isDesktop ? titleFontSize : 120}
                      letterSpacing={-0.02}
                      align="left"
                      intro="metrics"
                      introDuration={1.4}
                      lineStyle="dashed"
                      reveal="letter"
                      draggable={false}
                      clickKick={false}
                      sweep
                      speed={0.55}
                      labels={false}
                      selection
                    />
                  </div>
                ))
              : null}
          </div>

          <div className={styles.taglineWrap} data-hero-exit="secondary">
            {revealStarted ? (
              <SplitText
                text={copy.titleSecondary}
                tag="h2"
                textAlign="left"
                splitType="words"
                effect="rise"
                trigger="load"
                duration={0.75}
                delay={45}
                className={styles.secondaryTitle}
              />
            ) : null}
          </div>
        </div>

        {isDesktop ? (
          <p className={styles.scrollHint} aria-hidden="true">
            {copy.scrollHint}
          </p>
        ) : null}
      </div>
    </section>
  );
}
