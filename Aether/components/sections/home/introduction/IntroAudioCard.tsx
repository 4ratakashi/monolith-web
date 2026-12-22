'use client';

import { useEffect, useRef, useState } from 'react';
import { Pause, Play } from 'lucide-react';
import VoicePill from '@/components/motion/voice-spill/VoicePill';
import { INTRO_ASSETS } from './intro-assets';
import type { IntroAudioCopy } from './intro-types';
import styles from './Introduction.module.css';

function formatTime(seconds: number) {
  if (!Number.isFinite(seconds) || seconds < 0) return '—:—';
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export function IntroAudioCard({ copy }: { copy: IntroAudioCopy }) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [current, setCurrent] = useState(0);
  const [duration, setDuration] = useState(0);

  const src = INTRO_ASSETS.audioEn;
  const ready = INTRO_ASSETS.audioReady;

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return undefined;
    audio.pause();
    setPlaying(false);
    setCurrent(0);
    audio.load();
    return undefined;
  }, [src]);

  const toggle = async () => {
    if (!ready) return;
    const audio = audioRef.current;
    if (!audio) return;
    if (playing) {
      audio.pause();
      setPlaying(false);
      return;
    }
    try {
      await audio.play();
      setPlaying(true);
    } catch {
      setPlaying(false);
    }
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

        {/* VoicePill — simulated waveform while audio plays */}
        <div className={styles.voicePillWrap}>
          <VoicePill
            size={32}
            shape="pill"
            reactive={playing ? 'simulated' : 'simulated'}
            mode="toggle"
            waveform={true}
            showTime={false}
            slideToCancel={false}
            disabled={!ready}
            accentColor="var(--color-accent-text)"
            background="transparent"
            ariaLabel={playing ? copy.pause : copy.play}
          />
        </div>

        <span className={styles.audioTime} aria-live="off">
          {formatTime(current)} / {formatTime(duration)}
        </span>
      </div>
    </div>
  );
}
