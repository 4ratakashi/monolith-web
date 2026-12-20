'use client';

import { useEffect, useState, type ReactNode } from 'react';
import Hairline from './Intro';
import styles from './IntroGate.module.css';

const INTRO_FONT = {
  fontFamily: 'InstrumentSerif, "Times New Roman", Times, serif',
};

export function IntroGate({ children }: { children: ReactNode }) {
  const [mounted, setMounted] = useState(false);
  const [revealed, setRevealed] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const pageClass = [styles.page];
  if (mounted && !revealed) pageClass.push(styles.pageIntro);
  if (mounted && revealed) pageClass.push(styles.pageRise);

  return (
    <>
      <Hairline font={INTRO_FONT} onComplete={() => setRevealed(true)} />
      <div className={pageClass.join(' ')}>{children}</div>
    </>
  );
}
