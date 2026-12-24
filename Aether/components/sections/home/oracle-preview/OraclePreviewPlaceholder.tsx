import { StackCover } from '@/components/motion/stack-cover/StackCover';
import styles from './OraclePreviewPlaceholder.module.css';

interface OraclePreviewPlaceholderProps {
  index: string;
  label: string;
  title: string;
}

export function OraclePreviewPlaceholder({
  index,
  label,
  title,
}: OraclePreviewPlaceholderProps) {
  return (
    <StackCover
      id="aether-oracle-preview-cover"
      targetSelector='[data-stack-target="disciplines"]'
      refreshPriority={-4}
      zIndex={3}
    >
      <section
        id="oracle-preview"
        className={styles.section}
        aria-labelledby="oracle-preview-placeholder-heading"
      >
        <p className={styles.label}>
          {index} — {label}
        </p>
        <h2 id="oracle-preview-placeholder-heading" className={styles.title}>
          {title}
        </h2>
        <p className={styles.note}>Placeholder — Section 05</p>
      </section>
    </StackCover>
  );
}
