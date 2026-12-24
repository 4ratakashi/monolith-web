'use client';

import { useCallback, useRef } from 'react';
import gsap from 'gsap';
import { StackCover } from '@/components/motion/stack-cover/StackCover';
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

export function DisciplinesStage({ title, subtitle, items }: DisciplinesStageProps) {
  const rowRefs = useRef<Array<HTMLDivElement | null>>([]);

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
                {items.map((item, idx) => (
                  <div
                    key={item.id}
                    className={styles.row}
                    data-discipline={item.id}
                  >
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
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>
    </StackCover>
  );
}
