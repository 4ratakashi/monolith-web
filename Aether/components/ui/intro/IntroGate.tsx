'use client';

import { createContext, useContext, useState, type ReactNode } from 'react';
import Hairline from './Intro';

const INTRO_FONT = {
  fontFamily: 'InstrumentSerif, "Times New Roman", Times, serif',
};

const IntroRevealContext = createContext(false);

export function useIntroReveal(): boolean {
  return useContext(IntroRevealContext);
}

export function IntroGate({ children }: { children: ReactNode }) {
  const [revealStarted, setRevealStarted] = useState(false);

  return (
    <IntroRevealContext.Provider value={revealStarted}>
      <Hairline font={INTRO_FONT} onComplete={() => setRevealStarted(true)} />
      {children}
    </IntroRevealContext.Provider>
  );
}
