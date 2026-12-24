'use client';

import type { CSSProperties, RefObject } from 'react';
import type { DisciplineItem } from './DisciplinesStage';
import styles from './Disciplines.module.css';

interface DisciplineTitleProps {
  id: DisciplineItem['id'];
  title: string;
  tiltRef?: RefObject<HTMLDivElement | null>;
}

const DEPTH_LAYERS = [1, 2, 3, 4] as const;

export function DisciplineTitle({ id, title, tiltRef }: DisciplineTitleProps) {
  if (id === 'developer') {
    const chars = Array.from(title);
    return (
      <div className={styles.nameWrap}>
        <span className={styles.devTag} aria-hidden="true">
          &lt;h3&gt;
        </span>
        <h3 className={styles.name}>
          <span className={styles.srOnly}>{title}</span>
          <span className={styles.devChars} aria-hidden="true">
            {chars.map((char, idx) =>
              char === ' ' ? (
                <span key={`${idx}-sp`} className={styles.devSpace}>
                  {'\u00A0'}
                </span>
              ) : (
                <span
                  key={`${idx}-${char}`}
                  className={styles.devChar}
                  style={{ '--char-i': idx } as CSSProperties}
                >
                  {char}
                  <span className={styles.devBox} />
                </span>
              ),
            )}
          </span>
        </h3>
      </div>
    );
  }

  if (id === 'three_d') {
    return (
      <div className={styles.nameWrap}>
        <div ref={tiltRef} className={styles.threeDStage}>
          {DEPTH_LAYERS.map((layer) => (
            <span
              key={layer}
              className={styles.threeDLayer}
              style={{ '--layer': layer } as CSSProperties}
              aria-hidden="true"
            >
              {title}
            </span>
          ))}
          <h3 className={`${styles.name} ${styles.threeDFront}`}>{title}</h3>
        </div>
      </div>
    );
  }

  if (id === 'illustration') {
    return (
      <div className={styles.nameWrap}>
        <h3 className={styles.name}>{title}</h3>
        <svg
          className={styles.sketchSvg}
          viewBox="0 0 360 120"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path
            className={styles.sketchPathPrimary}
            d="M28,66 C16,28 96,10 190,14 C282,18 346,34 338,68 C330,104 246,112 152,106 C64,100 18,90 36,52 C48,26 112,16 178,18"
            vectorEffect="non-scaling-stroke"
          />
          <path
            className={styles.sketchPathSecondary}
            d="M38,54 C52,22 146,12 232,18 C308,24 344,44 330,76 C318,104 218,110 126,104 C56,99 20,82 26,56"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
      </div>
    );
  }

  return (
    <div className={styles.nameWrap}>
      <h3 className={styles.name}>{title}</h3>
      <div className={styles.gdOverlay} aria-hidden="true">
        <span className={`${styles.gdGuide} ${styles.gdGuideCap}`} />
        <span className={`${styles.gdGuide} ${styles.gdGuideX}`} />
        <span className={`${styles.gdGuide} ${styles.gdGuideBase}`} />
        <span className={`${styles.gdGuideV} ${styles.gdGuideLeft}`} />
        <span className={`${styles.gdGuideV} ${styles.gdGuideRight}`} />
        <span className={styles.gdSelection}>
          <span className={`${styles.gdHandle} ${styles.gdHandleTl}`} />
          <span className={`${styles.gdHandle} ${styles.gdHandleTr}`} />
          <span className={`${styles.gdHandle} ${styles.gdHandleBl}`} />
          <span className={`${styles.gdHandle} ${styles.gdHandleBr}`} />
        </span>
      </div>
    </div>
  );
}
