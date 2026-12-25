'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  DEFAULT_PARTICLE_CONFIG,
  resolveTokenHex,
  type ParticleConfig,
} from './HeroParticleIcon';

interface ParticleConfigContextValue {
  config: ParticleConfig;
  updateConfig: (patch: Partial<ParticleConfig>) => void;
  resetConfig: () => void;
}

const ParticleConfigContext = createContext<ParticleConfigContextValue | null>(null);

export function ParticleConfigProvider({ children }: { children: ReactNode }) {
  const [config, setConfig] = useState<ParticleConfig>(DEFAULT_PARTICLE_CONFIG);

  useEffect(() => {
    const primaryHex = resolveTokenHex('--color-text-primary');
    const accentHex = resolveTokenHex('--color-accent-text');
    if (primaryHex || accentHex) {
      setConfig((prev) => ({
        ...prev,
        customColor: prev.customColor || primaryHex,
        gradientEnd: prev.gradientEnd || accentHex,
      }));
    }
  }, []);

  const updateConfig = useCallback((patch: Partial<ParticleConfig>) => {
    setConfig((prev) => ({ ...prev, ...patch }));
  }, []);

  const resetConfig = useCallback(() => {
    setConfig({
      ...DEFAULT_PARTICLE_CONFIG,
      customColor: resolveTokenHex('--color-text-primary'),
      gradientEnd: resolveTokenHex('--color-accent-text'),
    });
  }, []);

  const value = useMemo(
    () => ({ config, updateConfig, resetConfig }),
    [config, updateConfig, resetConfig],
  );

  return (
    <ParticleConfigContext.Provider value={value}>
      {children}
    </ParticleConfigContext.Provider>
  );
}

export function useParticleConfig(): ParticleConfigContextValue {
  const ctx = useContext(ParticleConfigContext);
  if (!ctx) {
    return {
      config: DEFAULT_PARTICLE_CONFIG,
      updateConfig: () => {},
      resetConfig: () => {},
    };
  }
  return ctx;
}
