'use client';

import HalftoneReveal from '@/components/motion/halftone-reveal/HalftoneReveal';
import { FadeUp } from '@/components/motion/fade/FadeUp';
import { INTRO_ASSETS } from './intro-assets';
import { IntroAudioCard } from './IntroAudioCard';
import { IntroChat } from './IntroChat';
import type { IntroCopy, IntroLocale } from './intro-types';
import shared from '../shared/HomeSection.module.css';
import styles from './Introduction.module.css';

export function IntroductionView({
  copy,
  locale,
}: {
  copy: IntroCopy;
  locale: IntroLocale;
}) {
  return (
    <section
      id="introduction"
      className={`${shared.section} ${styles.section}`}
      aria-labelledby="introduction-heading"
    >
      <div className={shared.inner}>
        <FadeUp className={styles.headerBlock}>
          <div className={shared.eyebrow}>
            <span className={shared.eyebrowIndex}>{copy.index}</span>
            <span className={shared.eyebrowLine} aria-hidden="true" />
            <span>{copy.label}</span>
          </div>
          <h2 id="introduction-heading" className={styles.header}>
            {copy.header}
          </h2>
        </FadeUp>

        <FadeUp delay={0.06} className={styles.layout}>
          <IntroChat copy={copy} />

          <div className={styles.mediaColumn}>
            <div className={styles.photoFrame}>
              {INTRO_ASSETS.portraitReady ? (
                <HalftoneReveal
                  src={INTRO_ASSETS.portraitSrc}
                  fit="cover"
                  mode="mono"
                  className={styles.halftone}
                  style={{ width: '100%', height: '100%' }}
                />
              ) : (
                <div className={styles.photoPending} role="img" aria-label={copy.photoAlt}>
                  <span>{copy.photoPending}</span>
                </div>
              )}
            </div>

            <IntroAudioCard copy={copy.audio} locale={locale} />
          </div>
        </FadeUp>
      </div>
    </section>
  );
}
