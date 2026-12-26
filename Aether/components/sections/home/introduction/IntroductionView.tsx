'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import ScrollTrigger from 'gsap/ScrollTrigger';
import { RollingText } from '@/components/typography/rolling-text/RollingText';
import {
  DEFAULT_WIREFRAME_ANGLES,
  WireframeShape,
  syncWireframeSvg,
  type WireframeShapeKind,
} from './WireframeShape';
import type { IntroCopy } from './intro-types';
import shared from '../shared/HomeSection.module.css';
import styles from './Introduction.module.css';

gsap.registerPlugin(ScrollTrigger);

const STEP_SHAPES: readonly WireframeShapeKind[] = [
  'cube',
  'octahedron',
  'dodecahedron',
  'icosahedron',
];

const TRANSITION_MS = 600;
const IDLE_SPIN_RAD_PER_SEC = 0.16;
const TRANSITION_SPIN_RAD = Math.PI * 0.85;
const POINTER_TILT_X = 0.16;
const POINTER_TILT_Y = 0.24;

// Matches cubic-bezier(0.76, 0, 0.24, 1) used by CSS text transitions.
function sampleCubicBezier(t: number, p1: number, p2: number): number {
  const u = 1 - t;
  return 3 * u * u * t * p1 + 3 * u * t * t * p2 + t * t * t;
}

function easeBootReveal(x: number): number {
  const clamped = Math.min(1, Math.max(0, x));
  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 10; i += 1) {
    const mid = (lo + hi) / 2;
    if (sampleCubicBezier(mid, 0.76, 0.24) < clamped) {
      lo = mid;
    } else {
      hi = mid;
    }
  }
  return sampleCubicBezier((lo + hi) / 2, 0, 1);
}

function getPanelSide(index: number): 1 | -1 {
  // 01/03 -> shape right (+1), 02/04 -> shape left (-1)
  return index % 2 === 0 ? 1 : -1;
}

function indexFromProgress(progress: number, count: number): number {
  const clamped = Math.min(1, Math.max(0, progress));
  return Math.min(count - 1, Math.floor(clamped * count));
}

export function IntroductionView({ copy }: { copy: IntroCopy }) {
  const sectionRef = useRef<HTMLElement>(null);
  const stageFrameRef = useRef<HTMLDivElement>(null);
  const floatingMoverRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<ScrollTrigger | null>(null);

  const [stageActive, setStageActive] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);

  const stepCount = copy.steps.length;
  const lastIndex = Math.max(0, stepCount - 1);

  const animStateRef = useRef({
    currentIndex: 0,
    transitioning: false,
    startTime: 0,
    fromSide: getPanelSide(0) as number,
    toSide: getPanelSide(0) as number,
    currentSide: getPanelSide(0) as number,
    fromShape: STEP_SHAPES[0] as WireframeShapeKind,
    toShape: STEP_SHAPES[0] as WireframeShapeKind,
    spinOffset: 0,
    fromSpin: 0,
    toSpin: 0,
    idleAngle: 0,
    idleTime: 0,
    pointerTargetX: 0,
    pointerTargetY: 0,
    pointerX: 0,
    pointerY: 0,
    visible: true,
    pageHidden: false,
    lastFrameTs: 0,
    rafId: 0,
  });

  // Toggle desktop sticky stage separately so ScrollTrigger only mounts once the
  // 300vh layout and floating wireframe ref are actually in the DOM.
  useEffect(() => {
    const mqDesktop = window.matchMedia('(min-width: 1024px)');
    const mqMotion = window.matchMedia('(prefers-reduced-motion: no-preference)');

    const sync = () => {
      const nextActive = mqDesktop.matches && mqMotion.matches;
      setStageActive(nextActive);
      if (!nextActive) {
        setActiveIndex(0);
      }
    };

    sync();
    mqDesktop.addEventListener('change', sync);
    mqMotion.addEventListener('change', sync);
    return () => {
      mqDesktop.removeEventListener('change', sync);
      mqMotion.removeEventListener('change', sync);
    };
  }, []);

  const renderFrame = useCallback(() => {
    const mover = floatingMoverRef.current;
    const frame = stageFrameRef.current;
    const svg = mover?.querySelector('svg');
    if (!mover || !frame || !svg) return;

    const s = animStateRef.current;
    const frameRect = frame.getBoundingClientRect();
    const halfPanelOffset = frameRect.width * 0.25;
    const arcDip = Math.min(110, frameRect.height * 0.14);

    let x = s.currentSide * halfPanelOffset;
    let y = 0;
    let shape: WireframeShapeKind = s.toShape;
    let drawProgress = 1;
    let opacity = 1;
    let extraSpin = s.spinOffset;

    if (s.transitioning) {
      const elapsed = performance.now() - s.startTime;
      const rawT = Math.min(1, Math.max(0, elapsed / TRANSITION_MS));
      const eased = easeBootReveal(rawT);

      const side = s.fromSide + (s.toSide - s.fromSide) * eased;
      s.currentSide = side;
      x = side * halfPanelOffset;
      y = 4 * eased * (1 - eased) * arcDip;
      extraSpin = s.fromSpin + (s.toSpin - s.fromSpin) * eased;
      s.spinOffset = extraSpin;

      if (rawT < 0.5) {
        shape = s.fromShape;
        opacity = 1 - easeBootReveal(rawT * 2) * 0.88;
        drawProgress = 1;
      } else {
        shape = s.toShape;
        opacity = 1;
        drawProgress = 0.12 + easeBootReveal((rawT - 0.5) * 2) * 0.88;
      }

      if (rawT >= 1) {
        s.transitioning = false;
        s.currentSide = s.toSide;
        s.spinOffset = s.toSpin;
        s.fromShape = s.toShape;
      }
    }

    const base = DEFAULT_WIREFRAME_ANGLES[shape];
    const rx =
      base.x + Math.sin(s.idleTime * 0.38) * 0.08 + s.pointerY * POINTER_TILT_X;
    const ry = base.y + s.idleAngle + extraSpin + s.pointerX * POINTER_TILT_Y;
    const rz = base.z;

    mover.style.transform = `translate3d(calc(-50% + ${x.toFixed(2)}px), calc(-50% + ${y.toFixed(2)}px), 0)`;
    syncWireframeSvg(svg, {
      shape,
      rotationX: rx,
      rotationY: ry,
      rotationZ: rz,
      drawProgress,
      opacity,
    });
  }, []);

  const snapToState = useCallback(
    (index: number) => {
      const s = animStateRef.current;
      const shape = STEP_SHAPES[index] ?? 'cube';
      const side = getPanelSide(index);

      s.currentIndex = index;
      s.transitioning = false;
      s.fromSide = side;
      s.toSide = side;
      s.currentSide = side;
      s.fromShape = shape;
      s.toShape = shape;
      s.fromSpin = s.spinOffset;
      s.toSpin = s.spinOffset;

      setActiveIndex(index);
      renderFrame();
    },
    [renderFrame],
  );

  const transitionToState = useCallback(
    (index: number) => {
      const s = animStateRef.current;
      if (index === s.currentIndex) return;

      const shape = STEP_SHAPES[index] ?? 'cube';
      const nextSide = getPanelSide(index);
      const direction = index > s.currentIndex ? 1 : -1;

      const inFirstHalf =
        s.transitioning && performance.now() - s.startTime < TRANSITION_MS * 0.5;
      s.fromShape = inFirstHalf ? s.fromShape : s.toShape;
      s.toShape = shape;
      s.fromSide = s.currentSide;
      s.toSide = nextSide;
      s.fromSpin = s.spinOffset;
      s.toSpin = s.spinOffset + TRANSITION_SPIN_RAD * direction;
      s.startTime = performance.now();
      s.transitioning = true;
      s.currentIndex = index;

      setActiveIndex(index);
      renderFrame();
    },
    [renderFrame],
  );

  useEffect(() => {
    let active = true;
    document.fonts?.ready.then(() => {
      if (active) ScrollTrigger.refresh();
    });
    return () => {
      active = false;
    };
  }, []);

  useGSAP(
    () => {
      const section = sectionRef.current;
      if (!stageActive || !section || stepCount === 0) return;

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

      const st = ScrollTrigger.create({
        id: 'aether-intro-stage',
        trigger: section,
        start: () => Math.max(0, getBridgeEnd()),
        end: 'bottom bottom',
        refreshPriority: -1,
        invalidateOnRefresh: true,
        onRefresh: (self) => {
          snapToState(indexFromProgress(self.progress, stepCount));
        },
        onUpdate: (self) => {
          transitionToState(indexFromProgress(self.progress, stepCount));
        },
        onLeave: () => transitionToState(lastIndex),
        onLeaveBack: () => transitionToState(0),
      });
      triggerRef.current = st;

      // Refresh after the 300vh layout commits so HeroIntroBridge and this trigger agree on heights.
      const refreshRaf = window.requestAnimationFrame(() => {
        ScrollTrigger.refresh();
        snapToState(indexFromProgress(st.progress, stepCount));
      });

      const s = animStateRef.current;
      s.pageHidden = document.hidden;
      s.lastFrameTs = 0;

      const startLoop = () => {
        if (s.rafId || !s.visible || s.pageHidden) return;
        s.lastFrameTs = 0;
        const tick = (ts: number) => {
          if (!s.visible || s.pageHidden) {
            s.rafId = 0;
            return;
          }
          const dt = s.lastFrameTs
            ? Math.min(0.05, (ts - s.lastFrameTs) / 1000)
            : 0;
          s.lastFrameTs = ts;

          s.idleTime += dt;
          s.idleAngle += dt * IDLE_SPIN_RAD_PER_SEC;
          const lerp = 1 - Math.exp(-dt * 8);
          s.pointerX += (s.pointerTargetX - s.pointerX) * lerp;
          s.pointerY += (s.pointerTargetY - s.pointerY) * lerp;

          renderFrame();
          s.rafId = window.requestAnimationFrame(tick);
        };
        s.rafId = window.requestAnimationFrame(tick);
      };

      const stopLoop = () => {
        if (s.rafId) {
          window.cancelAnimationFrame(s.rafId);
          s.rafId = 0;
        }
      };

      const io = new IntersectionObserver(
        (entries) => {
          s.visible = entries.some((entry) => entry.isIntersecting);
          if (s.visible) {
            startLoop();
          } else {
            stopLoop();
          }
        },
        { threshold: 0.01 },
      );
      io.observe(section);

      const onVisibilityChange = () => {
        s.pageHidden = document.hidden;
        if (s.pageHidden) {
          stopLoop();
        } else {
          startLoop();
        }
      };
      document.addEventListener('visibilitychange', onVisibilityChange);

      const onPointerMove = (event: PointerEvent) => {
        const frame = stageFrameRef.current;
        if (!frame || event.pointerType !== 'mouse') return;
        const rect = frame.getBoundingClientRect();
        const nx = ((event.clientX - rect.left) / rect.width) * 2 - 1;
        const ny = ((event.clientY - rect.top) / rect.height) * 2 - 1;
        s.pointerTargetX = Math.min(1, Math.max(-1, nx));
        s.pointerTargetY = Math.min(1, Math.max(-1, ny));
      };

      const onPointerLeave = () => {
        s.pointerTargetX = 0;
        s.pointerTargetY = 0;
      };

      const onResize = () => renderFrame();

      section.addEventListener('pointermove', onPointerMove);
      section.addEventListener('pointerleave', onPointerLeave);
      window.addEventListener('resize', onResize);

      startLoop();

      return () => {
        window.cancelAnimationFrame(refreshRaf);
        stopLoop();
        io.disconnect();
        document.removeEventListener('visibilitychange', onVisibilityChange);
        section.removeEventListener('pointermove', onPointerMove);
        section.removeEventListener('pointerleave', onPointerLeave);
        window.removeEventListener('resize', onResize);
        triggerRef.current = null;
        st.kill();
      };
    },
    {
      scope: sectionRef,
      dependencies: [
        lastIndex,
        renderFrame,
        snapToState,
        stageActive,
        stepCount,
        transitionToState,
      ],
      revertOnUpdate: true,
    },
  );

  const handleCtaFocus = () => {
    if (!stageActive || activeIndex === lastIndex) return;
    const st = triggerRef.current;
    if (st) {
      const targetY = st.start + (st.end - st.start) * 0.92;
      window.scrollTo({ top: targetY, behavior: 'auto' });
    }
    transitionToState(lastIndex);
  };

  return (
    <section
      ref={sectionRef}
      id="introduction"
      className={styles.section}
      data-stage-active={stageActive ? 'true' : 'false'}
      aria-labelledby="introduction-heading"
    >
      <div className={styles.rail}>
        <div ref={stageFrameRef} className={styles.stageFrame}>
          {stageActive && (
            <div className={styles.floatingShapeLayer} aria-hidden="true">
              <div ref={floatingMoverRef} className={styles.floatingShapeMover}>
                <WireframeShape shape="cube" className={styles.wireframe} />
              </div>
            </div>
          )}

          {copy.steps.map((step, index) => {
            const shape = STEP_SHAPES[index] ?? 'cube';
            const isReversed = index % 2 === 1;
            const isFirst = index === 0;
            const isLast = index === lastIndex;
            const isActive = !stageActive || index === activeIndex;

            return (
              <article
                key={step.index}
                className={styles.part}
                data-layout={isReversed ? 'shape-left' : 'text-left'}
                data-intro-part={step.index}
                data-active={isActive ? 'true' : 'false'}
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
                        onFocus={handleCtaFocus}
                      >
                        <RollingText text={copy.viewProjects} />
                      </Link>
                      <a
                        href="#oracle-preview"
                        className={`${styles.ctaButton} ${styles.ctaSecondary}`}
                        onFocus={handleCtaFocus}
                      >
                        <RollingText text={copy.readOracle} />
                      </a>
                    </div>
                  )}
                </div>

                {!stageActive && (
                  <div className={styles.shapePanel}>
                    <WireframeShape shape={shape} className={styles.wireframe} />
                  </div>
                )}
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
