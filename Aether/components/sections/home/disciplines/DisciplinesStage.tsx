'use client';

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from 'react';
import gsap from 'gsap';
import { StackCover } from '@/components/motion/stack-cover/StackCover';
import { duration, ease } from '@/lib/motion';
import { DisciplineTitle } from './DisciplineTitle';
import styles from './Disciplines.module.css';

export interface DisciplineItem {
  id: 'developer' | 'three_d' | 'illustration' | 'graphic_design';
  title: string;
  description: string;
}

interface DisciplinesStageProps {
  title: string;
  subtitle: string;
  items: DisciplineItem[];
}

const MAX_TILT_DEG = 8;

export function DisciplinesStage({ title, subtitle, items }: DisciplinesStageProps) {
  const rowRefs = useRef<Array<HTMLDivElement | null>>([]);
  const threeDRowRef = useRef<HTMLDivElement | null>(null);
  const threeDTiltRef = useRef<HTMLDivElement | null>(null);
  const [activeId, setActiveId] = useState<DisciplineItem['id'] | null>(null);

  const motionVars = useMemo(
    () =>
      ({
        '--discipline-enter-ms': `${duration.snappyEntrance * 1000}ms`,
        '--discipline-exit-ms': `${duration.exit * 1000}ms`,
        '--discipline-enter-ease': `cubic-bezier(${ease.snappyEntrance.join(', ')})`,
        '--discipline-exit-ease': `cubic-bezier(${ease.exit.join(', ')})`,
      }) as CSSProperties,
    [],
  );

  const handleCoverProgress = useCallback((p: number) => {
    rowRefs.current.forEach((rowEl, idx) => {
      if (!rowEl) return;
      const start = idx * 0.12;
      const end = Math.min(1, start + 0.64);
      const local = Math.max(0, Math.min(1, (p - start) / (end - start)));
      const eased = 1 - Math.pow(1 - local, 3);
      const offsetY = (1 - eased) * (24 + idx * 18);
      gsap.set(rowEl, { y: offsetY });
    });
  }, []);

  useEffect(() => {
    const tiltEl = threeDTiltRef.current;
    const rowEl = threeDRowRef.current;
    if (!tiltEl || !rowEl) return undefined;

    if (activeId !== 'three_d') {
      tiltEl.style.setProperty('--tilt-x', '0deg');
      tiltEl.style.setProperty('--tilt-y', '0deg');
      return undefined;
    }

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    if (reducedMotion || !finePointer) return undefined;

    const handlePointerMove = (event: PointerEvent) => {
      if (event.pointerType === 'touch') return;
      const rect = rowEl.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;

      const nx = Math.max(-1, Math.min(1, ((event.clientX - rect.left) / rect.width) * 2 - 1));
      const ny = Math.max(-1, Math.min(1, ((event.clientY - rect.top) / rect.height) * 2 - 1));

      tiltEl.style.setProperty('--tilt-x', `${(-ny * MAX_TILT_DEG).toFixed(2)}deg`);
      tiltEl.style.setProperty('--tilt-y', `${(nx * MAX_TILT_DEG).toFixed(2)}deg`);
    };

    const handlePointerLeave = () => {
      tiltEl.style.setProperty('--tilt-x', '0deg');
      tiltEl.style.setProperty('--tilt-y', '0deg');
    };

    rowEl.addEventListener('pointermove', handlePointerMove, { passive: true });
    rowEl.addEventListener('pointerleave', handlePointerLeave);

    return () => {
      rowEl.removeEventListener('pointermove', handlePointerMove);
      rowEl.removeEventListener('pointerleave', handlePointerLeave);
      tiltEl.style.setProperty('--tilt-x', '0deg');
      tiltEl.style.setProperty('--tilt-y', '0deg');
    };
  }, [activeId]);

  return (
    <StackCover
      id="aether-disciplines-cover"
      targetSelector='[data-stack-target="selected-work"]'
      refreshPriority={-3}
      zIndex={2}
      onProgress={handleCoverProgress}
    >
      <section
        id="disciplines"
        className={styles.section}
        style={motionVars}
        aria-labelledby="disciplines-heading"
      >
        <div className={styles.stageTrack}>
          <div className={styles.stage}>
            <div className={styles.stageInner} data-stack-target="disciplines">
              <header className={styles.header}>
                <h2 id="disciplines-heading" className={styles.headerTitle}>
                  {title}
                </h2>
                <p className={styles.headerSubtitle}>{subtitle}</p>
              </header>

              <div className={styles.rows}>
                {items.map((item, idx) => {
                  const isActive = activeId === item.id;
                  return (
                    <div
                      key={item.id}
                      ref={item.id === 'three_d' ? threeDRowRef : undefined}
                      className={styles.row}
                      data-discipline={item.id}
                      data-active={isActive ? 'true' : undefined}
                      tabIndex={0}
                      onPointerEnter={(e) => {
                        if (e.pointerType !== 'touch') setActiveId(item.id);
                      }}
                      onPointerLeave={(e) => {
                        if (e.pointerType !== 'touch') {
                          setActiveId((prev) => (prev === item.id ? null : prev));
                        }
                      }}
                      onPointerDown={(e) => {
                        if (e.pointerType === 'touch') {
                          setActiveId((prev) => (prev === item.id ? null : item.id));
                        }
                      }}
                      onFocus={(e) => {
                        if (e.currentTarget.matches(':focus-visible')) {
                          setActiveId(item.id);
                        }
                      }}
                      onBlur={() => {
                        setActiveId((prev) => (prev === item.id ? null : prev));
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Escape') {
                          setActiveId(null);
                        }
                      }}
                    >
                      <div
                        ref={(el) => {
                          rowRefs.current[idx] = el;
                        }}
                        className={styles.rowInner}
                      >
                        <DisciplineTitle
                          id={item.id}
                          title={item.title}
                          tiltRef={item.id === 'three_d' ? threeDTiltRef : undefined}
                        />
                        <p className={styles.description}>{item.description}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>
    </StackCover>
  );
}
