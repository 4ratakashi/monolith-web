'use client';

import { RotateCcw } from 'lucide-react';
import {
  DEFAULT_PARTICLE_CONFIG,
  PARTICLE_LIMITS,
  type ParticleColorToken,
  type ParticleConfig,
} from './HeroParticleIcon';
import styles from './HeroEditorSlot.module.css';

export interface HeroEditorCopy {
  panelLabel: string;
  colorLabel: string;
  colorGroupLabel: string;
  colorPrimary: string;
  colorAccent: string;
  colorAtmosphere: string;
  reset: string;
  resetAria: string;
  particlesHeading: string;
  effectsHeading: string;
  density: string;
  size: string;
  repulsion: string;
  glow: string;
}

const COLOR_SWATCHES: Array<{ token: ParticleColorToken; cssVar: string }> = [
  { token: '--color-text-primary', cssVar: 'var(--color-text-primary)' },
  { token: '--color-accent-text', cssVar: 'var(--color-accent-text)' },
  { token: '--color-atmosphere', cssVar: 'var(--color-atmosphere)' },
];

export function HeroEditorSlot({
  config,
  copy,
  onChange,
  onReset,
}: {
  config: ParticleConfig;
  copy: HeroEditorCopy;
  onChange: (patch: Partial<ParticleConfig>) => void;
  onReset: () => void;
}) {
  const colorLabels: Record<ParticleColorToken, string> = {
    '--color-text-primary': copy.colorPrimary,
    '--color-accent-text': copy.colorAccent,
    '--color-atmosphere': copy.colorAtmosphere,
  };

  const isDefault =
    config.density === DEFAULT_PARTICLE_CONFIG.density &&
    config.size === DEFAULT_PARTICLE_CONFIG.size &&
    config.repulsion === DEFAULT_PARTICLE_CONFIG.repulsion &&
    config.glow === DEFAULT_PARTICLE_CONFIG.glow &&
    config.color === DEFAULT_PARTICLE_CONFIG.color;

  return (
    <aside className={styles.slot} aria-label={copy.panelLabel}>
      <div className={styles.headerRow}>
        <div className={styles.colorGroup}>
          <span className={styles.groupLabel}>{copy.colorLabel}</span>
          <div className={styles.swatchList} role="group" aria-label={copy.colorGroupLabel}>
            {COLOR_SWATCHES.map(({ token, cssVar }) => {
              const selected = config.color === token;
              return (
                <button
                  key={token}
                  type="button"
                  className={selected ? `${styles.swatch} ${styles.swatchActive}` : styles.swatch}
                  style={{ backgroundColor: cssVar }}
                  aria-label={colorLabels[token]}
                  aria-pressed={selected}
                  title={colorLabels[token]}
                  onClick={() => onChange({ color: token })}
                />
              );
            })}
          </div>
        </div>

        <button
          type="button"
          className={styles.resetButton}
          onClick={onReset}
          disabled={isDefault}
          aria-label={copy.resetAria}
        >
          <RotateCcw className={styles.resetIcon} aria-hidden="true" />
          <span>{copy.reset}</span>
        </button>
      </div>

      <div className={styles.columns}>
        <section className={styles.column} aria-labelledby="hero-editor-particles">
          <h3 id="hero-editor-particles" className={styles.columnHeading}>
            {copy.particlesHeading}
          </h3>

          <div className={styles.control}>
            <div className={styles.controlHeader}>
              <label htmlFor="hero-particle-density" className={styles.controlLabel}>
                {copy.density}
              </label>
              <output htmlFor="hero-particle-density" className={styles.controlValue}>
                {`${config.density}%`}
              </output>
            </div>
            <input
              id="hero-particle-density"
              type="range"
              className={styles.slider}
              min={PARTICLE_LIMITS.density.min}
              max={PARTICLE_LIMITS.density.max}
              step={PARTICLE_LIMITS.density.step}
              value={config.density}
              onChange={(event) => onChange({ density: Number(event.target.value) })}
            />
          </div>

          <div className={styles.control}>
            <div className={styles.controlHeader}>
              <label htmlFor="hero-particle-size" className={styles.controlLabel}>
                {copy.size}
              </label>
              <output htmlFor="hero-particle-size" className={styles.controlValue}>
                {`${config.size.toFixed(2)}×`}
              </output>
            </div>
            <input
              id="hero-particle-size"
              type="range"
              className={styles.slider}
              min={PARTICLE_LIMITS.size.min}
              max={PARTICLE_LIMITS.size.max}
              step={PARTICLE_LIMITS.size.step}
              value={config.size}
              onChange={(event) => onChange({ size: Number(event.target.value) })}
            />
          </div>
        </section>

        <section className={styles.column} aria-labelledby="hero-editor-effects">
          <h3 id="hero-editor-effects" className={styles.columnHeading}>
            {copy.effectsHeading}
          </h3>

          <div className={styles.control}>
            <div className={styles.controlHeader}>
              <label htmlFor="hero-particle-repulsion" className={styles.controlLabel}>
                {copy.repulsion}
              </label>
              <output htmlFor="hero-particle-repulsion" className={styles.controlValue}>
                {config.repulsion.toFixed(1)}
              </output>
            </div>
            <input
              id="hero-particle-repulsion"
              type="range"
              className={styles.slider}
              min={PARTICLE_LIMITS.repulsion.min}
              max={PARTICLE_LIMITS.repulsion.max}
              step={PARTICLE_LIMITS.repulsion.step}
              value={config.repulsion}
              onChange={(event) => onChange({ repulsion: Number(event.target.value) })}
            />
          </div>

          <div className={styles.control}>
            <div className={styles.controlHeader}>
              <label htmlFor="hero-particle-glow" className={styles.controlLabel}>
                {copy.glow}
              </label>
              <output htmlFor="hero-particle-glow" className={styles.controlValue}>
                {`${Math.round(config.glow * 100)}%`}
              </output>
            </div>
            <input
              id="hero-particle-glow"
              type="range"
              className={styles.slider}
              min={PARTICLE_LIMITS.glow.min}
              max={PARTICLE_LIMITS.glow.max}
              step={PARTICLE_LIMITS.glow.step}
              value={config.glow}
              onChange={(event) => onChange({ glow: Number(event.target.value) })}
            />
          </div>
        </section>
      </div>
    </aside>
  );
}
