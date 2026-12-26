'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import ScrollTrigger from 'gsap/ScrollTrigger';
import { RollingText } from '@/components/typography/rolling-text/RollingText';
import { IntroPattern, type IntroPatternKind } from './IntroPatterns';
import {
  DEFAULT_WIREFRAME_ANGLES,
  WireframeShape,
  syncWireframeSvg,
  type HighlightThird,
  type WireframeShapeKind,
} from './WireframeShape';
import type { IntroCopy } from './intro-types';
import shared from '../shared/HomeSection.module.css';
import styles from './Introduction.module.css';

gsap.registerPlugin(ScrollTrigger);

// State 00 = opener (cube right), 01 = Understand (cube right), 02–04 alternate.
const STATE_SHAPES: readonly WireframeShapeKind[] = [
  'cube',
  'cube',
  'octahedron',
  'dodecahedron',
  'icosahedron',
];

const STEP_SHAPES: readonly WireframeShapeKind[] = [
  'cube',
  'octahedron',
  'dodecahedron',
  'icosahedron',
];

const STEP_PATTERNS: readonly IntroPatternKind[] = [
  'grid',
  'orbit',
  'constellation',
  'concentric',
];

const TOTAL_STATES = 5;
const LAST_STATE = TOTAL_STATES - 1;
const TRANSITION_MS = 600;
const IDLE_SPIN_RAD_PER_SEC = 0.16;
const TRANSITION_SPIN_RAD = Math.PI * 0.85;
const POINTER_TILT_X = 0.16;
const POINTER_TILT_Y = 0.24;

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

function getPanelSide(stateIndex: number): 1 | -1 {
  // 00 & 01 keep cube on right (+1), 02 left (-1), 03 right (+1), 04 left (-1).
  if (stateIndex <= 1) return 1;
  return stateIndex % 2 === 0 ? -1 : 1;
}

function stateFromProgress(progress: number): number {
  const clamped = Math.min(1, Math.max(0, progress));
  return Math.min(LAST_STATE, Math.floor(clamped * TOTAL_STATES));
}

function toThird(taskIndex: number): HighlightThird {
  if (taskIndex === 0 || taskIndex === 1 || taskIndex === 2) {
    return taskIndex;
  }
  return null;
}

export function IntroductionView({ copy }: { copy: IntroCopy }) {
  const sectionRef = useRef<HTMLElement>(null);
  const stageFrameRef = useRef<HTMLDivElement>(null);
  const floatingMoverRef = useRef<HTMLDivElement>(null);
  const outgoingSvgRef = useRef<SVGSVGElement | null>(null);
  const incomingSvgRef = useRef<SVGSVGElement | null>(null);
  const triggerRef = useRef<ScrollTrigger | null>(null);

  const [stageActive, setStageActive] = useState(false);
  const [activeState, setActiveState] = useState(0);
  const [hoveredTask, setHoveredTask] = useState<{
    step: number;
    task: HighlightThird;
  } | null>(null);

  const [authorName, authorRole] = copy.caption.split(' · ');

  const animStateRef = useRef({
    currentState: 0,
    transitioning: false,
    crossfading: false,
    startTime: 0,
    fromSide: getPanelSide(0) as number,
    toSide: getPanelSide(0) as number,
    currentSide: getPanelSide(0) as number,
    fromShape: STATE_SHAPES[0] as WireframeShapeKind,
    toShape: STATE_SHAPES[0] as WireframeShapeKind,
    spinOffset: 0,
    fromSpin: 0,
    toSpin: 0,
    idleAngle: 0,
    idleTime: 0,
    pointerTargetX: 0,
    pointerTargetY: 0,
    pointerX: 0,
    pointerY: 0,
    highlightThird: null as HighlightThird,
    highlightWeights: [0, 0, 0] as [number, number, number],
    visible: true,
    pageHidden: false,
    lastFrameTs: 0,
    rafId: 0,
  });

  useEffect(() => {
    const mqDesktop = window.matchMedia('(min-width: 1024px)');
    const mqMotion = window.matchMedia('(prefers-reduced-motion: no-preference)');

    const sync = () => {
      const nextActive = mqDesktop.matches && mqMotion.matches;
      setStageActive(nextActive);
      if (!nextActive) {
        setActiveState(0);
        setHoveredTask(null);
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
    const incomingSvg = incomingSvgRef.current;
    const outgoingSvg = outgoingSvgRef.current;
    if (!mover || !frame || !incomingSvg || !outgoingSvg) return;

    const s = animStateRef.current;
    const frameRect = frame.getBoundingClientRect();
    const halfPanelOffset = frameRect.width * 0.25;
    const arcDip = Math.min(92, frameRect.height * 0.12);

    let x = s.currentSide * halfPanelOffset;
    let y = 0;
    let extraSpin = s.spinOffset;
    let inOpacity = 1;
    let outOpacity = 0;
    let inDraw = 1;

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

      if (s.crossfading) {
        // Overlapping crossfade keeps combined edge brightness steady with no dim dip.
        outOpacity = Math.max(0, 1 - eased);
        inOpacity = Math.min(1, eased * 1.15);
        inDraw = 0.28 + eased * 0.72;
      }

      if (rawT >= 1) {
        s.transitioning = false;
        s.crossfading = false;
        s.currentSide = s.toSide;
        s.spinOffset = s.toSpin;
        s.fromShape = s.toShape;
        outOpacity = 0;
        inOpacity = 1;
        inDraw = 1;
      }
    }

    const base = DEFAULT_WIREFRAME_ANGLES[s.toShape];
    const rx =
      base.x + Math.sin(s.idleTime * 0.38) * 0.08 + s.pointerY * POINTER_TILT_X;
    const ry = base.y + s.idleAngle + extraSpin + s.pointerX * POINTER_TILT_Y;
    const rz = base.z;

    mover.style.transform = `translate3d(calc(-50% + ${x.toFixed(2)}px), calc(-50% + ${y.toFixed(2)}px), 0)`;

    syncWireframeSvg(incomingSvg, {
      shape: s.toShape,
      rotationX: rx,
      rotationY: ry,
      rotationZ: rz,
      drawProgress: inDraw,
      opacity: inOpacity,
      highlightThird: s.highlightThird,
      highlightWeights: s.highlightWeights,
    });

    if (s.crossfading && outOpacity > 0.01) {
      const outBase = DEFAULT_WIREFRAME_ANGLES[s.fromShape];
      outgoingSvg.style.visibility = 'visible';
      syncWireframeSvg(outgoingSvg, {
        shape: s.fromShape,
        rotationX:
          outBase.x +
          Math.sin(s.idleTime * 0.38) * 0.08 +
          s.pointerY * POINTER_TILT_X,
        rotationY:
          outBase.y + s.idleAngle + extraSpin + s.pointerX * POINTER_TILT_Y,
        rotationZ: outBase.z,
        drawProgress: 1,
        opacity: outOpacity,
        highlightThird: null,
      });
    } else {
      outgoingSvg.style.visibility = 'hidden';
    }
  }, []);

  useEffect(() => {
    const activeHighlight =
      stageActive && hoveredTask && hoveredTask.step === activeState - 1
        ? hoveredTask.task
        : null;
    animStateRef.current.highlightThird = activeHighlight;
    if (stageActive) {
      renderFrame();
    }
  }, [activeState, hoveredTask, renderFrame, stageActive]);

  const snapToState = useCallback(
    (stateIndex: number) => {
      const s = animStateRef.current;
      const shape = STATE_SHAPES[stateIndex] ?? 'cube';
      const side = getPanelSide(stateIndex);

      s.currentState = stateIndex;
      s.transitioning = false;
      s.crossfading = false;
      s.fromSide = side;
      s.toSide = side;
      s.currentSide = side;
      s.fromShape = shape;
      s.toShape = shape;
      s.fromSpin = s.spinOffset;
      s.toSpin = s.spinOffset;
      s.highlightThird = null;
      s.highlightWeights = [0, 0, 0];

      setActiveState(stateIndex);
      setHoveredTask(null);
      renderFrame();
    },
    [renderFrame],
  );

  const transitionToState = useCallback(
    (stateIndex: number) => {
      const s = animStateRef.current;
      if (stateIndex === s.currentState) return;

      const shape = STATE_SHAPES[stateIndex] ?? 'cube';
      const nextSide = getPanelSide(stateIndex);
      const direction = stateIndex > s.currentState ? 1 : -1;
      const sameShapeAndSide = shape === s.toShape && nextSide === s.currentSide;

      if (sameShapeAndSide) {
        // 00 <-> 01 keeps the cube steady in place while only copy swaps.
        s.transitioning = false;
        s.crossfading = false;
        s.fromShape = shape;
        s.toShape = shape;
        s.fromSide = nextSide;
        s.toSide = nextSide;
        s.currentSide = nextSide;
      } else {
        s.fromShape = s.toShape;
        s.toShape = shape;
        s.fromSide = s.currentSide;
        s.toSide = nextSide;
        s.fromSpin = s.spinOffset;
        s.toSpin = s.spinOffset + TRANSITION_SPIN_RAD * direction;
        s.startTime = performance.now();
        s.transitioning = true;
        s.crossfading = s.fromShape !== s.toShape;
      }

      s.currentState = stateIndex;
      s.highlightThird = null;
      s.highlightWeights = [0, 0, 0];

      setActiveState(stateIndex);
      setHoveredTask(null);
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
      if (!stageActive || !section) return;

      const st = ScrollTrigger.create({
        id: 'aether-intro-stage',
        trigger: section,
        start: 'top 60px',
        end: 'bottom bottom',
        refreshPriority: -1,
        invalidateOnRefresh: true,
        onRefresh: (self) => {
          snapToState(stateFromProgress(self.progress));
        },
        onUpdate: (self) => {
          transitionToState(stateFromProgress(self.progress));
        },
        onLeave: () => transitionToState(LAST_STATE),
        onLeaveBack: () => transitionToState(0),
      });
      triggerRef.current = st;

      const refreshRaf = window.requestAnimationFrame(() => {
        ScrollTrigger.refresh();
        snapToState(stateFromProgress(st.progress));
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

          for (let g = 0; g < 3; g += 1) {
            const target = s.highlightThird === g ? 1 : 0;
            const current = s.highlightWeights[g];
            // Faster ease-in than ease-out so hover lights up crisply and fades softly.
            const rate = target > current ? 12 : 7.5;
            const step = 1 - Math.exp(-dt * rate);
            const next = current + (target - current) * step;
            s.highlightWeights[g] = Math.abs(target - next) < 0.005 ? target : next;
          }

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
      dependencies: [renderFrame, snapToState, stageActive, transitionToState],
      revertOnUpdate: true,
    },
  );

  const handleCtaFocus = () => {
    if (!stageActive || activeState === LAST_STATE) return;
    const st = triggerRef.current;
    if (st) {
      const targetY = st.start + (st.end - st.start) * 0.92;
      window.scrollTo({ top: targetY, behavior: 'auto' });
    }
    transitionToState(LAST_STATE);
  };

  const setTaskHighlight = (stepIndex: number, taskIndex: number) => {
    setHoveredTask({ step: stepIndex, task: toThird(taskIndex) });
  };

  const clearTaskHighlight = (stepIndex: number, taskIndex: number) => {
    setHoveredTask((prev) =>
      prev && prev.step === stepIndex && prev.task === toThird(taskIndex)
        ? null
        : prev,
    );
  };

  const toggleTaskHighlight = (stepIndex: number, taskIndex: number) => {
    const third = toThird(taskIndex);
    setHoveredTask((prev) =>
      prev && prev.step === stepIndex && prev.task === third
        ? null
        : { step: stepIndex, task: third },
    );
  };

  const ctasActive = !stageActive || activeState === LAST_STATE;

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
            <div className={styles.patternStage} aria-hidden="true">
              {STEP_PATTERNS.map((pattern, idx) => (
                <div
                  key={pattern}
                  className={styles.patternLayer}
                  data-active={activeState === idx + 1 ? 'true' : 'false'}
                >
                  <IntroPattern kind={pattern} className={styles.patternSvg} />
                </div>
              ))}
              <div className={styles.patternOverlay} />
            </div>
          )}

          {stageActive && (
            <div className={styles.floatingShapeLayer} aria-hidden="true">
              <div ref={floatingMoverRef} className={styles.floatingShapeMover}>
                <div className={styles.floatingShapeStack}>
                  <WireframeShape
                    shape="cube"
                    className={`${styles.wireframe} ${styles.wireframeLayer}`}
                    svgRef={outgoingSvgRef}
                  />
                  <WireframeShape
                    shape="cube"
                    className={`${styles.wireframe} ${styles.wireframeLayer}`}
                    svgRef={incomingSvgRef}
                  />
                </div>
              </div>
            </div>
          )}

          {/* State 00: Opener */}
          <article
            className={`${styles.part} ${styles.openerPart}`}
            data-layout="text-left"
            data-intro-part="00"
            data-active={!stageActive || activeState === 0 ? 'true' : 'false'}
          >
            <div className={styles.textPanel}>
              <div className={shared.eyebrow}>
                <span className={shared.eyebrowIndex}>{copy.index}</span>
                <span className={shared.eyebrowLine} aria-hidden="true" />
                <span>{copy.label}</span>
              </div>

              <div className={styles.identity}>
                <h2 id="introduction-heading" className={styles.statement}>
                  {copy.header}
                </h2>
                <div className={styles.authorBlock}>
                  <p className={styles.authorName}>{authorName}</p>
                  {authorRole && <p className={styles.authorRole}>{authorRole}</p>}
                </div>
              </div>
            </div>

            {!stageActive && (
              <div className={styles.shapePanel}>
                <WireframeShape shape="cube" className={styles.wireframe} />
              </div>
            )}
          </article>

          {/* States 01–04 */}
          {copy.steps.map((step, index) => {
            const shape = STEP_SHAPES[index] ?? 'cube';
            const pattern = STEP_PATTERNS[index] ?? 'grid';
            const isReversed = index % 2 === 1;
            const isActive = !stageActive || activeState === index + 1;
            const localHighlight =
              hoveredTask && hoveredTask.step === index ? hoveredTask.task : null;

            return (
              <article
                key={step.index}
                className={styles.part}
                data-layout={isReversed ? 'shape-left' : 'text-left'}
                data-intro-part={step.index}
                data-active={isActive ? 'true' : 'false'}
              >
                {!stageActive && (
                  <div className={styles.staticPattern} aria-hidden="true">
                    <IntroPattern kind={pattern} className={styles.patternSvg} />
                    <div className={styles.patternOverlay} />
                  </div>
                )}

                <div className={styles.textPanel}>
                  <div className={styles.stepContent}>
                    <span className={styles.stepWatermark} aria-hidden="true">
                      {step.index}
                    </span>

                    <div className={styles.stepHeadingGroup}>
                      <h3 className={styles.stepTitle}>{step.title}</h3>
                      <p className={styles.stepDescription}>{step.description}</p>
                    </div>

                    <div className={styles.hairline} aria-hidden="true" />

                    <div className={styles.metaGroup}>
                      <span className={styles.metaLabel}>{copy.tasksLabel}</span>
                      <ul className={styles.taskList}>
                        {step.tasks.map((task, taskIdx) => {
                          const isTaskActive = localHighlight === toThird(taskIdx);
                          return (
                            <li key={task}>
                              <button
                                type="button"
                                className={styles.taskItem}
                                data-active={isTaskActive ? 'true' : 'false'}
                                onPointerEnter={(e) => {
                                  if (e.pointerType === 'mouse') {
                                    setTaskHighlight(index, taskIdx);
                                  }
                                }}
                                onPointerLeave={(e) => {
                                  if (e.pointerType === 'mouse') {
                                    clearTaskHighlight(index, taskIdx);
                                  }
                                }}
                                onFocus={() => setTaskHighlight(index, taskIdx)}
                                onBlur={() => clearTaskHighlight(index, taskIdx)}
                                onClick={() => toggleTaskHighlight(index, taskIdx)}
                              >
                                <span className={styles.taskDot} aria-hidden="true" />
                                <span>{task}</span>
                              </button>
                            </li>
                          );
                        })}
                      </ul>
                    </div>

                    <div className={styles.outputRow}>
                      <span className={styles.metaLabel}>{copy.outputLabel}</span>
                      <span className={styles.outputValue}>{step.output}</span>
                    </div>

                    <div
                      className={styles.stepDots}
                      aria-label={`${step.index} / 04`}
                    >
                      {copy.steps.map((dotStep, dotIdx) => (
                        <span
                          key={dotStep.index}
                          className={styles.stepDot}
                          data-active={dotIdx === index ? 'true' : 'false'}
                          aria-hidden="true"
                        />
                      ))}
                    </div>
                  </div>
                </div>

                {!stageActive && (
                  <div className={styles.shapePanel}>
                    <WireframeShape
                      shape={shape}
                      highlightThird={localHighlight}
                      className={styles.wireframe}
                    />
                  </div>
                )}
              </article>
            );
          })}

          {/* CTA bar: centered bottom in desktop state 04, static end on mobile */}
          <div
            className={styles.ctaBar}
            data-active={ctasActive ? 'true' : 'false'}
          >
            <Link
              href="/projects"
              className={`${styles.ctaButton} ${styles.ctaPrimary} ${styles.ctaFromLeft}`}
              onFocus={handleCtaFocus}
            >
              <RollingText text={copy.viewProjects} />
            </Link>
            <a
              href="#oracle-preview"
              className={`${styles.ctaButton} ${styles.ctaSecondary} ${styles.ctaFromRight}`}
              onFocus={handleCtaFocus}
            >
              <RollingText text={copy.readOracle} />
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
