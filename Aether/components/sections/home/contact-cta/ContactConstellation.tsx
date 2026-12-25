'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { HeroParticleIcon } from '@/components/sections/home/hero/HeroParticleIcon';
import { useParticleConfig } from '@/components/sections/home/hero/ParticleConfigProvider';
import styles from './ContactCta.module.css';

interface ContactConstellationProps {
  channelIds: string[];
  activeChannelId: string | null;
  disabled?: boolean;
}

const VIEW_SIZE = 320;
const CENTER = VIEW_SIZE / 2;
const INNER_ORBIT_R = 62;
const OUTER_ORBIT_R = 112;

interface StarNode {
  id: string;
  x: number;
  y: number;
  lineLength: number;
  angleDeg: number;
}

function buildStarNodes(channelIds: string[]): StarNode[] {
  const count = channelIds.length;
  if (count === 0) return [];

  return channelIds.map((id, idx) => {
    const angleDeg = -90 + (360 / count) * idx;
    const angleRad = (angleDeg * Math.PI) / 180;
    const radius = idx % 2 === 0 ? OUTER_ORBIT_R : INNER_ORBIT_R + 24;
    return {
      id,
      x: CENTER + Math.cos(angleRad) * radius,
      y: CENTER + Math.sin(angleRad) * radius,
      lineLength: radius,
      angleDeg,
    };
  });
}

export function ContactConstellation({
  channelIds,
  activeChannelId,
  disabled = false,
}: ContactConstellationProps) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const { config } = useParticleConfig();
  const [inView, setInView] = useState(true);
  const [nearViewport, setNearViewport] = useState(false);
  const [tabVisible, setTabVisible] = useState(true);

  const stars = useMemo(() => buildStarNodes(channelIds), [channelIds]);

  useEffect(() => {
    const el = wrapperRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setNearViewport(true);
      return;
    }

    const nearIo = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) {
          setNearViewport(entry.isIntersecting);
        }
      },
      { rootMargin: '300px 0px', threshold: 0 },
    );
    nearIo.observe(el);

    if (disabled) {
      return () => {
        nearIo.disconnect();
      };
    }

    const io = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) setInView(entry.isIntersecting);
      },
      { threshold: 0.05 },
    );
    io.observe(el);

    const handleVisibility = () => {
      setTabVisible(!document.hidden);
    };
    handleVisibility();
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      nearIo.disconnect();
      io.disconnect();
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [disabled]);

  const isPaused = disabled || !inView || !tabVisible;

  return (
    <div
      ref={wrapperRef}
      className={styles.constellationWrap}
      data-paused={isPaused ? 'true' : 'false'}
      aria-hidden="true"
    >
      <svg
        className={styles.constellationSvg}
        viewBox={`0 0 ${VIEW_SIZE} ${VIEW_SIZE}`}
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        focusable="false"
      >
        <g className={styles.orbitRingGroup}>
          <circle
            cx={CENTER}
            cy={CENTER}
            r={OUTER_ORBIT_R}
            className={styles.orbitLine}
            vectorEffect="non-scaling-stroke"
          />
          <circle
            cx={CENTER}
            cy={CENTER}
            r={INNER_ORBIT_R}
            className={styles.orbitLineSubtle}
            vectorEffect="non-scaling-stroke"
          />
          <circle
            cx={CENTER}
            cy={CENTER}
            r={INNER_ORBIT_R + 24}
            className={styles.orbitLineDashed}
            vectorEffect="non-scaling-stroke"
          />
        </g>

        <g className={styles.constellationNodes}>
          {stars.map((star) => {
            const isActive = activeChannelId === star.id;
            return (
              <g key={star.id} data-star-active={isActive ? 'true' : 'false'}>
                <g
                  transform={`translate(${CENTER} ${CENTER}) rotate(${star.angleDeg.toFixed(2)})`}
                >
                  <line
                    x1={0}
                    y1={0}
                    x2={star.lineLength}
                    y2={0}
                    className={styles.starLinkLine}
                    vectorEffect="non-scaling-stroke"
                  />
                </g>

                <g transform={`translate(${star.x.toFixed(2)} ${star.y.toFixed(2)})`}>
                  <path
                    d="M0 -8 L1.85 -1.85 L8 0 L1.85 1.85 L0 8 L-1.85 1.85 L-8 0 L-1.85 -1.85 Z"
                    className={styles.starGlyph}
                  />
                </g>
              </g>
            );
          })}
        </g>
      </svg>

      {nearViewport ? (
        <div className={styles.constellationParticleLayer}>
          <HeroParticleIcon
            active
            config={config}
            className={styles.constellationParticleHost}
            canvasClassName={styles.constellationParticleCanvas}
          />
        </div>
      ) : null}
    </div>
  );
}
