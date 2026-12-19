'use client';

import { useState } from 'react';
import dynamic from 'next/dynamic';
import { ArrowDown } from 'lucide-react';
import TechText from '@/components/typography/tech-text/TechText';
import SplitText from '@/components/typography/split-text/SplitText';
import styles from './Hero.module.css';

export interface HeroCopy {
  index: string;
  label: string;
  coord: string;
  titlePrimary: string;
  titleSecondary: string;
  description: string;
  exploreCta: string;
  sceneAria: string;
  sceneLoading: string;
  sceneFallback: string;
  sceneStateReady: string;
  sceneStateLoading: string;
}

const AsciiScene = dynamic(
  () => import('@/components/three/ascii-scene').then((mod) => mod.AsciiScene),
  { ssr: false }
);

export function HeroView({ copy }: { copy: HeroCopy }) {
  const [sceneReady, setSceneReady] = useState(false);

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
      {/* Swiss Modern decorative hairline grid */}
      <div className={styles.gridOverlay} aria-hidden="true">
        <span className={`${styles.lineH} ${styles.lineHTop}`} />
        <span className={`${styles.lineH} ${styles.lineHMid}`} />
        <span className={`${styles.lineH} ${styles.lineHBottom}`} />
        <span className={`${styles.lineV} ${styles.lineVLeft}`} />
        <span className={`${styles.lineV} ${styles.lineVCenter}`} />
        <span className={`${styles.lineV} ${styles.lineVRight}`} />
      </div>

      {/* Desktop background stage / Mobile stacked slot */}
      <div className={styles.stage}>
        <div className={styles.asciiFrame}>
          <AsciiScene
            modelUrl="/models/desktop/megastructure.glb"
            dracoPath="/draco/"
            cameraMode="fixed-cinematic"
            loadingLabel={copy.sceneLoading}
            fallbackLabel={copy.sceneFallback}
            ariaLabel={copy.sceneAria}
            onReady={() => setSceneReady(true)}
          />
        </div>
        <div className={styles.stageVignette} aria-hidden="true" />
      </div>

      <div className={styles.inner}>
        {/* Top-left: index label + TechText headline */}
        <header className={styles.topLeft}>
          <div className={styles.metaRow}>
            <span className={styles.metaIndex}>{copy.index}</span>
            <span className={styles.metaDivider} aria-hidden="true" />
            <span>{copy.label}</span>
          </div>

          <h1 id="hero-primary-heading" className={styles.srHeading}>
            {copy.titlePrimary}
          </h1>

          <div className={styles.techTitleWrap} aria-hidden="true">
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
          </div>
        </header>

        {/* Top-right: subordinate coordinates & scene state */}
        <div className={styles.topRight} aria-hidden="true">
          <span className={styles.stateDot}>
            {sceneReady ? copy.sceneStateReady : copy.sceneStateLoading}
          </span>
          <span>{copy.coord}</span>
        </div>

        {/* Bottom-right panel: SplitText secondary headline + description */}
        <div className={styles.bottomRight}>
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
        </div>

        {/* Bottom-center: technical pill CTA */}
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
