'use client';

import {
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import { Pause, Play } from 'lucide-react';
import { useReducedMotion } from 'framer-motion';
import { INTRO_ASSETS } from './intro-assets';
import type { IntroAudioCopy, IntroLocale } from './intro-types';
import styles from './Introduction.module.css';

declare global {
  interface Window {
    webkitAudioContext?: typeof AudioContext;
  }
}

function formatTime(seconds: number) {
  if (!Number.isFinite(seconds) || seconds < 0) return '—:—';
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export function IntroAudioCard({
  copy,
  locale,
}: {
  copy: IntroAudioCopy;
  locale: IntroLocale;
}) {
  const reduce = useReducedMotion();
  const audioRef = useRef<HTMLAudioElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef(0);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const ctxRef = useRef<AudioContext | null>(null);
  const sourceRef = useRef<MediaElementAudioSourceNode | null>(null);
  const [lang, setLang] = useState<IntroLocale>(locale);
  const [playing, setPlaying] = useState(false);
  const [current, setCurrent] = useState(0);
  const [duration, setDuration] = useState(0);

  const src = lang === 'id' ? INTRO_ASSETS.audioId : INTRO_ASSETS.audioEn;
  const transcript =
    lang === 'id' ? copy.transcriptId : copy.transcriptEn;
  const ready = INTRO_ASSETS.audioReady;

  useEffect(() => {
    setLang(locale);
  }, [locale]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return undefined;
    audio.pause();
    setPlaying(false);
    setCurrent(0);
    audio.load();
    return undefined;
  }, [src]);

  useEffect(() => {
    return () => {
      cancelAnimationFrame(rafRef.current);
      void ctxRef.current?.close();
      ctxRef.current = null;
      analyserRef.current = null;
      sourceRef.current = null;
    };
  }, []);

  const ensureGraph = async () => {
    const audio = audioRef.current;
    if (!audio || !ready) return null;
    if (!ctxRef.current) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return null;
      ctxRef.current = new Ctx();
    }
    const ctx = ctxRef.current;
    if (ctx.state === 'suspended') await ctx.resume();
    if (!sourceRef.current) {
      sourceRef.current = ctx.createMediaElementSource(audio);
      analyserRef.current = ctx.createAnalyser();
      analyserRef.current.fftSize = 64;
      sourceRef.current.connect(analyserRef.current);
      analyserRef.current.connect(ctx.destination);
    }
    return analyserRef.current;
  };

  const drawWave = (active: boolean) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cssW = canvas.clientWidth;
    const cssH = canvas.clientHeight;
    if (canvas.width !== Math.floor(cssW * dpr) || canvas.height !== Math.floor(cssH * dpr)) {
      canvas.width = Math.floor(cssW * dpr);
      canvas.height = Math.floor(cssH * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, cssW, cssH);

    const bars = 28;
    const gap = 3;
    const barW = (cssW - gap * (bars - 1)) / bars;
    const ink = getComputedStyle(canvas).getPropertyValue('--wave-ink').trim() ||
      'currentColor';
    ctx.fillStyle = ink;

    let levels: number[] = [];
    const analyser = analyserRef.current;
    if (active && analyser && !reduce) {
      const data = new Uint8Array(analyser.frequencyBinCount);
      analyser.getByteFrequencyData(data);
      levels = Array.from({ length: bars }, (_, i) => {
        const sample = data[Math.floor((i / bars) * data.length)] ?? 0;
        return 0.12 + (sample / 255) * 0.88;
      });
    } else {
      levels = Array.from({ length: bars }, (_, i) => {
        const base = 0.22 + ((i % 5) / 5) * 0.35;
        return reduce || !active ? base * 0.55 : base;
      });
    }

    levels.forEach((level, i) => {
      const h = Math.max(2, level * cssH);
      const x = i * (barW + gap);
      const y = (cssH - h) / 2;
      ctx.fillRect(x, y, Math.max(1, barW), h);
    });
  };

  useEffect(() => {
    const tick = () => {
      drawWave(playing);
      rafRef.current = requestAnimationFrame(tick);
    };
    if (playing && !reduce) {
      rafRef.current = requestAnimationFrame(tick);
    } else {
      drawWave(false);
    }
    return () => cancelAnimationFrame(rafRef.current);
  // drawWave reads canvas/analyser refs; deps cover playback state only.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing, reduce, lang]);

  const toggle = async () => {
    if (!ready) return;
    const audio = audioRef.current;
    if (!audio) return;
    if (playing) {
      audio.pause();
      setPlaying(false);
      return;
    }
    await ensureGraph();
    try {
      await audio.play();
      setPlaying(true);
    } catch {
      setPlaying(false);
    }
  };

  const switchLang = (next: IntroLocale) => {
    if (next === lang) return;
    const audio = audioRef.current;
    audio?.pause();
    setPlaying(false);
    setLang(next);
  };

  const onSeek = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    if (!ready || !duration) return;
    const audio = audioRef.current;
    const canvas = canvasRef.current;
    if (!audio || !canvas) return;
    const rect = canvas.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
    audio.currentTime = ratio * duration;
    setCurrent(audio.currentTime);
  };

  return (
    <div className={styles.audioCard}>
      <audio
        ref={audioRef}
        src={ready ? src : undefined}
        preload="metadata"
        onTimeUpdate={() => setCurrent(audioRef.current?.currentTime ?? 0)}
        onLoadedMetadata={() => setDuration(audioRef.current?.duration ?? 0)}
        onEnded={() => setPlaying(false)}
      />

      <div className={styles.audioTop}>
        <button
          type="button"
          className={styles.playButton}
          onClick={() => void toggle()}
          disabled={!ready}
          aria-label={playing ? copy.pause : copy.play}
        >
          {playing ? (
            <Pause size={16} aria-hidden="true" />
          ) : (
            <Play size={16} aria-hidden="true" />
          )}
        </button>

        <canvas
          ref={canvasRef}
          className={styles.waveCanvas}
          aria-hidden="true"
          onPointerDown={onSeek}
        />

        <span className={styles.audioTime} aria-live="off">
          {formatTime(current)} / {formatTime(duration)}
        </span>
      </div>

      <div
        className={styles.langToggle}
        role="group"
        aria-label={copy.langAria}
      >
        <button
          type="button"
          className={styles.langButton}
          aria-pressed={lang === 'en'}
          onClick={() => switchLang('en')}
        >
          {copy.langEn}
        </button>
        <button
          type="button"
          className={styles.langButton}
          aria-pressed={lang === 'id'}
          onClick={() => switchLang('id')}
        >
          {copy.langId}
        </button>
      </div>

      <div className={styles.transcript}>
        <span className={styles.transcriptLabel}>{copy.transcriptLabel}</span>
        <p className={styles.transcriptBody}>
          {transcript.trim() || copy.pending}
        </p>
      </div>
    </div>
  );
}
