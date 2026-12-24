'use client';

import {
  useCallback,
  useMemo,
  useRef,
  useState,
  type AnimationEvent,
  type CSSProperties,
} from 'react';
import gsap from 'gsap';
import { StackCover } from '@/components/motion/stack-cover/StackCover';
import { ease } from '@/lib/motion';
import creativityPlaceholder from '../../../../../Packages/assets/placeholder/creativity.png';
import developmentPlaceholder from '../../../../../Packages/assets/placeholder/development.png';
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

type RowPhase = 'idle' | 'enter' | 'exit';
type RowDir = 'rtl' | 'ltr';

const BLOCK_SWAP_ENTER_S = 0.6;
const BLOCK_SWAP_EXIT_S = 0.42;

const ROW_DIRECTIONS: Record<DisciplineItem['id'], RowDir> = {
  developer: 'rtl',
  three_d: 'ltr',
  illustration: 'rtl',
  graphic_design: 'ltr',
};

/** PLACEHOLDER: hanya 2 gambar di Packages/assets/placeholder, dipakai bergantian. */
const PLACEHOLDER_IMAGES: Record<DisciplineItem['id'], string> = {
  developer: developmentPlaceholder.src,
  three_d: creativityPlaceholder.src,
  illustration: developmentPlaceholder.src,
  graphic_design: creativityPlaceholder.src,
};

const INITIAL_PHASES: Record<DisciplineItem['id'], RowPhase> = {
  developer: 'idle',
  three_d: 'idle',
  illustration: 'idle',
  graphic_design: 'idle',
};

export function DisciplinesStage({ title, subtitle, items }: DisciplinesStageProps) {
  const rowRefs = useRef<Array<HTMLDivElement | null>>([]);
  const [activeId, setActiveId] = useState<DisciplineItem['id'] | null>(null);
  const [phases, setPhases] = useState<Record<DisciplineItem['id'], RowPhase>>(INITIAL_PHASES);

  const motionVars = useMemo(
    () =>
      ({
        '--discipline-enter-ms': `${BLOCK_SWAP_ENTER_S * 1000}ms`,
        '--discipline-exit-ms': `${BLOCK_SWAP_EXIT_S * 1000}ms`,
        '--discipline-enter-ease': `cubic-bezier(${ease.bootReveal.join(', ')})`,
        '--discipline-exit-ease': `cubic-bezier(${ease.exit.join(', ')})`,
      }) as CSSProperties,
    [],
  );

  const activate = useCallback((nextId: DisciplineItem['id'] | null) => {
    setActiveId((prev) => {
      if (prev === nextId) return prev;
      setPhases((current) => {
        const updated = { ...current };
        if (prev) updated[prev] = 'exit';
        if (nextId) updated[nextId] = 'enter';
        return updated;
      });
      return nextId;
    });
  }, []);

  const deactivate = useCallback((targetId: DisciplineItem['id']) => {
    setActiveId((prev) => {
      if (prev !== targetId) return prev;
      setPhases((current) =>
        current[targetId] === 'idle' ? current : { ...current, [targetId]: 'exit' },
      );
      return null;
    });
  }, []);

  const handleSwapEnd = useCallback(
    (id: DisciplineItem['id']) => (e: AnimationEvent<HTMLDivElement>) => {
      if (e.target !== e.currentTarget) return;
      setPhases((current) => {
        if (current[id] !== 'exit') return current;
        return { ...current, [id]: 'idle' };
      });
    },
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
                  const phase = phases[item.id];
                  const dir = ROW_DIRECTIONS[item.id];

                  return (
                    <div
                      key={item.id}
                      className={styles.row}
                      data-discipline={item.id}
                      data-dir={dir}
                      data-phase={phase}
                      data-active={isActive ? 'true' : undefined}
                      tabIndex={0}
                      onPointerEnter={(e) => {
                        if (e.pointerType !== 'touch') activate(item.id);
                      }}
                      onPointerLeave={(e) => {
                        if (e.pointerType !== 'touch') deactivate(item.id);
                      }}
                      onPointerDown={(e) => {
                        if (e.pointerType === 'touch') {
                          activate(isActive ? null : item.id);
                        }
                      }}
                      onFocus={(e) => {
                        if (e.currentTarget.matches(':focus-visible')) {
                          activate(item.id);
                        }
                      }}
                      onBlur={() => {
                        deactivate(item.id);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Escape') {
                          activate(null);
                        }
                      }}
                    >
                      <div className={styles.mediaWrap} aria-hidden="true">
                        {/* PLACEHOLDER: gambar bergantian dari Packages/assets/placeholder */}
                        <img
                          src={PLACEHOLDER_IMAGES[item.id]}
                          alt=""
                          className={styles.mediaImg}
                          loading="eager"
                          decoding="async"
                        />
                        <div className={styles.mediaScrim} />
                      </div>

                      <div
                        className={styles.swapBlock}
                        aria-hidden="true"
                        onAnimationEnd={handleSwapEnd(item.id)}
                      />

                      <div
                        ref={(el) => {
                          rowRefs.current[idx] = el;
                        }}
                        className={styles.rowInner}
                      >
                        <h3 className={styles.name}>{item.title}</h3>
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
