'use client';

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import styles from './Footer.module.css';

const NAVBAR_HEIGHT = 60;

export function FooterReveal({ children }: { children: ReactNode }) {
  const footerRef = useRef<HTMLElement>(null);
  const [isSticky, setIsSticky] = useState(false);

  const evaluateSticky = useCallback(() => {
    const el = footerRef.current;
    if (!el) return;

    const isDesktop = window.matchMedia('(min-width: 1024px)').matches;
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (!isDesktop || prefersReduced) {
      setIsSticky(false);
      return;
    }

    const availableHeight = window.innerHeight - NAVBAR_HEIGHT;
    const footerHeight = el.getBoundingClientRect().height;
    setIsSticky(footerHeight <= availableHeight);
  }, []);

  useEffect(() => {
    const el = footerRef.current;
    if (!el) return;

    const mqDesktop = window.matchMedia('(min-width: 1024px)');
    const mqReduce = window.matchMedia('(prefers-reduced-motion: reduce)');

    evaluateSticky();

    const ro = new ResizeObserver(() => {
      evaluateSticky();
    });
    ro.observe(el);

    window.addEventListener('resize', evaluateSticky);
    mqDesktop.addEventListener('change', evaluateSticky);
    mqReduce.addEventListener('change', evaluateSticky);

    return () => {
      ro.disconnect();
      window.removeEventListener('resize', evaluateSticky);
      mqDesktop.removeEventListener('change', evaluateSticky);
      mqReduce.removeEventListener('change', evaluateSticky);
    };
  }, [evaluateSticky]);

  // Pastikan elemen footer yang menerima fokus keyboard tidak tertutup layer <main>.
  const handleFocusCapture = useCallback(() => {
    if (!isSticky) return;
    const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    if (window.scrollY < maxScroll - 2) {
      window.scrollTo({ top: maxScroll, behavior: 'auto' });
    }
  }, [isSticky]);

  return (
    <footer
      ref={footerRef}
      className={styles.footer}
      data-sticky={isSticky ? 'true' : 'false'}
      aria-label="Site footer"
      onFocusCapture={handleFocusCapture}
    >
      {children}
    </footer>
  );
}
