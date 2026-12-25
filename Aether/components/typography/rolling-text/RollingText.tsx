import type { CSSProperties } from 'react';
import styles from './RollingText.module.css';

export interface RollingTextProps {
  text: string;
  className?: string;
}

export function RollingText({ text, className = '' }: RollingTextProps) {
  const chars = Array.from(text);

  return (
    <span className={`${styles.root} ${className}`.trim()}>
      <span className={styles.srOnly}>{text}</span>
      <span className={styles.track} aria-hidden="true">
        {chars.map((char, index) => {
          const isSpace = char === ' ';
          return (
            <span
              key={`${char}-${index}`}
              className={styles.charMask}
              style={{ '--char-index': index } as CSSProperties}
            >
              <span className={styles.layerTop}>{isSpace ? '\u00A0' : char}</span>
              <span className={styles.layerBottom}>{isSpace ? '\u00A0' : char}</span>
            </span>
          );
        })}
      </span>
    </span>
  );
}
