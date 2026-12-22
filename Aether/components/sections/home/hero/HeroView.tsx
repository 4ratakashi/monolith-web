'use client';

import { useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import TechText from '@/components/typography/tech-text/TechText';
import ScanGridButton from '@/components/ui/scan-button/ScanButton';
import SplitText from '@/components/typography/split-text/SplitText';
import { useIntroReveal } from '@/components/ui/intro/IntroGate';
import {
  useHeroExitProgress,
  useIntroBridgeControl,
} from '@/components/sections/home/hero-intro/HeroIntroBridge';
import {
  DEFAULT_PARTICLE_CONFIG,
  HeroParticleIcon,
  resolveTokenHex,
  type ParticleConfig,
} from './HeroParticleIcon';
import { HeroEditorSlot, type HeroEditorCopy } from './HeroEditorSlot';
import styles from './Hero.module.css';

const Topography = dynamic(
  () => import('@/components/motion/background-topography/BgTopography'),
  { ssr: false }
);

const HERO_SVG_SRC = '/assets/images/hero/aether-icon.svg';
const HERO_SHAPE_STRENGTH = 1.6;
const HERO_SHAPE_REVEAL_SECONDS = 2.8;
const EXPLORE_SCROLL_MS = 1600;

export interface HeroCopy {
  index: string;
  label: string;
  coord: string;
  titlePrimary: string;
  titleSecondary: string;
  description: string;
  exploreCta: string;
  editor: HeroEditorCopy;
}

export function HeroView({ copy }: { copy: HeroCopy }) {
  const [topoColor, setTopoColor] = useState<string | null>(null);
  const [shapeAnchor, setShapeAnchor] = useState<{ x: number; y: number } | null>(null);
  const [particleConfig, setParticleConfig] =
    useState<ParticleConfig>(DEFAULT_PARTICLE_CONFIG);
  const heroRef = useRef<HTMLElement>(null);
  const sceneRef = useRef<HTMLDivElement>(null);
  const revealStarted = useIntroReveal();
  const exitProgressRef = useHeroExitProgress();
  const bridge = useIntroBridgeControl();

  const handleParticleChange = (patch: Partial<ParticleConfig>) => {
    setParticleConfig((prev) => ({ ...prev, ...patch }));
  };

  const handleParticleReset = () => {
    setParticleConfig({
      ...DEFAULT_PARTICLE_CONFIG,
      customColor: resolveTokenHex('--color-text-primary'),
      gradientEnd: resolveTokenHex('--color-accent-text'),
    });
  };

  useEffect(() => {
    const value = getComputedStyle(document.documentElement)
      .getPropertyValue('--color-accent-text')
      .trim();
    if (value) setTopoColor(value);

    const primaryHex = resolveTokenHex('--color-text-primary');
    const accentHex = resolveTokenHex('--color-accent-text');
    if (primaryHex || accentHex) {
      setParticleConfig((prev) => ({
        ...prev,
        customColor: prev.customColor || primaryHex,
        gradientEnd: prev.gradientEnd || accentHex,
      }));
    }
  }, []);

  useEffect(() => {
    const measure = () => {
      const hero = heroRef.current;
      const scene = sceneRef.current;
      if (!hero || !scene) return;
      const heroRect = hero.getBoundingClientRect();
      const sceneRect = scene.getBoundingClientRect();
      if (heroRect.width <= 0 || heroRect.height <= 0) return;
      const centerX = sceneRect.left + sceneRect.width / 2;
      const centerY = sceneRect.top + sceneRect.height / 2;
      setShapeAnchor({
        x: Math.min(1, Math.max(-1, ((centerX - heroRect.left) / heroRect.width) * 2 - 1)),
        y: Math.min(1, Math.max(-1, 1 - ((centerY - heroRect.top) / heroRect.height) * 2))
      });
    };
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [revealStarted]);

  const handleExploreClick = () => {
    if (bridge?.isBridged) {
      bridge.skipToIntro();
      return;
    }
    const target = document.getElementById('introduction');
    const startY = window.scrollY;
    const endY = target
      ? target.getBoundingClientRect().top + startY
      : Math.min(startY + window.innerHeight, document.documentElement.scrollHeight - window.innerHeight);
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      window.scrollTo({ top: endY, behavior: 'instant' });
      return;
    }
    const distance = endY - startY;
    if (Math.abs(distance) < 1) return;
    const startedAt = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, (now - startedAt) / EXPLORE_SCROLL_MS);
      window.scrollTo({ top: startY + distance * t * t * t, behavior: 'instant' });
      if (t < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };

  return (
    <section
      ref={heroRef}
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
            glow={0.55}
            fog={0.4}
            brightness={0.9}
            opacity={0.9}
            mouseInteraction={false}
            clickEffect="none"
            shape={{
              src: HERO_SVG_SRC,
              strength: HERO_SHAPE_STRENGTH,
              revealSeconds: HERO_SHAPE_REVEAL_SECONDS,
            }}
            shapeAnchor={shapeAnchor}
          />
        </div>
      ) : null}
      <div className={styles.heroBottomFade} aria-hidden="true" />
      <div className={styles.heroRightFade} aria-hidden="true" />

      <div className={styles.inner}>
        <div
          className={
            revealStarted ? `${styles.panelLeft} ${styles.panelEntered}` : styles.panelLeft
          }
        >
          <div className={styles.metaRow} data-hero-exit="meta">
            <span className={styles.metaIndex}>{copy.index}</span>
            <span className={styles.metaDivider} aria-hidden="true" />
            <span>{copy.label}</span>
            <span className={styles.metaCoord}>{copy.coord}</span>
          </div>

          <h1 id="hero-primary-heading" className={styles.srHeading}>
            {copy.titlePrimary}
          </h1>

          <div className={styles.techTitleWrap} data-hero-exit="title" aria-hidden="true">
            {revealStarted ? (
              <TechText
                text={copy.titlePrimary}
                fontFamily="var(--font-zzz), sans-serif"
                fontWeight={700}
                fontSize={108}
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
            ) : null}
          </div>

          <div data-hero-exit="secondary">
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
          <div data-hero-exit="description">
            {revealStarted ? (
              <SplitText
                text={copy.description}
                tag="p"
                textAlign="left"
                splitType="words"
                effect="fade"
                trigger="load"
                duration={0.7}
                delay={18}
                className={styles.description}
              />
            ) : null}
          </div>

          <div className={styles.exploreCtaWrap} data-hero-exit="cta">
            <ScanGridButton
              label={copy.exploreCta}
              font={{
                fontFamily: 'var(--font-mono)',
                fontWeight: 500,
                fontSize: 13,
                letterSpacing: '0.12em',
                textTransform: 'uppercase',
              }}
              padding="0.85rem 1.75rem"
              rounded={0}
              addIcon
              icon={{ side: 'left', size: 14, symbol: '\u2193' }}
              gap={10}
              scan={{ speed: 45 }}
              onClick={handleExploreClick}
            />
          </div>
        </div>

        <div className={styles.panelRight}>
          <div ref={sceneRef} className={styles.sceneArea} aria-hidden="true" />
          <HeroParticleIcon
            active={revealStarted}
            config={particleConfig}
            exitProgressRef={exitProgressRef}
          />
          <div data-hero-exit="card">
            <HeroEditorSlot
              active={revealStarted}
              config={particleConfig}
              copy={copy.editor}
              onChange={handleParticleChange}
              onReset={handleParticleReset}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
