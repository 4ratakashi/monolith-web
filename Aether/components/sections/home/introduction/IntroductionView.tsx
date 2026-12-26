'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import ScrollTrigger from 'gsap/ScrollTrigger';
import { RollingText } from '@/components/typography/rolling-text/RollingText';
import { INTRO_ASSETS } from './intro-assets';
import type { IntroCopy, IntroLocale } from './intro-types';
import shared from '../shared/HomeSection.module.css';
import styles from './Introduction.module.css';

gsap.registerPlugin(ScrollTrigger);

export function IntroductionView({
  copy,
  locale,
}: {
  copy: IntroCopy;
  locale: IntroLocale;
}) {
  const sectionRef = useRef<HTMLElement>(null);
  const [staticMode, setStaticMode] = useState(true);
  const [activeIndex, setActiveIndex] = useState(0);
  const [imageFailed, setImageFailed] = useState(false);

  const scrollIndexRef = useRef(0);
  const lastProgressRef = useRef(-1);
  const primarySrc = INTRO_ASSETS.portraitSources[0] ?? '';
  const stepCount = copy.steps.length;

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
      if (!section || stepCount === 0) return;

      const mm = gsap.matchMedia();

      mm.add('(max-width: 1023px), (prefers-reduced-motion: reduce)', () => {
        setStaticMode(true);
        scrollIndexRef.current = 0;
        lastProgressRef.current = -1;
      });

      mm.add(
        '(min-width: 1024px) and (prefers-reduced-motion: no-preference)',
        () => {
          setStaticMode(false);

          const getBridgeEnd = () => {
            const bridgeSt = ScrollTrigger.getAll().find(
              (t) =>
                Boolean(t.vars.pin) &&
                t.trigger instanceof Node &&
                t.trigger.contains(section),
            );
            if (bridgeSt) return bridgeSt.end;
            return section.getBoundingClientRect().top + window.scrollY - 60;
          };

          const updateFromProgress = (rawProgress: number) => {
            const p = Math.min(1, Math.max(0, rawProgress));
            const nextIndex = Math.min(stepCount - 1, Math.floor(p * stepCount));
            const moved = Math.abs(p - lastProgressRef.current) > 0.002;
            lastProgressRef.current = p;

            if (moved || nextIndex !== scrollIndexRef.current) {
              scrollIndexRef.current = nextIndex;
              setActiveIndex(nextIndex);
            }
          };

          const trigger = ScrollTrigger.create({
            id: 'aether-intro-steps',
            refreshPriority: -1,
            start: () => Math.max(0, getBridgeEnd()),
            endTrigger: section,
            end: 'bottom 50%',
            scrub: true,
            invalidateOnRefresh: true,
            onRefresh: (self) => {
              const p = Math.min(1, Math.max(0, self.progress));
              const nextIndex = Math.min(stepCount - 1, Math.floor(p * stepCount));
              lastProgressRef.current = p;
              scrollIndexRef.current = nextIndex;
              setActiveIndex(nextIndex);
            },
            onUpdate: (self) => updateFromProgress(self.progress),
            onLeave: () => updateFromProgress(1),
            onLeaveBack: () => updateFromProgress(0),
          });

          return () => {
            trigger.kill();
          };
        },
      );

      return () => mm.revert();
    },
    { scope: sectionRef, dependencies: [locale, stepCount], revertOnUpdate: true },
  );

  const activateStep = (index: number) => {
    if (staticMode) return;
    setActiveIndex(index);
  };

  return (
    <section
      ref={sectionRef}
      id="introduction"
      className={styles.section}
      aria-labelledby="introduction-heading"
    >
      <div className={styles.grid}>
        <div className={styles.eyebrowRow}>
          <div className={shared.eyebrow}>
            <span className={shared.eyebrowIndex}>{copy.index}</span>
            <span className={shared.eyebrowLine} aria-hidden="true" />
            <span>{copy.label}</span>
          </div>
        </div>

        <div className={styles.statementBlock}>
          <h2 id="introduction-heading" className={styles.statement}>
            {copy.header}
          </h2>
        </div>

        <figure className={styles.mediaBlock}>
          <div className={styles.photoFrame}>
            {primarySrc && !imageFailed ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={primarySrc}
                alt={copy.photoAlt}
                className={styles.photo}
                onError={() => setImageFailed(true)}
              />
            ) : (
              <div className={styles.photoFallback} role="img" aria-label={copy.photoAlt} />
            )}
          </div>
          <figcaption className={styles.caption}>{copy.caption}</figcaption>
        </figure>

        <ol className={styles.stepsBlock}>
          {copy.steps.map((step, index) => {
            const isActive = staticMode || index === activeIndex;
            return (
              <li
                key={`${locale}-${step.index}`}
                className={styles.stepRow}
                data-active={isActive ? 'true' : 'false'}
                data-static={staticMode ? 'true' : 'false'}
                onPointerEnter={() => activateStep(index)}
                onFocus={() => activateStep(index)}
                onClick={() => activateStep(index)}
              >
                <span className={styles.stepMarker} aria-hidden="true" />
                <span className={styles.stepIndex}>{step.index}</span>
                <div className={styles.stepBody}>
                  <h3 className={styles.stepTitle}>{step.title}</h3>
                  <p className={styles.stepDescription}>{step.description}</p>
                </div>
              </li>
            );
          })}
        </ol>

        <div className={styles.ctaBlock}>
          <Link href="/projects" className={`${styles.ctaButton} ${styles.ctaPrimary}`}>
            <RollingText text={copy.viewProjects} />
          </Link>
          <a href="#oracle-preview" className={`${styles.ctaButton} ${styles.ctaSecondary}`}>
            <RollingText text={copy.readOracle} />
          </a>
        </div>
      </div>
    </section>
  );
}
