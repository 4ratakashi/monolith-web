'use client';

import { useEffect, useState } from 'react';
import { Check, Copy, Download, Plus, RotateCcw } from 'lucide-react';
import {
  DEFAULT_PARTICLE_CONFIG,
  PARTICLE_LIMITS,
  normalizeHex,
  type ParticleColorToken,
  type ParticleConfig,
} from './HeroParticleIcon';
import { downloadParticleZip, generateParticleSnippet } from './particle-export';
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
  customColor: string;
  modeSolid: string;
  modeGradient: string;
  colorHex: string;
  colorStart: string;
  colorEnd: string;
  gradientAngle: string;
  copyCode: string;
  copied: string;
  downloadZip: string;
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
  const [customOpen, setCustomOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [hexDraftA, setHexDraftA] = useState(config.customColor);
  const [hexDraftB, setHexDraftB] = useState(config.gradientEnd);

  useEffect(() => {
    setHexDraftA(config.customColor);
  }, [config.customColor]);

  useEffect(() => {
    setHexDraftB(config.gradientEnd);
  }, [config.gradientEnd]);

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
    config.color === DEFAULT_PARTICLE_CONFIG.color &&
    config.colorMode === DEFAULT_PARTICLE_CONFIG.colorMode &&
    config.gradientAngle === DEFAULT_PARTICLE_CONFIG.gradientAngle;

  const isCustomActive = config.color === 'custom' || config.colorMode === 'gradient';

  const handleHexChange = (field: 'customColor' | 'gradientEnd', raw: string) => {
    if (field === 'customColor') setHexDraftA(raw);
    else setHexDraftB(raw);
    const valid = normalizeHex(raw);
    if (valid) {
      onChange({
        [field]: valid,
        color: field === 'customColor' || config.colorMode === 'gradient' ? 'custom' : config.color,
      });
    }
  };

  const handleHexBlur = (field: 'customColor' | 'gradientEnd') => {
    if (field === 'customColor') setHexDraftA(config.customColor);
    else setHexDraftB(config.gradientEnd);
  };

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(generateParticleSnippet(config));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const gradientPreview =
    config.customColor && config.gradientEnd
      ? `linear-gradient(${config.gradientAngle}deg, ${config.customColor}, ${config.gradientEnd})`
      : 'var(--color-accent-text)';

  return (
    <aside className={styles.slot} aria-label={copy.panelLabel}>
      <div className={styles.headerRow}>
        <div className={styles.colorGroup}>
          <span className={styles.groupLabel}>{copy.colorLabel}</span>
          <div className={styles.swatchList} role="group" aria-label={copy.colorGroupLabel}>
            {COLOR_SWATCHES.map(({ token, cssVar }) => {
              const selected = config.colorMode === 'solid' && config.color === token;
              return (
                <button
                  key={token}
                  type="button"
                  className={selected ? `${styles.swatch} ${styles.swatchActive}` : styles.swatch}
                  style={{ backgroundColor: cssVar }}
                  aria-label={colorLabels[token]}
                  aria-pressed={selected}
                  title={colorLabels[token]}
                  onClick={() => onChange({ color: token, colorMode: 'solid' })}
                />
              );
            })}
            <button
              type="button"
              className={
                isCustomActive || customOpen
                  ? `${styles.customToggle} ${styles.customToggleActive}`
                  : styles.customToggle
              }
              style={
                isCustomActive
                  ? {
                      backgroundImage:
                        config.colorMode === 'gradient' ? gradientPreview : undefined,
                      backgroundColor:
                        config.colorMode === 'solid' && config.customColor
                          ? config.customColor
                          : undefined,
                    }
                  : undefined
              }
              aria-label={copy.customColor}
              aria-expanded={customOpen}
              title={copy.customColor}
              onClick={() => setCustomOpen((open) => !open)}
            >
              <Plus className={styles.plusIcon} aria-hidden="true" />
            </button>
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

      {customOpen ? (
        <div className={styles.colorDrawer}>
          <div className={styles.modeToggle} role="group" aria-label={copy.colorLabel}>
            <button
              type="button"
              className={
                config.colorMode === 'solid'
                  ? `${styles.modeButton} ${styles.modeButtonActive}`
                  : styles.modeButton
              }
              aria-pressed={config.colorMode === 'solid'}
              onClick={() => onChange({ colorMode: 'solid', color: 'custom' })}
            >
              {copy.modeSolid}
            </button>
            <button
              type="button"
              className={
                config.colorMode === 'gradient'
                  ? `${styles.modeButton} ${styles.modeButtonActive}`
                  : styles.modeButton
              }
              aria-pressed={config.colorMode === 'gradient'}
              onClick={() => onChange({ colorMode: 'gradient', color: 'custom' })}
            >
              {copy.modeGradient}
            </button>
          </div>

          <div className={styles.hexGrid}>
            <div className={styles.hexField}>
              <label htmlFor="hero-color-hex-a" className={styles.controlLabel}>
                {config.colorMode === 'gradient' ? copy.colorStart : copy.colorHex}
              </label>
              <div className={styles.hexInputRow}>
                <input
                  type="color"
                  className={styles.colorNative}
                  aria-label={config.colorMode === 'gradient' ? copy.colorStart : copy.colorHex}
                  value={normalizeHex(config.customColor) ?? undefined}
                  onChange={(event) => handleHexChange('customColor', event.target.value)}
                />
                <input
                  id="hero-color-hex-a"
                  type="text"
                  className={styles.hexInput}
                  value={hexDraftA}
                  maxLength={7}
                  spellCheck={false}
                  autoComplete="off"
                  onChange={(event) => handleHexChange('customColor', event.target.value)}
                  onBlur={() => handleHexBlur('customColor')}
                />
              </div>
            </div>

            {config.colorMode === 'gradient' ? (
              <div className={styles.hexField}>
                <label htmlFor="hero-color-hex-b" className={styles.controlLabel}>
                  {copy.colorEnd}
                </label>
                <div className={styles.hexInputRow}>
                  <input
                    type="color"
                    className={styles.colorNative}
                    aria-label={copy.colorEnd}
                    value={normalizeHex(config.gradientEnd) ?? undefined}
                    onChange={(event) => handleHexChange('gradientEnd', event.target.value)}
                  />
                  <input
                    id="hero-color-hex-b"
                    type="text"
                    className={styles.hexInput}
                    value={hexDraftB}
                    maxLength={7}
                    spellCheck={false}
                    autoComplete="off"
                    onChange={(event) => handleHexChange('gradientEnd', event.target.value)}
                    onBlur={() => handleHexBlur('gradientEnd')}
                  />
                </div>
              </div>
            ) : null}
          </div>

          {config.colorMode === 'gradient' ? (
            <div className={styles.control}>
              <div className={styles.gradientPreview} style={{ backgroundImage: gradientPreview }} />
              <div className={styles.controlHeader}>
                <label htmlFor="hero-gradient-angle" className={styles.controlLabel}>
                  {copy.gradientAngle}
                </label>
                <output htmlFor="hero-gradient-angle" className={styles.controlValue}>
                  {`${config.gradientAngle}°`}
                </output>
              </div>
              <input
                id="hero-gradient-angle"
                type="range"
                className={styles.slider}
                min={PARTICLE_LIMITS.gradientAngle.min}
                max={PARTICLE_LIMITS.gradientAngle.max}
                step={PARTICLE_LIMITS.gradientAngle.step}
                value={config.gradientAngle}
                onChange={(event) => onChange({ gradientAngle: Number(event.target.value) })}
              />
            </div>
          ) : null}
        </div>
      ) : null}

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

      <div className={styles.exportRow}>
        <button type="button" className={styles.exportButton} onClick={handleCopyCode}>
          {copied ? (
            <Check className={styles.resetIcon} aria-hidden="true" />
          ) : (
            <Copy className={styles.resetIcon} aria-hidden="true" />
          )}
          <span>{copied ? copy.copied : copy.copyCode}</span>
        </button>

        <button
          type="button"
          className={styles.exportButton}
          onClick={() => downloadParticleZip(config)}
        >
          <Download className={styles.resetIcon} aria-hidden="true" />
          <span>{copy.downloadZip}</span>
        </button>
      </div>
    </aside>
  );
}
