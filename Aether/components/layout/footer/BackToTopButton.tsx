'use client';

import type { CSSProperties } from 'react';
import { ArrowUp } from 'lucide-react';
import styles from './Footer.module.css';

export function BackToTopButton({ label }: { label: string }) {
  const chars = Array.from(label);

  const handleClick = () => {
    const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: prefersReduced ? 'auto' : 'smooth' });
  };

  return (
    <button
      type="button"
      className={styles.backToTop}
      onClick={handleClick}
      aria-label={label}
    >
      <span className={styles.backToTopText} aria-hidden="true">
        {chars.map((char, index) => (
          <span
            key={`${char}-${index}`}
            className={styles.backToTopChar}
            style={{ '--char-index': index } as CSSProperties}
          >
            {char === ' ' ? '\u00A0' : char}
          </span>
        ))}
      </span>
      <span className={styles.backToTopArrow} aria-hidden="true">
        <ArrowUp size={15} />
      </span>
    </button>
  );
}
