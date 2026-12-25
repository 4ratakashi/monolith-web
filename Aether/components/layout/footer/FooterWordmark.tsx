'use client';

import { useEffect, useState, type CSSProperties } from 'react';
import styles from './Footer.module.css';

const LETTERS = [
  { char: 'A', x: 8, width: 162 },
  { char: 'E', x: 186, width: 144 },
  { char: 'T', x: 342, width: 150 },
  { char: 'H', x: 504, width: 164 },
  { char: 'E', x: 684, width: 144 },
  { char: 'R', x: 840, width: 156 },
] as const;

export function FooterWordmark() {
  const [revealed, setRevealed] = useState(false);

  useEffect(() => {
    const mqReduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (mqReduce.matches) {
      setRevealed(true);
      return;
    }

    const checkScroll = () => {
      const scrollHeight = document.documentElement.scrollHeight;
      const viewportBottom = window.scrollY + window.innerHeight;
      const remaining = scrollHeight - viewportBottom;
      const triggerDistance = Math.max(420, window.innerHeight * 0.72);
      setRevealed(remaining <= triggerDistance);
    };

    checkScroll();
    window.addEventListener('scroll', checkScroll, { passive: true });
    window.addEventListener('resize', checkScroll, { passive: true });

    const handleReduceChange = () => {
      if (mqReduce.matches) setRevealed(true);
      else checkScroll();
    };
    mqReduce.addEventListener('change', handleReduceChange);

    return () => {
      window.removeEventListener('scroll', checkScroll);
      window.removeEventListener('resize', checkScroll);
      mqReduce.removeEventListener('change', handleReduceChange);
    };
  }, []);

  return (
    <div
      className={styles.wordmarkWrap}
      data-revealed={revealed ? 'true' : 'false'}
      aria-hidden="true"
    >
      <svg
        className={styles.wordmarkSvg}
        viewBox="0 0 1000 180"
        preserveAspectRatio="xMidYMid meet"
        focusable="false"
      >
        <defs>
          <clipPath id="aether-footer-wordmark-clip">
            <rect x="0" y="0" width="1000" height="172" />
          </clipPath>
        </defs>
        <g clipPath="url(#aether-footer-wordmark-clip)">
          {LETTERS.map((letter, idx) => (
            <text
              key={`${letter.char}-${idx}`}
              x={letter.x + letter.width / 2}
              y="156"
              textAnchor="middle"
              textLength={letter.width}
              lengthAdjust="spacingAndGlyphs"
              className={styles.wordmarkLetter}
              style={{ '--letter-index': idx } as CSSProperties}
            >
              {letter.char}
            </text>
          ))}
        </g>
      </svg>
    </div>
  );
}
