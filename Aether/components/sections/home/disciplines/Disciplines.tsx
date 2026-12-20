import { getTranslations } from 'next-intl/server';
import { FadeUp, FadeUpItem, Stagger } from '@/components/motion/fade/FadeUp';
import shared from '../shared/HomeSection.module.css';
import styles from './Disciplines.module.css';

const DISCIPLINE_KEYS = ['developer', 'three_d', 'illustration', 'graphic_design'] as const;

export async function Disciplines() {
  const t = await getTranslations('home.disciplines');

  return (
    <section
      id="disciplines"
      className={shared.section}
      aria-labelledby="disciplines-heading"
    >
      <div className={shared.inner}>
        <FadeUp className={shared.header}>
          <div className={styles.titleBlock}>
            <div className={shared.eyebrow}>
              <span className={shared.eyebrowIndex}>{t('index')}</span>
              <span className={shared.eyebrowLine} aria-hidden="true" />
              <span>{t('label')}</span>
            </div>
            <h2 id="disciplines-heading" className={shared.sectionTitle}>
              {t('title')}
            </h2>
          </div>
        </FadeUp>

        <Stagger className={styles.grid} staggerDelay={0.07} delayChildren={0.05}>
          {DISCIPLINE_KEYS.map((key) => (
            <FadeUpItem key={key} className={styles.cell}>
              <article className={styles.card}>
                <div className={styles.cardTop}>
                  <span className={styles.cardIndex}>{t(`items.${key}.index`)}</span>
                  <span
                    className={`${styles.motif} ${styles[`motif_${key}`]}`}
                    aria-hidden="true"
                  />
                </div>
                <div className={styles.cardBody}>
                  <h3 className={styles.cardTitle}>{t(`items.${key}.title`)}</h3>
                  <p className={styles.cardDesc}>{t(`items.${key}.description`)}</p>
                </div>
              </article>
            </FadeUpItem>
          ))}
        </Stagger>
      </div>
    </section>
  );
}
