'use client';

import { type CSSProperties, useEffect, useRef, useState } from 'react';
import { AlertCircle, Check, Copy, Download, RotateCcw, X } from 'lucide-react';
import {
  DEFAULT_PARTICLE_CONFIG,
  PARTICLE_LIMITS,
  normalizeHex,
  type ParticleConfig,
} from './HeroParticleIcon';
import { downloadParticleZip, generateParticleSnippet } from './particle-export';
import styles from './HeroEditorSlot.module.css';

export interface HeroEditorCopy {
  panelLabel: string;
  closeAria: string;
  colorLabel: string;
  reset: string;
  resetAria: string;
  particlesHeading: string;
  effectsHeading: string;
  density: string;
  size: string;
  repulsion: string;
  glow: string;
  modeSolid: string;
  modeGradient: string;
  colorHex: string;
  colorStart: string;
  colorEnd: string;
  gradientAngle: string;
  copyCode: string;
  copied: string;
  copyFailed: string;
  downloadZip: string;
  downloaded: string;
}

type CopyState = 'idle' | 'copied' | 'failed';

function sliderFillStyle(value: number, min: number, max: number): CSSProperties {
  const pct = max > min ? ((value - min) / (max - min)) * 100 : 0;
  return { '--fill': `${Math.min(100, Math.max(0, pct))}%` } as CSSProperties;
}

export function HeroEditorSlot({
  active = true,
  config,
  copy,
  onChange,
  onReset,
  onClose,
}: {
  active?: boolean;
  config: ParticleConfig;
  copy: HeroEditorCopy;
  onChange: (patch: Partial<ParticleConfig>) => void;
  onReset: () => void;
  onClose?: () => void;
}) {
  const [hasEntered, setHasEntered] = useState(active);
  const [copyState, setCopyState] = useState<CopyState>('idle');
  const [downloaded, setDownloaded] = useState(false);
  const [resetTick, setResetTick] = useState(0);
  const [hexDraftA, setHexDraftA] = useState(config.customColor);
  const [hexDraftB, setHexDraftB] = useState(config.gradientEnd);
  const copyTimerRef = useRef<number | null>(null);
  const downloadTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (active) setHasEntered(true);
  }, [active]);

  useEffect(() => {
    setHexDraftA(config.customColor);
  }, [config.customColor]);

  useEffect(() => {
    setHexDraftB(config.gradientEnd);
  }, [config.gradientEnd]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
      if (downloadTimerRef.current) window.clearTimeout(downloadTimerRef.current);
    };
  }, []);

  const isGradient = config.colorMode === 'gradient';

  const isDefault =
    config.density === DEFAULT_PARTICLE_CONFIG.density &&
    config.size === DEFAULT_PARTICLE_CONFIG.size &&
    config.repulsion === DEFAULT_PARTICLE_CONFIG.repulsion &&
    config.glow === DEFAULT_PARTICLE_CONFIG.glow &&
    config.colorMode === DEFAULT_PARTICLE_CONFIG.colorMode &&
    config.gradientAngle === DEFAULT_PARTICLE_CONFIG.gradientAngle;

  const handleHexChange = (field: 'customColor' | 'gradientEnd', raw: string) => {
    if (field === 'customColor') setHexDraftA(raw);
    else setHexDraftB(raw);
    const valid = normalizeHex(raw);
    if (valid) onChange({ [field]: valid });
  };

  const handleHexBlur = (field: 'customColor' | 'gradientEnd') => {
    if (field === 'customColor') setHexDraftA(config.customColor);
    else setHexDraftB(config.gradientEnd);
  };

  const handleReset = () => {
    setResetTick((tick) => tick + 1);
    onReset();
  };

  const handleCopyCode = async () => {
    if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
    try {
      if (!navigator.clipboard?.writeText) {
        throw new Error('Clipboard API unavailable');
      }
      await navigator.clipboard.writeText(generateParticleSnippet(config));
      setCopyState('copied');
    } catch {
      setCopyState('failed');
    }
    copyTimerRef.current = window.setTimeout(() => setCopyState('idle'), 2200);
  };

  const handleDownloadZip = () => {
    if (downloadTimerRef.current) window.clearTimeout(downloadTimerRef.current);
    downloadParticleZip(config);
    setDownloaded(true);
    downloadTimerRef.current = window.setTimeout(() => setDownloaded(false), 1800);
  };

  const previewBackground = isGradient && config.customColor && config.gradientEnd
    ? `linear-gradient(${config.gradientAngle}deg, ${config.customColor}, ${config.gradientEnd})`
    : config.customColor || 'var(--color-text-primary)';

  const copyLabel =
    copyState === 'copied'
      ? copy.copied
      : copyState === 'failed'
        ? copy.copyFailed
        : copy.copyCode;

  return (
    <aside
      className={hasEntered ? `${styles.slot} ${styles.slotEntered}` : styles.slot}
      aria-label={copy.panelLabel}
    >
      <div className={styles.headerRow}>
        <div className={styles.headerLeft}>
          <span className={styles.groupLabel}>{copy.colorLabel}</span>
          <div className={styles.modeToggle} role="group" aria-label={copy.colorLabel}>
            <span
              className={
                isGradient ? `${styles.modeThumb} ${styles.modeThumbEnd}` : styles.modeThumb
              }
              aria-hidden="true"
            />
            <button
              type="button"
              className={
                !isGradient ? `${styles.modeButton} ${styles.modeButtonActive}` : styles.modeButton
              }
              aria-pressed={!isGradient}
              onClick={() => onChange({ colorMode: 'solid' })}
            >
              {copy.modeSolid}
            </button>
            <button
              type="button"
              className={
                isGradient ? `${styles.modeButton} ${styles.modeButtonActive}` : styles.modeButton
              }
              aria-pressed={isGradient}
              onClick={() => onChange({ colorMode: 'gradient' })}
            >
              {copy.modeGradient}
            </button>
          </div>
        </div>

        <div className={styles.headerActions}>
          <button
            type="button"
            className={styles.resetButton}
            onClick={handleReset}
            disabled={isDefault}
            aria-label={copy.resetAria}
          >
            <RotateCcw
              key={resetTick}
              className={resetTick > 0 ? `${styles.resetIcon} ${styles.resetSpin}` : styles.resetIcon}
              aria-hidden="true"
            />
            <span>{copy.reset}</span>
          </button>

          {onClose ? (
            <button
              type="button"
              className={styles.closeButton}
              onClick={onClose}
              aria-label={copy.closeAria}
            >
              <X className={styles.actionIcon} aria-hidden="true" />
            </button>
          ) : null}
        </div>
      </div>

      <div className={styles.colorRow}>
        <div className={styles.hexField}>
          <label htmlFor="hero-color-hex-a" className={styles.fieldLabel}>
            {isGradient ? copy.colorStart : copy.colorHex}
          </label>
          <div className={styles.hexInputRow}>
            <input
              type="color"
              className={styles.colorNative}
              aria-label={isGradient ? copy.colorStart : copy.colorHex}
              value={normalizeHex(config.customColor) ?? '#000000'}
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

        <div
          className={!isGradient ? `${styles.hexField} ${styles.fieldDisabled}` : styles.hexField}
          aria-disabled={!isGradient}
        >
          <label htmlFor="hero-color-hex-b" className={styles.fieldLabel}>
            {copy.colorEnd}
          </label>
          <div className={styles.hexInputRow}>
            <input
              type="color"
              className={styles.colorNative}
              aria-label={copy.colorEnd}
              value={normalizeHex(config.gradientEnd) ?? '#000000'}
              disabled={!isGradient}
              tabIndex={isGradient ? undefined : -1}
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
              disabled={!isGradient}
              tabIndex={isGradient ? undefined : -1}
              onChange={(event) => handleHexChange('gradientEnd', event.target.value)}
              onBlur={() => handleHexBlur('gradientEnd')}
            />
          </div>
        </div>

        <div
          className={!isGradient ? `${styles.angleField} ${styles.fieldDisabled}` : styles.angleField}
          aria-disabled={!isGradient}
        >
          <div className={styles.controlHeader}>
            <label htmlFor="hero-gradient-angle" className={styles.fieldLabel}>
              {copy.gradientAngle}
            </label>
            <output htmlFor="hero-gradient-angle" className={styles.controlValue}>
              {`${config.gradientAngle}°`}
            </output>
          </div>
          <div className={styles.angleControls}>
            <span
              className={styles.previewBar}
              style={{ backgroundImage: isGradient ? previewBackground : undefined, backgroundColor: !isGradient ? previewBackground : undefined }}
              aria-hidden="true"
            />
            <input
              id="hero-gradient-angle"
              type="range"
              className={styles.slider}
              style={sliderFillStyle(
                config.gradientAngle,
                PARTICLE_LIMITS.gradientAngle.min,
                PARTICLE_LIMITS.gradientAngle.max
              )}
              min={PARTICLE_LIMITS.gradientAngle.min}
              max={PARTICLE_LIMITS.gradientAngle.max}
              step={PARTICLE_LIMITS.gradientAngle.step}
              value={config.gradientAngle}
              disabled={!isGradient}
              tabIndex={isGradient ? undefined : -1}
              onChange={(event) => onChange({ gradientAngle: Number(event.target.value) })}
            />
          </div>
        </div>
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
              style={sliderFillStyle(
                config.density,
                PARTICLE_LIMITS.density.min,
                PARTICLE_LIMITS.density.max
              )}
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
              style={sliderFillStyle(
                config.size,
                PARTICLE_LIMITS.size.min,
                PARTICLE_LIMITS.size.max
              )}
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
              style={sliderFillStyle(
                config.repulsion,
                PARTICLE_LIMITS.repulsion.min,
                PARTICLE_LIMITS.repulsion.max
              )}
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
              style={sliderFillStyle(
                config.glow,
                PARTICLE_LIMITS.glow.min,
                PARTICLE_LIMITS.glow.max
              )}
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
        <button
          type="button"
          className={
            copyState === 'failed'
              ? `${styles.exportButton} ${styles.exportButtonError}`
              : copyState === 'copied'
                ? `${styles.exportButton} ${styles.exportButtonSuccess}`
                : styles.exportButton
          }
          onClick={handleCopyCode}
          aria-live="polite"
        >
          {copyState === 'copied' ? (
            <Check className={styles.actionIcon} aria-hidden="true" />
          ) : copyState === 'failed' ? (
            <AlertCircle className={styles.actionIcon} aria-hidden="true" />
          ) : (
            <Copy className={styles.actionIcon} aria-hidden="true" />
          )}
          <span>{copyLabel}</span>
        </button>

        <button
          type="button"
          className={
            downloaded
              ? `${styles.exportButton} ${styles.exportButtonSuccess}`
              : styles.exportButton
          }
          onClick={handleDownloadZip}
          aria-live="polite"
        >
          {downloaded ? (
            <Check className={styles.actionIcon} aria-hidden="true" />
          ) : (
            <Download className={styles.actionIcon} aria-hidden="true" />
          )}
          <span>{downloaded ? copy.downloaded : copy.downloadZip}</span>
        </button>
      </div>
    </aside>
  );
}
