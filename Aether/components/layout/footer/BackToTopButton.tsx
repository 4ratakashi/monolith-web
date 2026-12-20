'use client';

import { ArrowUp } from 'lucide-react';
import styles from './Footer.module.css';

export function BackToTopButton({ label }: { label: string }) {
  const handleClick = () => {
    const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: prefersReduced ? 'auto' : 'smooth' });
  };

  return (
    <button type="button" className={styles.backToTop} onClick={handleClick}>
      <span>{label}</span>
      <ArrowUp size={14} aria-hidden="true" />
    </button>
  );
}
