'use client';

import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { ArrowDown } from 'lucide-react';
import TechText from '@/components/typography/tech-text/TechText';
import SplitText from '@/components/typography/split-text/SplitText';
import { useIntroReveal } from '@/components/ui/intro/IntroGate';
import styles from './Hero.module.css';

const Topography = dynamic(
  () => import('@/components/motion/background-topography/BgTopography'),
  { ssr: false }
);

const HERO_SVG_SRC = '/assets/images/hero/aether-icon.svg';
const HERO_SHAPE_STRENGTH = 1.6;
const HERO_SHAPE_REVEAL_SECONDS = 2.8;

export interface HeroCopy {
  index: string;
  label: string;
  coord: string;
  titlePrimary: string;
  titleSecondary: string;
  description: string;
  exploreCta: string;
}

export function HeroView({ copy }: { copy: HeroCopy }) {
  const [topoColor, setTopoColor] = useState<string | null>(null);
  const revealStarted = useIntroReveal();

  useEffect(() => {
    const value = getComputedStyle(document.documentElement)
      .getPropertyValue('--color-accent-text')
      .trim();
    if (value) setTopoColor(value);
  }, []);

  const handleExploreClick = () => {
    const target = document.getElementById('introduction');
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    window.scrollTo({ top: window.innerHeight, behavior: 'smooth' });
  };

  return (
    <section className={styles.hero} aria-labelledby="hero-primary-heading">
      {revealStarted && topoColor ? (
        <div className={styles.heroBackground} aria-hidden="true">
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
          />
        </div>
      ) : null}
      <div className={styles.heroBottomFade} aria-hidden="true" />

      <div className={styles.inner}>
        <header
          className={
            revealStarted ? `${styles.topLeft} ${styles.topLeftEntered}` : styles.topLeft
          }
        >
          <div className={styles.metaRow}>
            <span className={styles.metaIndex}>{copy.index}</span>
            <span className={styles.metaDivider} aria-hidden="true" />
            <span>{copy.label}</span>
          </div>

          <h1 id="hero-primary-heading" className={styles.srHeading}>
            {copy.titlePrimary}
          </h1>

          <div className={styles.techTitleWrap} aria-hidden="true">
            {revealStarted ? (
              <TechText
                text={copy.titlePrimary}
                fontFamily="var(--font-zzz), sans-serif"
                fontWeight={700}
                fontSize={92}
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
        </header>

        <div className={styles.topRight} aria-hidden="true">
          <span>{copy.coord}</span>
        </div>

        <div className={styles.bottomRight}>
          <SplitText
            key={revealStarted ? 'hero-secondary-live' : 'hero-secondary-init'}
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
          <SplitText
            key={revealStarted ? 'hero-description-live' : 'hero-description-init'}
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
        </div>

        <div className={styles.pillAnchor}>
          <button
            type="button"
            className={styles.explorePill}
            onClick={handleExploreClick}
          >
            <span>{copy.exploreCta}</span>
            <ArrowDown className={styles.pillArrow} strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>
      </div>
    </section>
  );
}
