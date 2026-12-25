'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import ScrollTrigger from 'gsap/ScrollTrigger';
import { StackCover } from '@/components/motion/stack-cover/StackCover';
import type { LaserFlowHandle } from '@/components/motion/laser-flow/LaserFlow';
import {
  OraclePreviewDescription,
  type OraclePreviewDescriptionHandle,
} from './OraclePreviewDescription';
import { OraclePreviewLaser } from './OraclePreviewLaser';
import styles from './OraclePreviewStage.module.css';

gsap.registerPlugin(ScrollTrigger);

const ORACLE_ICON_SRC = '/assets/images/oracle/oracle-icon-light.svg';
const DOCK_THRESHOLD = 0.18;
const PHASE2_START = 0.24;
const PHASE2_IMPACT = 0.56;
const PHASE2_GLOW_PEAK = 0.68;
const PHASE2_SETTLE = 0.72;
const OUTRO_START = 0.78;
const OUTRO_INERT_THRESHOLD = 0.05;
const COVER_REVEAL_THRESHOLD = 0.85;
const LOGO_CENTER_SCALE = 1.45;

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));
const smoothstep = (t: number) => t * t * (3 - 2 * t);

export interface OraclePreviewArticle {
  id: string;
  title: string;
  excerpt: string;
  href: string | null;
  dateLabel: string | null;
  dateTime: string | null;
  categoryLabel: string | null;
}

export type OraclePreviewArticlesState =
  | { status: 'ok'; items: OraclePreviewArticle[] }
  | { status: 'empty' }
  | { status: 'error' };

export interface OraclePreviewCopy {
  articlesRegionLabel: string;
  emptyTitle: string;
  emptyHint: string;
  errorTitle: string;
  errorHint: string;
  readAll: string;
}

export interface OraclePreviewStageProps {
  index: string;
  label: string;
  word1: string;
  word2: string;
  description: string;
  articlesState: OraclePreviewArticlesState;
  readAllHref: string | null;
  copy: OraclePreviewCopy;
}

export function OraclePreviewStage({
  index,
  label,
  word1,
  word2,
  description,
  articlesState,
  readAllHref,
  copy,
}: OraclePreviewStageProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const word1BoxRef = useRef<HTMLSpanElement>(null);
  const word2BoxRef = useRef<HTMLSpanElement>(null);
  const logoBoxRef = useRef<HTMLSpanElement>(null);
  const word1RevealRef = useRef<HTMLSpanElement>(null);
  const word2RevealRef = useRef<HTMLSpanElement>(null);
  const logoRevealRef = useRef<HTMLImageElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const leftColRef = useRef<HTMLDivElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const apertureRef = useRef<HTMLDivElement>(null);
  const outroIconRef = useRef<HTMLDivElement>(null);
  const outroSeamRef = useRef<HTMLDivElement>(null);
  const descriptionControlRef = useRef<OraclePreviewDescriptionHandle | null>(null);
  const laserControlRef = useRef<LaserFlowHandle | null>(null);
  const stageProgressRef = useRef(0);

  const revealTlRef = useRef<gsap.core.Timeline | null>(null);
  const hasRevealedRef = useRef(false);
  const dockedRef = useRef(false);
  const useStaticRef = useRef(false);
  const postsRevealedRef = useRef(false);
  const outroActiveRef = useRef(false);

  const [useStaticLayout, setUseStaticLayout] = useState(false);
  const [postsRevealed, setPostsRevealed] = useState(false);
  const [outroActive, setOutroActive] = useState(false);

  const setPostsRevealedState = useCallback((next: boolean) => {
    if (postsRevealedRef.current === next) return;
    postsRevealedRef.current = next;
    setPostsRevealed(next);
  }, []);

  const setOutroActiveState = useCallback((next: boolean) => {
    if (outroActiveRef.current === next) return;
    outroActiveRef.current = next;
    setOutroActive(next);
  }, []);

  useEffect(() => {
    const mqDesktop = window.matchMedia('(min-width: 1024px)');
    const mqReduce = window.matchMedia('(prefers-reduced-motion: reduce)');

    const sync = () => {
      const nextStatic = !mqDesktop.matches || mqReduce.matches;
      useStaticRef.current = nextStatic;
      setUseStaticLayout(nextStatic);
    };

    sync();
    mqDesktop.addEventListener('change', sync);
    mqReduce.addEventListener('change', sync);
    return () => {
      mqDesktop.removeEventListener('change', sync);
      mqReduce.removeEventListener('change', sync);
    };
  }, []);

  const setDocked = useCallback((nextDocked: boolean) => {
    const stageEl = stageRef.current;
    if (!stageEl || dockedRef.current === nextDocked) return;
    dockedRef.current = nextDocked;
    stageEl.dataset.docked = nextDocked ? 'true' : 'false';
  }, []);

  const applyPhase2 = useCallback((progress: number) => {
    stageProgressRef.current = progress;
    const descAndDrop = clamp01((progress - PHASE2_START) / (PHASE2_IMPACT - PHASE2_START));
    const impactRaw = clamp01((progress - PHASE2_IMPACT) / (PHASE2_GLOW_PEAK - PHASE2_IMPACT));
    const settleRaw = clamp01((progress - PHASE2_GLOW_PEAK) / (PHASE2_SETTLE - PHASE2_GLOW_PEAK));
    const outroRaw = clamp01((progress - OUTRO_START) / (1 - OUTRO_START));

    // Kebalikan ScrollExpand: bingkai gelap menutup → isi redup & ikon muncul → pipih ke garis tengah.
    const closeBox = smoothstep(clamp01(outroRaw / 0.48));
    const dimToIcon = smoothstep(clamp01((outroRaw - 0.36) / 0.28));
    const flatten = smoothstep(clamp01((outroRaw - 0.68) / 0.32));

    const contentOpacity = 1 - dimToIcon;
    const cardOpacity = clamp01(descAndDrop / 0.18) * (1 - dimToIcon);
    const bloomPeak = progress < PHASE2_IMPACT ? 0 : Math.min(1, impactRaw * 1.15);
    const bloom = bloomPeak * (1 - settleRaw * 0.82) * (1 - closeBox);
    const flash = impactRaw > 0 && impactRaw < 1 ? Math.sin(impactRaw * Math.PI) : 0;
    const beam = (1 - settleRaw * 0.96) * (1 - closeBox);
    const edgeGlow = (impactRaw < 1 ? impactRaw : 1 - settleRaw * 0.78) * (1 - dimToIcon);
    const settled = progress < PHASE2_START || progress >= PHASE2_SETTLE;

    descriptionControlRef.current?.setProgress(descAndDrop);
    laserControlRef.current?.setScrollState({
      drop: descAndDrop,
      bloom,
      flash,
      beam,
      settled,
    });
    if (leftColRef.current) {
      leftColRef.current.style.opacity = contentOpacity.toFixed(3);
    }
    if (cardRef.current) {
      cardRef.current.style.opacity = cardOpacity.toFixed(3);
      cardRef.current.style.setProperty('--oracle-edge-glow', edgeGlow.toFixed(3));
    }
    if (apertureRef.current) {
      if (outroRaw <= 0) {
        apertureRef.current.style.clipPath = 'inset(0% 0% 0% 0%)';
        apertureRef.current.style.opacity = '1';
      } else {
        const insetY = 28 * closeBox + (50 - 28) * flatten;
        const insetX = 36 * closeBox * (1 - flatten);
        apertureRef.current.style.clipPath = `inset(${insetY.toFixed(2)}% ${insetX.toFixed(2)}% ${insetY.toFixed(2)}% ${insetX.toFixed(2)}%)`;
        apertureRef.current.style.opacity = (1 - Math.max(0, flatten - 0.82) / 0.18).toFixed(3);
      }
    }
    if (outroIconRef.current) {
      const iconOpacity = dimToIcon * (1 - clamp01(flatten / 0.55));
      const iconScale = 0.88 + 0.12 * dimToIcon - 0.25 * flatten;
      outroIconRef.current.style.opacity = iconOpacity.toFixed(3);
      outroIconRef.current.style.transform = `translate3d(-50%, -50%, 0) scale(${iconScale.toFixed(3)})`;
    }
    if (outroSeamRef.current) {
      const seamOpacity = smoothstep(clamp01((flatten - 0.4) / 0.6));
      const seamScaleX = 0.28 + 0.72 * flatten;
      outroSeamRef.current.style.opacity = seamOpacity.toFixed(3);
      outroSeamRef.current.style.transform = `translate3d(0, -50%, 0) scaleX(${seamScaleX.toFixed(4)})`;
    }
    setPostsRevealedState(progress >= PHASE2_IMPACT);
    setOutroActiveState(outroRaw >= OUTRO_INERT_THRESHOLD);
  }, [setPostsRevealedState, setOutroActiveState]);

  const triggerReveal = useCallback(() => {
    if (useStaticRef.current || hasRevealedRef.current) return;
    hasRevealedRef.current = true;
    revealTlRef.current?.play();
  }, []);

  const resetReveal = useCallback(() => {
    if (useStaticRef.current || !hasRevealedRef.current) return;
    hasRevealedRef.current = false;
    revealTlRef.current?.pause(0);
  }, []);

  // Hitung offset FLIP dari posisi akhir (kolom kiri) ke posisi awal (tengah frame).
  const measureCenterOffsets = useCallback(() => {
    const stageEl = stageRef.current;
    const w1El = word1BoxRef.current;
    const w2El = word2BoxRef.current;
    const logoEl = logoBoxRef.current;
    if (!stageEl || !w1El || !w2El || !logoEl) return;

    if (useStaticRef.current) {
      stageEl.style.removeProperty('--o-w1-x');
      stageEl.style.removeProperty('--o-w1-y');
      stageEl.style.removeProperty('--o-w2-x');
      stageEl.style.removeProperty('--o-w2-y');
      stageEl.style.removeProperty('--o-logo-x');
      stageEl.style.removeProperty('--o-logo-y');
      stageEl.style.removeProperty('--o-logo-s');
      return;
    }

    const prevDocked = stageEl.dataset.docked;
    stageEl.dataset.measuring = 'true';
    stageEl.dataset.docked = 'true';

    // Paksa reflow sekali agar getBoundingClientRect membaca posisi akhir asli.
    void stageEl.offsetHeight;

    const stageRect = stageEl.getBoundingClientRect();
    const w1Rect = w1El.getBoundingClientRect();
    const w2Rect = w2El.getBoundingClientRect();
    const logoRect = logoEl.getBoundingClientRect();

    const wordGap = Math.max(12, w1Rect.height * 0.24);
    const totalWordsWidth = w1Rect.width + wordGap + w2Rect.width;
    const wordsRowHeight = Math.max(w1Rect.height, w2Rect.height);

    const scaledLogoHeight = logoRect.height * LOGO_CENTER_SCALE;
    const logoToTitleGap = Math.max(20, wordsRowHeight * 0.42);
    const totalGroupHeight = scaledLogoHeight + logoToTitleGap + wordsRowHeight;

    const stageCenterX = stageRect.left + stageRect.width / 2;
    const stageCenterY = stageRect.top + stageRect.height / 2;
    const groupTop = stageCenterY - totalGroupHeight / 2;

    const logoTargetCenterX = stageCenterX;
    const logoTargetCenterY = groupTop + scaledLogoHeight / 2;

    const wordsLeft = stageCenterX - totalWordsWidth / 2;
    const wordsCenterY = groupTop + scaledLogoHeight + logoToTitleGap + wordsRowHeight / 2;

    const w1TargetCenterX = wordsLeft + w1Rect.width / 2;
    const w2TargetCenterX = wordsLeft + w1Rect.width + wordGap + w2Rect.width / 2;

    const w1FinalCenterX = w1Rect.left + w1Rect.width / 2;
    const w1FinalCenterY = w1Rect.top + w1Rect.height / 2;
    const w2FinalCenterX = w2Rect.left + w2Rect.width / 2;
    const w2FinalCenterY = w2Rect.top + w2Rect.height / 2;
    const logoFinalCenterX = logoRect.left + logoRect.width / 2;
    const logoFinalCenterY = logoRect.top + logoRect.height / 2;

    stageEl.style.setProperty('--o-w1-x', `${(w1TargetCenterX - w1FinalCenterX).toFixed(2)}px`);
    stageEl.style.setProperty('--o-w1-y', `${(wordsCenterY - w1FinalCenterY).toFixed(2)}px`);
    stageEl.style.setProperty('--o-w2-x', `${(w2TargetCenterX - w2FinalCenterX).toFixed(2)}px`);
    stageEl.style.setProperty('--o-w2-y', `${(wordsCenterY - w2FinalCenterY).toFixed(2)}px`);
    stageEl.style.setProperty('--o-logo-x', `${(logoTargetCenterX - logoFinalCenterX).toFixed(2)}px`);
    stageEl.style.setProperty('--o-logo-y', `${(logoTargetCenterY - logoFinalCenterY).toFixed(2)}px`);
    stageEl.style.setProperty('--o-logo-s', `${LOGO_CENTER_SCALE}`);

    stageEl.dataset.docked = prevDocked ?? (dockedRef.current ? 'true' : 'false');
    void stageEl.offsetHeight;
    delete stageEl.dataset.measuring;
  }, []);

  const syncLaserToCurrentScroll = useCallback(() => {
    if (useStaticRef.current) return;
    applyPhase2(stageProgressRef.current);
  }, [applyPhase2]);

  const handleCoverProgress = useCallback(
    (progress: number) => {
      if (useStaticRef.current) return;
      if (progress >= COVER_REVEAL_THRESHOLD) {
        triggerReveal();
      } else if (progress <= 0.1 && !dockedRef.current) {
        resetReveal();
      }
    },
    [triggerReveal, resetReveal],
  );

  useGSAP(
    () => {
      const trackEl = trackRef.current;
      const stageEl = stageRef.current;
      const w1Reveal = word1RevealRef.current;
      const w2Reveal = word2RevealRef.current;
      const logoReveal = logoRevealRef.current;

      if (!trackEl || !stageEl || !w1Reveal || !w2Reveal || !logoReveal) return;

      if (useStaticLayout) {
        revealTlRef.current?.kill();
        revealTlRef.current = null;
        hasRevealedRef.current = true;
        dockedRef.current = true;
        stageEl.dataset.docked = 'true';
        gsap.set([w1Reveal, w2Reveal, logoReveal], { clearProps: 'transform,opacity,clipPath' });
        descriptionControlRef.current?.setProgress(1);
        if (leftColRef.current) {
          leftColRef.current.style.opacity = '1';
        }
        if (cardRef.current) {
          cardRef.current.style.opacity = '1';
          cardRef.current.style.setProperty('--oracle-edge-glow', '0');
        }
        if (apertureRef.current) {
          apertureRef.current.style.clipPath = 'none';
          apertureRef.current.style.opacity = '1';
        }
        if (outroIconRef.current) {
          outroIconRef.current.style.opacity = '0';
        }
        if (outroSeamRef.current) {
          outroSeamRef.current.style.opacity = '0';
          outroSeamRef.current.style.transform = 'translate3d(0, -50%, 0) scaleX(0)';
        }
        setPostsRevealedState(true);
        setOutroActiveState(false);
        measureCenterOffsets();
        return;
      }

      hasRevealedRef.current = false;
      dockedRef.current = false;
      stageEl.dataset.docked = 'false';

      gsap.set(logoReveal, { opacity: 0, y: 16 });
      gsap.set([w1Reveal, w2Reveal], {
        opacity: 0,
        yPercent: 105,
        clipPath: 'inset(0 0 100% 0)',
      });

      const revealTl = gsap.timeline({ paused: true });
      revealTl
        .to(logoReveal, {
          opacity: 1,
          y: 0,
          duration: 0.45,
          ease: 'power3.out',
        })
        .to(
          w1Reveal,
          {
            opacity: 1,
            yPercent: 0,
            clipPath: 'inset(0 0 0% 0)',
            duration: 0.55,
            ease: 'power3.out',
          },
          '-=0.18',
        )
        .to(
          w2Reveal,
          {
            opacity: 1,
            yPercent: 0,
            clipPath: 'inset(0 0 0% 0)',
            duration: 0.55,
            ease: 'power3.out',
          },
          '-=0.4',
        );
      revealTlRef.current = revealTl;

      measureCenterOffsets();

      const st = ScrollTrigger.create({
        id: 'aether-oracle-preview-stage',
        trigger: trackEl,
        start: 'top 60px',
        end: 'bottom bottom',
        refreshPriority: -5,
        invalidateOnRefresh: true,
        onRefresh: (self) => {
          measureCenterOffsets();
          if (self.progress >= DOCK_THRESHOLD) {
            hasRevealedRef.current = true;
            revealTl.progress(1);
            setDocked(true);
          } else {
            setDocked(false);
          }
          applyPhase2(self.progress);
        },
        onUpdate: (self) => {
          if (self.progress >= DOCK_THRESHOLD) {
            if (!hasRevealedRef.current) {
              hasRevealedRef.current = true;
              revealTl.progress(1);
            }
            setDocked(true);
          } else {
            setDocked(false);
          }
          applyPhase2(self.progress);
        },
        onLeaveBack: () => {
          setDocked(false);
          applyPhase2(0);
        },
      });

      if (st.progress >= DOCK_THRESHOLD) {
        hasRevealedRef.current = true;
        revealTl.progress(1);
        setDocked(true);
      }
      applyPhase2(st.progress);

      const resizeObserver = new ResizeObserver(() => {
        measureCenterOffsets();
      });
      resizeObserver.observe(stageEl);

      let cancelled = false;
      document.fonts?.ready.then(() => {
        if (!cancelled) {
          measureCenterOffsets();
        }
      });

      return () => {
        cancelled = true;
        resizeObserver.disconnect();
        st.kill();
        revealTl.kill();
        revealTlRef.current = null;
      };
    },
    {
      dependencies: [
        useStaticLayout,
        word1,
        word2,
        measureCenterOffsets,
        setDocked,
        applyPhase2,
        setPostsRevealedState,
      ],
      revertOnUpdate: true,
    },
  );

  const showPosts = useStaticLayout || postsRevealed;
  const isOutroInert = !useStaticLayout && outroActive;

  // Pastikan fokus keyboard tidak melewati section saat artikel belum reveal.
  const handleCardFocus = useCallback(() => {
    if (useStaticRef.current || postsRevealedRef.current) return;
    const st = ScrollTrigger.getById('aether-oracle-preview-stage');
    if (st) {
      const targetY = st.start + (st.end - st.start) * (PHASE2_IMPACT + 0.02);
      window.scrollTo({ top: targetY, behavior: 'auto' });
      st.update();
    }
    setPostsRevealedState(true);
    requestAnimationFrame(() => {
      const firstLink = cardRef.current?.querySelector<HTMLAnchorElement>('a[href]');
      firstLink?.focus({ preventScroll: true });
    });
  }, [setPostsRevealedState]);

  return (
    <StackCover
      id="aether-oracle-preview-cover"
      targetSelector='[data-stack-target="disciplines"]'
      refreshPriority={-4}
      zIndex={3}
      onProgress={handleCoverProgress}
    >
      <section
        id="oracle-preview"
        className={styles.section}
        aria-labelledby="oracle-preview-heading"
      >
        <div ref={trackRef} className={styles.stageTrack}>
          <div ref={stageRef} className={styles.stage} data-docked="true" data-outro={isOutroInert ? 'true' : 'false'}>
            <div ref={outroSeamRef} className={styles.outroSeam} aria-hidden="true" />
            <div ref={apertureRef} className={styles.stageAperture}>
              <div ref={outroIconRef} className={styles.outroIconWrap} aria-hidden="true">
                <img src={ORACLE_ICON_SRC} alt="" className={styles.outroIcon} />
              </div>
              <div ref={gridRef} className={styles.grid} inert={isOutroInert ? true : undefined}>
              <div ref={leftColRef} className={styles.leftCol}>
                <p className={styles.eyebrow}>
                  {index} — {label}
                </p>

                <h2
                  id="oracle-preview-heading"
                  className={styles.headline}
                  aria-label={`${word1} ${word2}`}
                >
                  <span className={styles.lineTop}>
                    <span ref={word1BoxRef} className={styles.wordBox}>
                      <span className={styles.wordMask}>
                        <span ref={word1RevealRef} className={styles.wordInner}>
                          {word1}
                        </span>
                      </span>
                    </span>
                  </span>

                  <span className={styles.lineBottom}>
                    <span ref={word2BoxRef} className={styles.wordBox}>
                      <span className={styles.wordMask}>
                        <span ref={word2RevealRef} className={styles.wordInner}>
                          {word2}
                        </span>
                      </span>
                    </span>

                    <span ref={logoBoxRef} className={styles.logoBox} aria-hidden="true">
                      <img
                        ref={logoRevealRef}
                        src={ORACLE_ICON_SRC}
                        alt=""
                        className={styles.logoImg}
                      />
                    </span>
                  </span>
                </h2>

                <div className={styles.descriptionSlot}>
                  <OraclePreviewDescription
                    text={description}
                    staticMode={useStaticLayout}
                    controlRef={descriptionControlRef}
                  />
                </div>
              </div>

              <div className={styles.rightCol}>
                {!useStaticLayout && (
                  <div className={styles.laserLayer} aria-hidden="true">
                    <OraclePreviewLaser
                      surfaceRef={cardRef}
                      controlRef={laserControlRef}
                      onReady={syncLaserToCurrentScroll}
                    />
                  </div>
                )}
                <div
                  ref={cardRef}
                  className={styles.oracleCard}
                  role="region"
                  aria-label={copy.articlesRegionLabel}
                  data-posts-revealed={showPosts ? 'true' : 'false'}
                  tabIndex={!useStaticLayout && !showPosts ? 0 : undefined}
                  onFocus={handleCardFocus}
                >
                  <div className={styles.cardContent} inert={!showPosts || isOutroInert ? true : undefined}>
                    {articlesState.status === 'ok' ? (
                      <ul className={styles.articleList}>
                        {articlesState.items.map((article, idx) => {
                          const body = (
                            <>
                              {(article.categoryLabel || article.dateLabel) && (
                                <span className={styles.articleMeta}>
                                  {article.categoryLabel && (
                                    <span className={styles.articleCategory}>
                                      {article.categoryLabel}
                                    </span>
                                  )}
                                  {article.dateLabel && (
                                    <time
                                      dateTime={article.dateTime ?? undefined}
                                      className={styles.articleDate}
                                    >
                                      {article.dateLabel}
                                    </time>
                                  )}
                                </span>
                              )}
                              <span className={styles.articleTitleRow}>
                                <span className={styles.articleTitle}>{article.title}</span>
                                {article.href && (
                                  <span className={styles.articleArrow} aria-hidden="true">
                                    →
                                  </span>
                                )}
                              </span>
                              <span className={styles.articleExcerpt}>{article.excerpt}</span>
                            </>
                          );

                          return (
                            <li
                              key={article.id}
                              className={styles.articleItem}
                              style={{ '--item-index': idx } as React.CSSProperties}
                            >
                              {article.href ? (
                                <a href={article.href} className={styles.articleLink}>
                                  {body}
                                </a>
                              ) : (
                                <div className={styles.articleStatic}>{body}</div>
                              )}
                            </li>
                          );
                        })}
                      </ul>
                    ) : (
                      <div className={styles.cardState} role="status">
                        <p className={styles.cardStateTitle}>
                          {articlesState.status === 'error' ? copy.errorTitle : copy.emptyTitle}
                        </p>
                        <p className={styles.cardStateHint}>
                          {articlesState.status === 'error' ? copy.errorHint : copy.emptyHint}
                        </p>
                      </div>
                    )}

                    {readAllHref && (
                      <div className={styles.cardFooter}>
                        <a href={readAllHref} className={styles.readAllLink}>
                          <span>{copy.readAll}</span>
                          <span className={styles.readAllArrow} aria-hidden="true">
                            →
                          </span>
                        </a>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
            </div>
          </div>
        </div>
      </section>
    </StackCover>
  );
}
