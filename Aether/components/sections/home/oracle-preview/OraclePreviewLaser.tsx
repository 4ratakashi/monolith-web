'use client';

import { useCallback, useEffect, useState, type RefObject } from 'react';
import {
  LaserFlow,
  type LaserFlowHandle,
  type LaserFlowScrollState,
} from '@/components/motion/laser-flow/LaserFlow';

const INITIAL_SCROLL_STATE: LaserFlowScrollState = {
  drop: 0,
  bloom: 0,
  flash: 0,
  beam: 1,
  settled: true,
};

export interface OraclePreviewLaserProps {
  surfaceRef: RefObject<HTMLElement | null>;
  controlRef: RefObject<LaserFlowHandle | null>;
  className?: string;
  onReady?: () => void;
}

export function OraclePreviewLaser({
  surfaceRef,
  controlRef,
  className,
  onReady,
}: OraclePreviewLaserProps) {
  const [tokenColor, setTokenColor] = useState<string | null>(null);
  const [unavailable, setUnavailable] = useState(false);

  useEffect(() => {
    const computed = getComputedStyle(document.documentElement)
      .getPropertyValue('--color-accent-text')
      .trim();

    if (!computed) {
      setUnavailable(true);
      return;
    }

    setTokenColor(computed);
  }, []);

  const handleUnavailable = useCallback(() => {
    setUnavailable(true);
  }, []);

  useEffect(() => {
    if (!unavailable && tokenColor) {
      onReady?.();
    }
  }, [unavailable, tokenColor, onReady]);

  if (unavailable || !tokenColor) {
    return null;
  }

  return (
    <LaserFlow
      surfaceRef={surfaceRef}
      controlRef={controlRef}
      initialScrollState={INITIAL_SCROLL_STATE}
      onUnavailable={handleUnavailable}
      className={className}
      beamPosition={0.5}
      color={tokenColor}
      intro={false}
      mouseInteraction={false}
      dpr={1}
      resolutionScale={0.5}
      fps={30}
      intensity={1.25}
      beamWidth={1.1}
      flare={1.35}
      spread={1.4}
      spill={0.65}
      fog={0}
      dust={0.55}
      streaks={0.65}
      dots={0.35}
      pulse={0.5}
      speed={1.15}
      theme="dark"
    />
  );
}
