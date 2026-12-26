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
const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';
const DEFAULT_TITLE_FONT_SIZE = 88;
const GRID_ANIM_TOTAL_MS = 1240;

type GridAnimState = 'idle' | 'pending' | 'playing' | 'done';

export interface HeroCopy {
  index: string;
  label: string;
  titlePrimary: string;
  titleSecondary: string;
  supportingCopy: string;
  scrollHint: string;
  customize: string;
  disciplines: string[];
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

function computeTitleFontSize(desktop: boolean): number {
  if (!desktop) {
    return Math.round(Math.min(window.innerWidth * 0.135, 72));
  }
  const colWidth = window.innerWidth * (8 / 12) - 48;
  return Math.round(Math.min(colWidth * 0.135, window.innerHeight * 0.105, 120));
}

export function HeroView({ copy }: { copy: HeroCopy }) {
  const [topoColor, setTopoColor] = useState<string | null>(null);
  const [isDesktop, setIsDesktop] = useState(false);
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [titleFontSize, setTitleFontSize] = useState(DEFAULT_TITLE_FONT_SIZE);
  const [gridAnim, setGridAnim] = useState<GridAnimState>('idle');

  const customizeButtonRef = useRef<HTMLButtonElement>(null);
  const hasPlayedRef = useRef(false);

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
      setTitleFontSize(computeTitleFontSize(mq.matches));
    };
    const onResize = () => setTitleFontSize(computeTitleFontSize(mq.matches));
    sync();
    mq.addEventListener('change', sync);
    window.addEventListener('resize', onResize, { passive: true });
    return () => {
      mq.removeEventListener('change', sync);
      window.removeEventListener('resize', onResize);
    };
  }, []);

  // JS applies the hidden state so content stays visible by default (SSR & reduced-motion).
  useEffect(() => {
    if (hasPlayedRef.current) return;
    const prefersReduced =
      typeof window.matchMedia === 'function' &&
      window.matchMedia(REDUCED_MOTION_QUERY).matches;
    if (prefersReduced) {
      setGridAnim('done');
      hasPlayedRef.current = true;
      return;
    }

    if (!revealStarted) {
      setGridAnim('pending');
      return;
    }

    hasPlayedRef.current = true;
    setGridAnim('playing');
    const timer = window.setTimeout(() => {
      setGridAnim('done');
    }, GRID_ANIM_TOTAL_MS);
    return () => window.clearTimeout(timer);
  }, [revealStarted]);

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
        className={styles.inner}
        data-grid-anim={gridAnim === 'idle' ? undefined : gridAnim}
      >
        {/* Row 1 Left (col 1-4): Eyebrow */}
        <div className={styles.cellMeta}>
          <div className={styles.cellContent} data-hero-exit="meta">
            <div className={styles.metaRow}>
              <span className={styles.metaIndex}>{copy.index}</span>
              <span className={styles.metaDivider} aria-hidden="true" />
              <span>{copy.label}</span>
            </div>
          </div>
          <span className={`${styles.lineV} ${styles.lineVEnd}`} aria-hidden="true" />
          <span className={`${styles.lineH} ${styles.lineHBottom}`} aria-hidden="true" />
        </div>

        {/* Row 1 Right (col 5-12): Customize button + overlay panel */}
        {isDesktop ? (
          <div className={styles.cellCustomize}>
            <div className={styles.cellContent}>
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
            </div>
            <span className={`${styles.lineH} ${styles.lineHBottom}`} aria-hidden="true" />
          </div>
        ) : null}

        {/* Row 2 Left (col 1-4): Disciplines list (plain labels, bottom aligned) */}
        <div className={styles.cellDisciplines}>
          <div className={styles.cellContent}>
            <ul className={styles.disciplinesList}>
              {copy.disciplines.map((item) => (
                <li key={item} className={styles.disciplineItem}>
                  {item}
                </li>
              ))}
            </ul>
          </div>
          <span className={`${styles.lineV} ${styles.lineVEnd}`} aria-hidden="true" />
          <span className={`${styles.lineH} ${styles.lineHBottom}`} aria-hidden="true" />
        </div>

        {/* Row 2 Right (col 5-12): Particle icon */}
        <div className={styles.cellIcon}>
          <div className={`${styles.cellContent} ${styles.iconContent}`}>
            <HeroParticleIcon
              active={revealStarted}
              config={particleConfig}
              exitProgressRef={exitProgressRef}
              className={styles.particleIcon}
            />
          </div>
          <span className={`${styles.lineH} ${styles.lineHBottom}`} aria-hidden="true" />
        </div>

        {/* Row 3 Left (col 1-8): Title */}
        <div className={styles.cellTitle}>
          <h1 id="hero-primary-heading" className={styles.srHeading}>
            {copy.titlePrimary}
          </h1>
          <div className={`${styles.cellContent} ${styles.titleContent}`}>
            <div className={styles.titleViewport}>
              <div className={styles.titleBlock} data-hero-exit="title" aria-hidden="true">
                {revealStarted
                  ? titleLines.map((line) => (
                      <div key={line} className={styles.titleLine}>
                        <TechText
                          text={line}
                          fontFamily="var(--font-zzz), sans-serif"
                          fontWeight={700}
                          fontSize={titleFontSize}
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
            </div>
          </div>
          <span className={`${styles.lineV} ${styles.lineVEnd}`} aria-hidden="true" />
          <span className={`${styles.lineH} ${styles.lineHBottom}`} aria-hidden="true" />
        </div>

        {/* Row 3 Right (col 9-12): Tagline (top) + Scroll (bottom), split by 1 hairline */}
        <div className={styles.cellSide}>
          <div className={styles.cellTagline}>
            <div className={styles.cellContent}>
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
                ) : (
                  <h2 className={styles.secondaryTitle}>{copy.titleSecondary}</h2>
                )}
                <p className={styles.supportingCopy}>{copy.supportingCopy}</p>
              </div>
            </div>
            <span className={`${styles.lineH} ${styles.lineHBottom}`} aria-hidden="true" />
          </div>

          {isDesktop ? (
            <div className={styles.cellScroll}>
              <div className={styles.cellContent}>
                <p className={styles.scrollHint} aria-hidden="true">
                  {copy.scrollHint}
                </p>
              </div>
              <span className={`${styles.lineH} ${styles.lineHBottom}`} aria-hidden="true" />
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}
