'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import ScrollTrigger from 'gsap/ScrollTrigger';
import { Card } from '@kairoshi/ui';
import {
  ScrollExpand,
  type ScrollExpandHandle,
} from '@/components/motion/scroll-expand/ScrollExpand';
import {
  CHAPTER_BACKGROUNDS,
  type FeaturedProjectItem,
  type ProjectChapter,
} from './featured-data';
import styles from './SelectedWork.module.css';

gsap.registerPlugin(ScrollTrigger);

interface LenisLike {
  scrollTo?: (target: number, options?: { duration?: number; immediate?: boolean }) => void;
}

function getLenis(): LenisLike | undefined {
  return (window as Window & { __lenis__?: LenisLike }).__lenis__;
}

export interface SelectedWorkStageCopy {
  index: string;
  label: string;
  title: string;
  expandTitle: string;
  scrollHint: string;
  viewAll: string;
  viewAllHint: string;
  chapterDevelopment: string;
  chapterCreative: string;
  chapterDevelopmentCode: string;
  chapterCreativeCode: string;
  progressLabel: string;
  placeholderBadge: string;
}

interface SelectedWorkStageProps {
  projects: FeaturedProjectItem[];
  copy: SelectedWorkStageCopy;
}

const TOTAL_COUNT = '04';

export function SelectedWorkStage({ projects, copy }: SelectedWorkStageProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const trackWrapperRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const stageInnerRef = useRef<HTMLDivElement>(null);
  const expandLayerRef = useRef<HTMLDivElement>(null);
  const expandRef = useRef<ScrollExpandHandle>(null);
  const headerRef = useRef<HTMLDivElement>(null);
  const galleryViewportRef = useRef<HTMLDivElement>(null);
  const galleryTrackRef = useRef<HTMLDivElement>(null);
  const dividerRef = useRef<HTMLDivElement>(null);
  const progressFillRef = useRef<HTMLSpanElement>(null);
  const scrollTriggerRef = useRef<ScrollTrigger | null>(null);
  const maxXRef = useRef(0);
  const chapterStopsRef = useRef<{ development: number; creative: number }>({
    development: 0.34,
    creative: 0.54,
  });
  const loadedImagesRef = useRef(0);

  const [useStaticLayout, setUseStaticLayout] = useState(false);
  const [activeChapter, setActiveChapter] = useState<ProjectChapter>('development');
  const [activeIndex, setActiveIndex] = useState(1);

  const devProjects = projects.filter((p) => p.chapter === 'development');
  const creativeProjects = projects.filter((p) => p.chapter === 'creative');
  const firstProject = projects[0];

  const scrollToProgress = useCallback((progress: number) => {
    const st = scrollTriggerRef.current;
    if (!st) return;
    const clamped = Math.max(0, Math.min(1, progress));
    const targetY = st.start + (st.end - st.start) * clamped;
    const lenis = getLenis();
    if (lenis?.scrollTo) {
      lenis.scrollTo(targetY, { duration: 0.9 });
      return;
    }
    window.scrollTo({ top: targetY, behavior: 'smooth' });
  }, []);

  const handleImageSettled = useCallback(() => {
    loadedImagesRef.current += 1;
    // Trigger refresh setelah aset gambar di section selesai dimuat agar ScrollTrigger akurat.
    if (loadedImagesRef.current >= 2) {
      ScrollTrigger.refresh();
    }
  }, []);

  const handleCardFocus = useCallback((el: HTMLElement | null) => {
    if (!el || useStaticLayout) return;
    const st = scrollTriggerRef.current;
    const viewport = galleryViewportRef.current;
    const track = galleryTrackRef.current;
    if (!st || !viewport || !track) return;

    const maxX = maxXRef.current;
    if (maxX <= 0) return;

    const itemRect = el.getBoundingClientRect();
    const trackRect = track.getBoundingClientRect();
    const itemLeftInTrack = itemRect.left - trackRect.left;
    const targetOffset = itemLeftInTrack - (viewport.clientWidth - itemRect.width) / 2;
    const clampedOffset = Math.max(0, Math.min(maxX, targetOffset));
    const horizontalRatio = clampedOffset / maxX;
    const targetProgress = 0.32 + horizontalRatio * 0.36;
    const targetY = st.start + (st.end - st.start) * targetProgress;

    const lenis = getLenis();
    if (lenis?.scrollTo) {
      lenis.scrollTo(targetY, { duration: 0.45 });
      return;
    }
    window.scrollTo({ top: targetY, behavior: 'smooth' });
  }, [useStaticLayout]);

  useEffect(() => {
    const mqDesktop = window.matchMedia('(min-width: 1024px)');
    const mqReduce = window.matchMedia('(prefers-reduced-motion: reduce)');

    const sync = () => {
      setUseStaticLayout(!mqDesktop.matches || mqReduce.matches);
    };
    sync();

    mqDesktop.addEventListener('change', sync);
    mqReduce.addEventListener('change', sync);
    return () => {
      mqDesktop.removeEventListener('change', sync);
      mqReduce.removeEventListener('change', sync);
    };
  }, []);

  useEffect(() => {
    if (useStaticLayout) return;
    let active = true;
    document.fonts?.ready.then(() => {
      if (active) ScrollTrigger.refresh();
    });
    return () => {
      active = false;
    };
  }, [useStaticLayout]);

  useGSAP(
    () => {
      if (useStaticLayout) {
        scrollTriggerRef.current = null;
        return;
      }

      const trackWrapper = trackWrapperRef.current;
      const stageInner = stageInnerRef.current;
      const expandLayer = expandLayerRef.current;
      const header = headerRef.current;
      const galleryViewport = galleryViewportRef.current;
      const galleryTrack = galleryTrackRef.current;
      const divider = dividerRef.current;
      const progressFill = progressFillRef.current;

      if (
        !trackWrapper ||
        !stageInner ||
        !expandLayer ||
        !header ||
        !galleryViewport ||
        !galleryTrack
      ) {
        return;
      }

      const cardEls = Array.from(
        galleryTrack.querySelectorAll<HTMLElement>('[data-work-card]'),
      );

      let lastChapter: ProjectChapter = 'development';
      let lastIndex = 1;

      const measureTrack = () => {
        const maxX = Math.max(0, galleryTrack.scrollWidth - galleryViewport.clientWidth);
        maxXRef.current = maxX;

        if (divider && maxX > 0) {
          const dividerOffset = divider.offsetLeft - galleryViewport.clientWidth * 0.25;
          const ratio = Math.max(0.05, Math.min(0.95, dividerOffset / maxX));
          chapterStopsRef.current = {
            development: 0.34,
            creative: 0.32 + ratio * 0.36,
          };
        } else {
          chapterStopsRef.current = { development: 0.34, creative: 0.54 };
        }
      };

      const applyMasterProgress = (p: number) => {
        // 0.00 - 0.08: frame kecil + judul kecil di tengah
        // 0.08 - 0.24: scroll expand ke satu layar penuh
        const expandP = p <= 0.08 ? 0 : Math.min(1, (p - 0.08) / 0.16);
        expandRef.current?.applyProgress(expandP);

        // 0.24 - 0.32: judul naik jadi header, expand meredup, galeri masuk
        const revealP = p <= 0.24 ? 0 : Math.min(1, (p - 0.24) / 0.08);
        const easedReveal = 1 - Math.pow(1 - revealP, 3);

        gsap.set(expandLayer, {
          opacity: 1 - revealP,
          y: -28 * revealP,
          pointerEvents: 'none',
        });
        gsap.set(header, {
          opacity: easedReveal,
          y: 18 * (1 - easedReveal),
        });
        gsap.set(galleryViewport, {
          opacity: easedReveal,
          y: 26 * (1 - easedReveal),
        });

        // 0.32 - 0.68: galeri bergeser horizontal
        // 0.68 - 0.76: jeda baca kartu "View all projects" sebelum tertimpa Section 04
        // 0.76 - 1.00: redup & scale-down dikendalikan StackCover milik Section 04
        const hP = p <= 0.32 ? 0 : Math.min(1, (p - 0.32) / 0.36);
        const maxX = maxXRef.current;
        const currentX = -maxX * hP;
        gsap.set(galleryTrack, { x: currentX });

        if (progressFill) {
          gsap.set(progressFill, { scaleX: Math.max(0.08, hP) });
        }

        // Card muncul satu per satu sepanjang jalur horizontal
        cardEls.forEach((card, idx) => {
          const threshold = idx * 0.14;
          const local = p < 0.24 ? 0 : Math.min(1, Math.max(0, (hP - threshold + 0.22) / 0.28));
          const cardEase = 1 - Math.pow(1 - local, 3);
          gsap.set(card, {
            opacity: 0.25 + 0.75 * cardEase,
            y: 18 * (1 - cardEase),
          });
        });

        // Bab aktif & indeks progres 01..04 (update state hanya saat berubah)
        let nextChapter: ProjectChapter = 'development';
        if (divider && maxX > 0) {
          const dividerScreenX = divider.offsetLeft + currentX;
          nextChapter =
            dividerScreenX <= galleryViewport.clientWidth * 0.5
              ? 'creative'
              : 'development';
        } else {
          nextChapter = hP >= 0.5 ? 'creative' : 'development';
        }

        if (nextChapter !== lastChapter) {
          lastChapter = nextChapter;
          setActiveChapter(nextChapter);
        }

        const nextIndex = Math.min(4, Math.max(1, Math.floor(hP * 3.999) + 1));
        if (nextIndex !== lastIndex) {
          lastIndex = nextIndex;
          setActiveIndex(nextIndex);
        }
      };

      measureTrack();
      applyMasterProgress(0);

      const st = ScrollTrigger.create({
        id: 'aether-selected-work-master',
        trigger: trackWrapper,
        start: 'top 60px',
        end: 'bottom bottom',
        scrub: 0.5,
        invalidateOnRefresh: true,
        // Dihitung setelah HeroIntroBridge (1) dan Introduction (-1)
        refreshPriority: -2,
        onRefreshInit: () => {
          measureTrack();
        },
        onRefresh: (self) => {
          measureTrack();
          applyMasterProgress(self.progress);
        },
        onUpdate: (self) => {
          applyMasterProgress(self.progress);
        },
      });

      scrollTriggerRef.current = st;

      return () => {
        scrollTriggerRef.current = null;
        st.kill();
      };
    },
    { scope: sectionRef, dependencies: [useStaticLayout], revertOnUpdate: true },
  );

  const renderCard = (project: FeaturedProjectItem, isStatic = false) => {
    const isCreative = project.chapter === 'creative';
    return (
      <div
        key={project.id}
        data-work-card
        className={`${styles.cardItem} ${isStatic ? styles.staticCardItem : ''}`}
      >
        <Link
          href={`/projects/${project.slug}`}
          className={`${styles.cardLink} ${isCreative ? styles.cardCreative : styles.cardDev}`}
          onFocus={(e) => handleCardFocus(e.currentTarget.parentElement)}
        >
          <Card
            intent={isCreative ? 'design' : 'development'}
            layout="auto"
            className={styles.cardSurface}
          >
            <div className={styles.mediaWrap}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={project.image}
                alt={project.imageAlt}
                className={styles.media}
                loading={project.index === '01' ? 'eager' : 'lazy'}
                onLoad={handleImageSettled}
                onError={handleImageSettled}
              />
              <span className={styles.crosshair}>
                {project.chapterCode} / {project.index}
              </span>
            </div>

            <div className={styles.cardBody}>
              <div className={styles.metaRow}>
                <span
                  className={`${styles.category} ${isCreative ? styles.categoryCreative : ''}`}
                >
                  {project.category}
                </span>
                <ArrowUpRight size={15} className={styles.arrow} aria-hidden="true" />
              </div>
              <h3 className={styles.cardTitle}>{project.title}</h3>
              <p className={styles.cardDesc}>{project.description}</p>
            </div>
          </Card>
        </Link>
      </div>
    );
  };

  if (useStaticLayout) {
    return (
      <section
        id="selected-work"
        ref={sectionRef}
        className={styles.section}
        aria-labelledby="selected-work-heading"
      >
        <div className={styles.staticWrapper}>
          <header className={styles.staticHeader}>
            <div className={styles.eyebrow}>
              <span className={styles.eyebrowIndex}>{copy.index}</span>
              <span className={styles.eyebrowLine} aria-hidden="true" />
              <span>{copy.label}</span>
              <span className={styles.placeholderTag}>{copy.placeholderBadge}</span>
            </div>
            <h2 id="selected-work-heading" className={styles.heading}>
              {copy.title}
            </h2>
          </header>

          <div className={styles.staticChapter}>
            <div className={`${styles.chapterHeader} ${styles.chapterHeaderDev}`}>
              <span>{copy.chapterDevelopment}</span>
              <span>{copy.chapterDevelopmentCode}</span>
            </div>
            <div className={styles.staticGrid}>
              {devProjects.map((project) => renderCard(project, true))}
            </div>
          </div>

          <div className={styles.staticDivider} aria-hidden="true" />

          <div className={styles.staticChapter}>
            <div className={`${styles.chapterHeader} ${styles.chapterHeaderCreative}`}>
              <span>{copy.chapterCreative}</span>
              <span>{copy.chapterCreativeCode}</span>
            </div>
            <div className={styles.staticGrid}>
              {creativeProjects.map((project) => renderCard(project, true))}
            </div>
          </div>

          <Link href="/projects" className={`${styles.viewAllCard} ${styles.staticViewAll}`}>
            <span className={styles.viewAllIndex}>05 / ARCHIVE</span>
            <div className={styles.viewAllBody}>
              <h3 className={styles.viewAllTitle}>{copy.viewAll}</h3>
              <p className={styles.viewAllHint}>{copy.viewAllHint}</p>
            </div>
            <ArrowUpRight size={22} className={styles.viewAllArrow} aria-hidden="true" />
          </Link>
        </div>
      </section>
    );
  }

  return (
    <section
      id="selected-work"
      ref={sectionRef}
      className={styles.section}
      aria-labelledby="selected-work-heading"
    >
      <div ref={trackWrapperRef} className={styles.stageTrack}>
        <div ref={stageRef} className={styles.stage}>
          <div
            ref={stageInnerRef}
            className={styles.stageInner}
            data-stack-target="selected-work"
          >
            {/* Crossfade Background Layers */}
            <div
              className={`${styles.bgLayer} ${activeChapter === 'development' ? styles.bgLayerActive : ''}`}
              aria-hidden="true"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={CHAPTER_BACKGROUNDS.development}
                alt=""
                className={styles.bgImage}
                onLoad={handleImageSettled}
                onError={handleImageSettled}
              />
              <div className={styles.bgOverlayDev} />
            </div>

            <div
              className={`${styles.bgLayer} ${activeChapter === 'creative' ? styles.bgLayerActive : ''}`}
              aria-hidden="true"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={CHAPTER_BACKGROUNDS.creative}
                alt=""
                className={styles.bgImage}
                onLoad={handleImageSettled}
                onError={handleImageSettled}
              />
              <div className={styles.bgOverlayCreative} />
            </div>

            {/* ScrollExpand Intro (0–40%) */}
            {firstProject ? (
              <div ref={expandLayerRef} className={styles.expandLayer}>
                <ScrollExpand
                  ref={expandRef}
                  src={firstProject.image}
                  alt={firstProject.imageAlt}
                  eyebrow={`${copy.index} — ${copy.label}`}
                  title={copy.expandTitle}
                  scrollHint={copy.scrollHint}
                  startWidth={34}
                  startHeight={46}
                  startRadius={6}
                  endRadius={0}
                  mediaZoom={1.26}
                  overlayScrim={0.58}
                  onMediaLoad={handleImageSettled}
                />
              </div>
            ) : null}

            {/* Persistent Header (30–100%) */}
            <header ref={headerRef} className={styles.header}>
              <div className={styles.titleGroup}>
                <div className={styles.eyebrow}>
                  <span className={styles.eyebrowIndex}>{copy.index}</span>
                  <span className={styles.eyebrowLine} aria-hidden="true" />
                  <span>{copy.label}</span>
                  <span className={styles.placeholderTag}>{copy.placeholderBadge}</span>
                </div>
                <h2 id="selected-work-heading" className={styles.heading}>
                  {copy.title}
                </h2>
              </div>

              <div className={styles.controls}>
                <nav className={styles.chapterNav} aria-label={copy.label}>
                  <button
                    type="button"
                    aria-current={activeChapter === 'development' ? 'true' : undefined}
                    className={`${styles.chapterBtn} ${activeChapter === 'development' ? styles.chapterBtnDevActive : ''}`}
                    onClick={() => scrollToProgress(chapterStopsRef.current.development)}
                  >
                    {copy.chapterDevelopment}
                  </button>
                  <span className={styles.chapterSep} aria-hidden="true" />
                  <button
                    type="button"
                    aria-current={activeChapter === 'creative' ? 'true' : undefined}
                    className={`${styles.chapterBtn} ${activeChapter === 'creative' ? styles.chapterBtnCreativeActive : ''}`}
                    onClick={() => scrollToProgress(chapterStopsRef.current.creative)}
                  >
                    {copy.chapterCreative}
                  </button>
                </nav>

                <div className={styles.progressBox} aria-label={copy.progressLabel}>
                  <span className={styles.progressText}>
                    <span className={styles.progressMask}>
                      <span key={activeIndex} className={styles.progressNum}>
                        {String(activeIndex).padStart(2, '0')}
                      </span>
                    </span>
                    <span>/</span>
                    <span>{TOTAL_COUNT}</span>
                  </span>
                  <span className={styles.progressTrack} aria-hidden="true">
                    <span
                      ref={progressFillRef}
                      className={`${styles.progressFill} ${activeChapter === 'creative' ? styles.progressFillCreative : ''}`}
                    />
                  </span>
                </div>
              </div>
            </header>

            {/* Horizontal Gallery Track (40–90%) */}
            <div ref={galleryViewportRef} className={styles.galleryViewport}>
              <div ref={galleryTrackRef} className={styles.galleryTrack}>
                <div className={styles.chapterGroup}>
                  <div className={`${styles.chapterHeader} ${styles.chapterHeaderDev}`}>
                    <span>{copy.chapterDevelopment}</span>
                    <span>{copy.chapterDevelopmentCode}</span>
                  </div>
                  <div className={styles.chapterCards}>
                    {devProjects.map((project) => renderCard(project))}
                  </div>
                </div>

                <div ref={dividerRef} className={styles.chapterDivider} aria-hidden="true">
                  <span className={styles.dividerLine} />
                  <span className={styles.dividerTick}>01–02 | 03–04</span>
                  <span className={styles.dividerLine} />
                </div>

                <div className={styles.chapterGroup}>
                  <div className={`${styles.chapterHeader} ${styles.chapterHeaderCreative}`}>
                    <span>{copy.chapterCreative}</span>
                    <span>{copy.chapterCreativeCode}</span>
                  </div>
                  <div className={styles.chapterCards}>
                    {creativeProjects.map((project) => renderCard(project))}
                  </div>
                </div>

                <div className={styles.viewAllWrap} data-work-card>
                  <Link
                    href="/projects"
                    className={styles.viewAllCard}
                    onFocus={(e) => handleCardFocus(e.currentTarget.parentElement)}
                  >
                    <span className={styles.viewAllIndex}>05 / ARCHIVE</span>
                    <div className={styles.viewAllBody}>
                      <h3 className={styles.viewAllTitle}>{copy.viewAll}</h3>
                      <p className={styles.viewAllHint}>{copy.viewAllHint}</p>
                    </div>
                    <ArrowUpRight size={22} className={styles.viewAllArrow} aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
