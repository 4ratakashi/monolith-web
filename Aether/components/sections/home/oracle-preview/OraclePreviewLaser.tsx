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
};

export interface OraclePreviewLaserProps {
  surfaceRef: RefObject<HTMLElement | null>;
  controlRef: RefObject<LaserFlowHandle | null>;
  className?: string;
}

export function OraclePreviewLaser({
  surfaceRef,
  controlRef,
  className,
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
      dpr={2}
      intensity={1.35}
      beamWidth={1.15}
      flare={1.25}
      spread={1.1}
      spill={0.45}
      fog={0.14}
      dust={0.7}
      streaks={0.8}
      dots={0.5}
      pulse={0.6}
      speed={1.2}
      theme="dark"
    />
  );
}
