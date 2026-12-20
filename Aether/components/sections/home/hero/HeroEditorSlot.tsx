import styles from './HeroEditorSlot.module.css';

export function HeroEditorSlot() {
  return (
    <aside className={styles.slot} aria-hidden="true">
      <div className={styles.slotRegion} />
      <div className={styles.slotRegion} />
    </aside>
  );
}
