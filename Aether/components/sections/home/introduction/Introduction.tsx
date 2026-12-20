import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { FadeUp } from '@/components/motion/fade/FadeUp';
import shared from '../shared/HomeSection.module.css';
import styles from './Introduction.module.css';

export async function Introduction() {
  const t = await getTranslations('home.intro');

  return (
    <section
      id="introduction"
      className={shared.section}
      aria-labelledby="introduction-heading"
    >
      <div className={shared.inner}>
        <FadeUp className={styles.metaCol}>
          <div className={shared.eyebrow}>
            <span className={shared.eyebrowIndex}>{t('index')}</span>
            <span className={shared.eyebrowLine} aria-hidden="true" />
            <span>{t('label')}</span>
          </div>
        </FadeUp>

        <div className={styles.contentCol}>
          <FadeUp delay={0.05}>
            <h2 id="introduction-heading" className={styles.statement}>
              {t('statement')}
            </h2>
          </FadeUp>

          <FadeUp delay={0.12} className={styles.supportingRow}>
            <p className={styles.supporting}>{t('supporting')}</p>
            <Link href="/projects" className={shared.actionLink}>
              <span>{t('cta')}</span>
              <ArrowUpRight size={15} aria-hidden="true" />
            </Link>
          </FadeUp>
        </div>
      </div>
    </section>
  );
}
