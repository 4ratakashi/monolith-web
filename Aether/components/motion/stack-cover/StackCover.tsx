'use client';

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import ScrollTrigger from 'gsap/ScrollTrigger';
import styles from './StackCover.module.css';

gsap.registerPlugin(ScrollTrigger);

export interface StackCoverProps {
  id?: string;
  targetSelector: string;
  refreshPriority: number;
  zIndex?: number;
  dimTo?: number;
  scaleTo?: number;
  className?: string;
  onProgress?: (progress: number) => void;
  children: ReactNode;
}

export function StackCover({
  id,
  targetSelector,
  refreshPriority,
  zIndex = 2,
  dimTo = 0.4,
  scaleTo = 0.94,
  className,
  onProgress,
  children,
}: StackCoverProps) {
  const coverRef = useRef<HTMLDivElement>(null);
  const onProgressRef = useRef(onProgress);
  const [useStaticLayout, setUseStaticLayout] = useState(false);

  useEffect(() => {
    onProgressRef.current = onProgress;
  }, [onProgress]);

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

  useGSAP(
    () => {
      const coverEl = coverRef.current;
      const targetEl = document.querySelector<HTMLElement>(targetSelector);

      if (useStaticLayout) {
        if (targetEl) {
          gsap.set(targetEl, { clearProps: 'transform,opacity' });
        }
        onProgressRef.current?.(1);
        return;
      }

      if (!coverEl) return;

      const applyCover = (p: number) => {
        const clamped = Math.max(0, Math.min(1, p));
        if (targetEl) {
          gsap.set(targetEl, {
            scale: 1 - (1 - scaleTo) * clamped,
            opacity: 1 - (1 - dimTo) * clamped,
            transformOrigin: 'center top',
          });
        }
        onProgressRef.current?.(clamped);
      };

      const st = ScrollTrigger.create({
        id: id ?? `aether-stack-cover-${refreshPriority}`,
        trigger: coverEl,
        start: 'top bottom',
        end: 'top 60px',
        // Kunci langsung ke posisi frame naik agar tidak ada jeda kosong.
        scrub: true,
        invalidateOnRefresh: true,
        refreshPriority,
        onRefresh: (self) => {
          applyCover(self.progress);
        },
        onUpdate: (self) => {
          applyCover(self.progress);
        },
        onLeaveBack: () => {
          applyCover(0);
        },
        onLeave: () => {
          applyCover(1);
        },
      });

      applyCover(st.progress);

      return () => {
        st.kill();
        if (targetEl) {
          gsap.set(targetEl, { clearProps: 'transform,opacity' });
        }
      };
    },
    {
      dependencies: [useStaticLayout, targetSelector, refreshPriority, dimTo, scaleTo, id],
      revertOnUpdate: true,
    },
  );

  const style = { '--stack-z': zIndex } as CSSProperties;

  return (
    <div
      ref={coverRef}
      style={style}
      className={className ? `${styles.cover} ${className}` : styles.cover}
    >
      {children}
    </div>
  );
}
