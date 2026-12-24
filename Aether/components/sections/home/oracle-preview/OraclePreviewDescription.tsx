'use client';

import { Fragment, useCallback, useEffect, useMemo, useRef, type RefObject } from 'react';
import styles from './OraclePreviewStage.module.css';

const DIM_OPACITY = 0.2;
const CHAR_FADE_WINDOW = 0.08;

export interface OraclePreviewDescriptionHandle {
  setProgress: (progress: number) => void;
}

export interface OraclePreviewDescriptionProps {
  text: string;
  staticMode: boolean;
  controlRef: RefObject<OraclePreviewDescriptionHandle | null>;
}

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

export function OraclePreviewDescription({
  text,
  staticMode,
  controlRef,
}: OraclePreviewDescriptionProps) {
  const charRefs = useRef<(HTMLSpanElement | null)[]>([]);

  const words = useMemo(() => {
    const tokens = text.trim().split(/\s+/).filter(Boolean);
    let cursor = 0;
    return tokens.map((word) => {
      const chars = Array.from(word).map((char) => {
        const index = cursor;
        cursor += 1;
        return { char, index };
      });
      return { word, chars };
    });
  }, [text]);

  const totalChars = useMemo(
    () => words.reduce((sum, item) => sum + item.chars.length, 0),
    [words],
  );

  const applyProgress = useCallback(
    (rawProgress: number) => {
      const progress = clamp(rawProgress, 0, 1);
      const count = totalChars;
      if (count === 0) return;

      const denominator = 1 - CHAR_FADE_WINDOW;
      for (let i = 0; i < count; i += 1) {
        const el = charRefs.current[i];
        if (!el) continue;
        const start = count <= 1 ? 0 : (i / (count - 1)) * denominator;
        const local = clamp((progress - start) / CHAR_FADE_WINDOW, 0, 1);
        const opacity = DIM_OPACITY + (1 - DIM_OPACITY) * local;
        el.style.opacity = opacity.toFixed(3);
      }
    },
    [totalChars],
  );

  useEffect(() => {
    controlRef.current = {
      setProgress: applyProgress,
    };

    if (staticMode) {
      applyProgress(1);
    } else {
      applyProgress(0);
    }

    return () => {
      controlRef.current = null;
    };
  }, [controlRef, staticMode, applyProgress]);

  charRefs.current.length = totalChars;

  return (
    <p className={styles.description}>
      <span className={styles.srOnly}>{text}</span>
      <span aria-hidden="true" className={styles.descriptionVisual}>
        {words.map((item, wordIdx) => (
          <Fragment key={`${item.word}-${wordIdx}`}>
            <span className={styles.descriptionWord}>
              {item.chars.map(({ char, index }) => (
                <span
                  key={index}
                  ref={(node) => {
                    charRefs.current[index] = node;
                  }}
                  className={styles.descriptionChar}
                  style={{ opacity: staticMode ? 1 : DIM_OPACITY }}
                >
                  {char}
                </span>
              ))}
            </span>
            {wordIdx < words.length - 1 ? ' ' : null}
          </Fragment>
        ))}
      </span>
    </p>
  );
}
