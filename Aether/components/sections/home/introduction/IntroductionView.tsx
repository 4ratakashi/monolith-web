'use client';

import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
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

const TOTAL_BLOCKS = 5;
const IDLE_SPIN_RAD_PER_SEC = 0.16;
const TRANSITION_SPIN_RAD = Math.PI * 0.85;
const POINTER_TILT_X = 0.16;
const POINTER_TILT_Y = 0.24;

type RevealState = 'in' | 'out';

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}

function sampleCubicBezier(t: number, p1: number, p2: number): number {
  const u = 1 - t;
  return 3 * u * u * t * p1 + 3 * u * t * t * p2 + t * t * t;
}

function easeBootReveal(x: number): number {
  const clamped = clamp01(x);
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

function getPanelSide(blockIndex: number): 1 | -1 {
  // 00 & 01 keep cube on right (+1), 02 left (-1), 03 right (+1), 04 left (-1).
  if (blockIndex <= 1) return 1;
  return blockIndex % 2 === 0 ? -1 : 1;
}

function toThird(taskIndex: number): HighlightThird {
  if (taskIndex === 0 || taskIndex === 1 || taskIndex === 2) {
    return taskIndex;
  }
  return null;
}

function revealDelay(index: number): CSSProperties {
  return { '--reveal-i': index } as CSSProperties;
}

export function IntroductionView({ copy }: { copy: IntroCopy }) {
  const sectionRef = useRef<HTMLElement>(null);
  const backdropRef = useRef<HTMLDivElement>(null);
  const floatingMoverRef = useRef<HTMLDivElement>(null);
  const outgoingSvgRef = useRef<SVGSVGElement | null>(null);
  const incomingSvgRef = useRef<SVGSVGElement | null>(null);
  const blockRefs = useRef<(HTMLElement | null)[]>([]);
  const ctaRef = useRef<HTMLDivElement>(null);

  const [stageActive, setStageActive] = useState(false);
  const [activeState, setActiveState] = useState(0);
  const [blockReveals, setBlockReveals] = useState<RevealState[]>(() =>
    Array.from({ length: TOTAL_BLOCKS }, () => 'in'),
  );
  const [ctaReveal, setCtaReveal] = useState<RevealState>('in');
  const [hoveredTask, setHoveredTask] = useState<{
    step: number;
    task: HighlightThird;
  } | null>(null);

  const [authorName, authorRole] = copy.caption.split(' · ');

  const animStateRef = useRef({
    activeState: 0,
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
        setBlockReveals(Array.from({ length: TOTAL_BLOCKS }, () => 'in'));
        setCtaReveal('in');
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
    const backdrop = backdropRef.current;
    const incomingSvg = incomingSvgRef.current;
    const outgoingSvg = outgoingSvgRef.current;
    if (!mover || !backdrop || !incomingSvg || !outgoingSvg) return;

    const frameRect = backdrop.getBoundingClientRect();
    if (frameRect.width <= 0 || frameRect.height <= 0) return;

    const centers: number[] = [];
    for (let i = 0; i < TOTAL_BLOCKS; i += 1) {
      const block = blockRefs.current[i];
      if (!block) return;
      const rect = block.getBoundingClientRect();
      centers.push(rect.top + rect.height * 0.5);
    }

    const focusY = frameRect.top + frameRect.height * 0.5;
    const halfPanelOffset = frameRect.width * 0.25;
    const arcDip = Math.min(112, frameRect.height * 0.14);

    let fromIndex = 0;
    let toIndex = 0;
    let segT = 0;

    if (focusY <= centers[0]) {
      fromIndex = 0;
      toIndex = 0;
      segT = 0;
    } else if (focusY >= centers[TOTAL_BLOCKS - 1]) {
      fromIndex = TOTAL_BLOCKS - 1;
      toIndex = TOTAL_BLOCKS - 1;
      segT = 0;
    } else {
      for (let i = 0; i < TOTAL_BLOCKS - 1; i += 1) {
        if (focusY >= centers[i] && focusY <= centers[i + 1]) {
          fromIndex = i;
          toIndex = i + 1;
          const span = Math.max(1, centers[i + 1] - centers[i]);
          segT = clamp01((focusY - centers[i]) / span);
          break;
        }
      }
    }

    const fromSide = getPanelSide(fromIndex);
    const toSide = getPanelSide(toIndex);
    const eased = easeBootReveal(segT);
    const side = fromSide + (toSide - fromSide) * eased;
    const x = side * halfPanelOffset;
    const crossing = fromSide !== toSide;
    const y = crossing ? 4 * eased * (1 - eased) * arcDip : 0;

    const fromShape = STATE_SHAPES[fromIndex] ?? 'cube';
    const toShape = STATE_SHAPES[toIndex] ?? 'cube';
    const crossfading = fromShape !== toShape;

    // Overlapping crossfade around mid-travel keeps edge brightness steady.
    let activeShape = toShape;
    let outShape = fromShape;
    let inOpacity = 1;
    let outOpacity = 0;
    let inDraw = 1;

    if (crossfading) {
      const fadeT = clamp01((segT - 0.25) / 0.5);
      outOpacity = Math.max(0, 1 - fadeT * 1.12);
      inOpacity = Math.min(1, fadeT * 1.15);
      inDraw = 0.35 + fadeT * 0.65;
    } else {
      activeShape = fromShape;
      outShape = fromShape;
    }

    const scrubProgress = fromIndex + eased * (toIndex - fromIndex);
    const scrubSpin = scrubProgress * TRANSITION_SPIN_RAD;

    const s = animStateRef.current;
    const base = DEFAULT_WIREFRAME_ANGLES[activeShape];
    const rx =
      base.x + Math.sin(s.idleTime * 0.38) * 0.08 + s.pointerY * POINTER_TILT_X;
    const ry = base.y + s.idleAngle + scrubSpin + s.pointerX * POINTER_TILT_Y;
    const rz = base.z;

    mover.style.transform = `translate3d(calc(-50% + ${x.toFixed(2)}px), calc(-50% + ${y.toFixed(2)}px), 0)`;

    const highlightMatches =
      s.highlightThird !== null && (!crossfading || segT >= 0.5);

    syncWireframeSvg(incomingSvg, {
      shape: activeShape,
      rotationX: rx,
      rotationY: ry,
      rotationZ: rz,
      drawProgress: inDraw,
      opacity: inOpacity,
      highlightThird: highlightMatches ? s.highlightThird : null,
      highlightWeights: highlightMatches ? s.highlightWeights : [0, 0, 0],
    });

    if (crossfading && outOpacity > 0.01) {
      const outBase = DEFAULT_WIREFRAME_ANGLES[outShape];
      outgoingSvg.style.visibility = 'visible';
      syncWireframeSvg(outgoingSvg, {
        shape: outShape,
        rotationX:
          outBase.x +
          Math.sin(s.idleTime * 0.38) * 0.08 +
          s.pointerY * POINTER_TILT_X,
        rotationY:
          outBase.y + s.idleAngle + scrubSpin + s.pointerX * POINTER_TILT_Y,
        rotationZ: outBase.z,
        drawProgress: 1,
        opacity: outOpacity,
        highlightThird: !highlightMatches ? s.highlightThird : null,
        highlightWeights: !highlightMatches ? s.highlightWeights : [0, 0, 0],
      });
    } else {
      outgoingSvg.style.visibility = 'hidden';
    }
  }, []);

  const syncScrollStates = useCallback(
    (forceSnap = false) => {
      const vh = window.innerHeight;
      const backdrop = backdropRef.current;
      const focusY = backdrop
        ? backdrop.getBoundingClientRect().top +
          backdrop.getBoundingClientRect().height * 0.5
        : vh * 0.5;

      let closestIndex = 0;
      let closestDist = Infinity;

      setBlockReveals((prev) => {
        let changed = false;
        const next = prev.slice();

        for (let i = 0; i < TOTAL_BLOCKS; i += 1) {
          const block = blockRefs.current[i];
          if (!block) continue;
          const rect = block.getBoundingClientRect();
          const dist = Math.abs(rect.top + rect.height * 0.5 - focusY);
          if (dist < closestDist) {
            closestDist = dist;
            closestIndex = i;
          }

          const inMiddle = rect.top <= vh * 0.78 && rect.bottom >= vh * 0.22;
          const nearExit = rect.bottom <= vh * 0.14 || rect.top >= vh * 0.86;

          let target = prev[i];
          if (inMiddle) {
            target = 'in';
          } else if (nearExit || forceSnap) {
            target = 'out';
          }

          if (target !== prev[i]) {
            next[i] = target;
            changed = true;
          }
        }

        return changed ? next : prev;
      });

      const cta = ctaRef.current;
      if (cta) {
        const rect = cta.getBoundingClientRect();
        const inView = rect.top <= vh * 0.88 && rect.bottom >= vh * 0.04;
        const outView = rect.top >= vh * 0.96 || rect.bottom <= vh * 0.02;
        setCtaReveal((prev) => {
          if (inView) return 'in';
          if (outView || forceSnap) return 'out';
          return prev;
        });
      }

      if (closestIndex !== animStateRef.current.activeState) {
        animStateRef.current.activeState = closestIndex;
        setActiveState(closestIndex);
      }

      renderFrame();
    },
    [renderFrame],
  );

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
        id: 'aether-intro-zigzag',
        trigger: section,
        start: 'top bottom',
        end: 'bottom top',
        scrub: true,
        refreshPriority: -1,
        invalidateOnRefresh: true,
        onRefresh: () => syncScrollStates(true),
        onUpdate: () => syncScrollStates(false),
        onEnter: () => syncScrollStates(false),
        onEnterBack: () => syncScrollStates(false),
      });

      const refreshRaf = window.requestAnimationFrame(() => {
        ScrollTrigger.refresh();
        syncScrollStates(true);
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
        const backdrop = backdropRef.current;
        if (!backdrop || event.pointerType !== 'mouse') return;
        const rect = backdrop.getBoundingClientRect();
        const nx = ((event.clientX - rect.left) / rect.width) * 2 - 1;
        const ny = ((event.clientY - rect.top) / rect.height) * 2 - 1;
        s.pointerTargetX = Math.min(1, Math.max(-1, nx));
        s.pointerTargetY = Math.min(1, Math.max(-1, ny));
      };

      const onPointerLeave = () => {
        s.pointerTargetX = 0;
        s.pointerTargetY = 0;
      };

      const onResize = () => syncScrollStates(true);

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
        st.kill();
      };
    },
    {
      scope: sectionRef,
      dependencies: [renderFrame, stageActive, syncScrollStates],
      revertOnUpdate: true,
    },
  );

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

  return (
    <section
      ref={sectionRef}
      id="introduction"
      className={styles.section}
      data-stage-active={stageActive ? 'true' : 'false'}
      aria-labelledby="introduction-heading"
    >
      <div className={styles.rail}>
        {stageActive && (
          <div ref={backdropRef} className={styles.stickyBackdrop} aria-hidden="true">
            <div className={styles.patternStage}>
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

            <div className={styles.floatingShapeLayer}>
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
          </div>
        )}

        <div className={styles.blocksFlow}>
          <article
            ref={(el) => {
              blockRefs.current[0] = el;
            }}
            className={`${styles.part} ${styles.openerPart}`}
            data-layout="text-left"
            data-intro-part="00"
            data-reveal={stageActive ? blockReveals[0] : undefined}
          >
            <div className={styles.textPanel}>
              <div className={styles.openerContent}>
                <div
                  className={`${shared.eyebrow} ${styles.revealItem}`}
                  style={revealDelay(0)}
                >
                  <span className={shared.eyebrowIndex}>{copy.index}</span>
                  <span className={shared.eyebrowLine} aria-hidden="true" />
                  <span>{copy.label}</span>
                </div>

                <div className={styles.identity}>
                  <h2
                    id="introduction-heading"
                    className={`${styles.statement} ${styles.revealItem}`}
                    style={revealDelay(1)}
                  >
                    {copy.header}
                  </h2>
                  <div className={styles.authorBlock}>
                    <p
                      className={`${styles.authorName} ${styles.revealItem}`}
                      style={revealDelay(2)}
                    >
                      {authorName}
                    </p>
                    {authorRole && (
                      <p
                        className={`${styles.authorRole} ${styles.revealItem}`}
                        style={revealDelay(3)}
                      >
                        {authorRole}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {!stageActive && (
              <div className={styles.shapePanel}>
                <WireframeShape shape="cube" className={styles.wireframe} />
              </div>
            )}
          </article>

          {copy.steps.map((step, index) => {
            const shape = STEP_SHAPES[index] ?? 'cube';
            const pattern = STEP_PATTERNS[index] ?? 'grid';
            const isReversed = index % 2 === 1;
            const localHighlight =
              hoveredTask && hoveredTask.step === index ? hoveredTask.task : null;

            return (
              <article
                key={step.index}
                ref={(el) => {
                  blockRefs.current[index + 1] = el;
                }}
                className={styles.part}
                data-layout={isReversed ? 'shape-left' : 'text-left'}
                data-intro-part={step.index}
                data-reveal={stageActive ? blockReveals[index + 1] : undefined}
              >
                {!stageActive && (
                  <div className={styles.staticPattern} aria-hidden="true">
                    <IntroPattern kind={pattern} className={styles.patternSvg} />
                    <div className={styles.patternOverlay} />
                  </div>
                )}

                <div className={styles.textPanel}>
                  <div className={styles.stepContent}>
                    <span
                      className={`${styles.stepWatermark} ${styles.revealItem}`}
                      style={revealDelay(0)}
                      aria-hidden="true"
                    >
                      {step.index}
                    </span>

                    <div className={styles.stepHeadingGroup}>
                      <h3
                        className={`${styles.stepTitle} ${styles.revealItem}`}
                        style={revealDelay(1)}
                      >
                        {step.title}
                      </h3>
                      <p
                        className={`${styles.stepDescription} ${styles.revealItem}`}
                        style={revealDelay(2)}
                      >
                        {step.description}
                      </p>
                    </div>

                    <div
                      className={`${styles.hairline} ${styles.revealItem}`}
                      style={revealDelay(3)}
                      aria-hidden="true"
                    />

                    <div className={styles.metaGroup}>
                      <span
                        className={`${styles.metaLabel} ${styles.revealItem}`}
                        style={revealDelay(4)}
                      >
                        {copy.tasksLabel}
                      </span>
                      <ul className={styles.taskList}>
                        {step.tasks.map((task, taskIdx) => {
                          const isTaskActive = localHighlight === toThird(taskIdx);
                          return (
                            <li
                              key={task}
                              className={styles.revealItem}
                              style={revealDelay(5 + taskIdx)}
                            >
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

                    <div
                      className={`${styles.outputRow} ${styles.revealItem}`}
                      style={revealDelay(5 + step.tasks.length)}
                    >
                      <span className={styles.metaLabel}>{copy.outputLabel}</span>
                      <span className={styles.outputValue}>{step.output}</span>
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

          <div
            ref={ctaRef}
            className={styles.ctaBar}
            data-reveal={stageActive ? ctaReveal : undefined}
          >
            <Link
              href="/projects"
              className={`${styles.ctaButton} ${styles.ctaPrimary} ${styles.ctaFromLeft}`}
              onFocus={() => {
                if (stageActive) setCtaReveal('in');
              }}
            >
              <RollingText text={copy.viewProjects} />
            </Link>
            <a
              href="#oracle-preview"
              className={`${styles.ctaButton} ${styles.ctaSecondary} ${styles.ctaFromRight}`}
              onFocus={() => {
                if (stageActive) setCtaReveal('in');
              }}
            >
              <RollingText text={copy.readOracle} />
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
