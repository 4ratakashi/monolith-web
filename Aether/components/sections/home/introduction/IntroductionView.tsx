import Link from 'next/link';
import { RollingText } from '@/components/typography/rolling-text/RollingText';
import { WireframeShape, type WireframeShapeKind } from './WireframeShape';
import type { IntroCopy } from './intro-types';
import shared from '../shared/HomeSection.module.css';
import styles from './Introduction.module.css';

const STEP_SHAPES: readonly WireframeShapeKind[] = [
  'cube',
  'octahedron',
  'dodecahedron',
  'icosahedron',
];

export function IntroductionView({ copy }: { copy: IntroCopy }) {
  return (
    <section
      id="introduction"
      className={styles.section}
      aria-labelledby="introduction-heading"
    >
      <div className={styles.rail}>
        {copy.steps.map((step, index) => {
          const shape = STEP_SHAPES[index] ?? 'cube';
          const isReversed = index % 2 === 1;
          const isFirst = index === 0;
          const isLast = index === copy.steps.length - 1;

          return (
            <article
              key={step.index}
              className={styles.part}
              data-layout={isReversed ? 'shape-left' : 'text-left'}
              data-intro-part={step.index}
            >
              <div className={styles.textPanel}>
                {isFirst && (
                  <div className={shared.eyebrow}>
                    <span className={shared.eyebrowIndex}>{copy.index}</span>
                    <span className={shared.eyebrowLine} aria-hidden="true" />
                    <span>{copy.label}</span>
                  </div>
                )}

                {isFirst && (
                  <div className={styles.identity}>
                    <h2 id="introduction-heading" className={styles.statement}>
                      {copy.header}
                    </h2>
                    <p className={styles.role}>{copy.caption}</p>
                  </div>
                )}

                <div className={styles.stepCopy}>
                  <span className={styles.stepIndex}>{step.index}</span>
                  <h3 className={styles.stepTitle}>{step.title}</h3>
                  <p className={styles.stepDescription}>{step.description}</p>
                </div>

                {isLast && (
                  <div className={styles.ctaGroup}>
                    <Link
                      href="/projects"
                      className={`${styles.ctaButton} ${styles.ctaPrimary}`}
                    >
                      <RollingText text={copy.viewProjects} />
                    </Link>
                    <a
                      href="#oracle-preview"
                      className={`${styles.ctaButton} ${styles.ctaSecondary}`}
                    >
                      <RollingText text={copy.readOracle} />
                    </a>
                  </div>
                )}
              </div>

              <div className={styles.shapePanel}>
                <WireframeShape shape={shape} className={styles.wireframe} />
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
