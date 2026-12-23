'use client';

import { useEffect, useRef, useState } from 'react';
import { Pause, Play } from 'lucide-react';
import { INTRO_ASSETS } from './intro-assets';
import type { IntroAudioCopy, IntroLocale } from './intro-types';
import styles from './Introduction.module.css';

export function IntroAudioCard({
  copy,
  locale,
}: {
  copy: IntroAudioCopy;
  locale: IntroLocale;
}) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);

  const src = locale === 'id' ? INTRO_ASSETS.audioId : INTRO_ASSETS.audioEn;
  const ready = INTRO_ASSETS.audioReady;

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return undefined;
    audio.pause();
    setPlaying(false);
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
    <div className={styles.audioRow}>
      <audio
        ref={audioRef}
        src={ready ? src : undefined}
        preload="metadata"
        onEnded={() => setPlaying(false)}
      />
      <button
        type="button"
        className={styles.audioPlayButton}
        onClick={() => void toggle()}
        disabled={!ready}
        aria-label={playing ? copy.pause : copy.play}
        title={ready ? (playing ? copy.pause : copy.play) : copy.pending}
      >
        {playing ? (
          <Pause size={14} aria-hidden="true" />
        ) : (
          <Play size={14} aria-hidden="true" />
        )}
        <span>{playing ? copy.pause : copy.play}</span>
      </button>
    </div>
  );
}
