import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { FadeUp } from '@/components/motion/fade/FadeUp';
import shared from '../shared/HomeSection.module.css';
import styles from './ContactCta.module.css';

export async function ContactCta() {
  const t = await getTranslations('home.contact_cta');

  return (
    <section
      id="contact-cta"
      className={shared.section}
      aria-labelledby="contact-cta-heading"
    >
      <div className={shared.inner}>
        <FadeUp className={styles.wrap}>
          <div className={shared.eyebrow}>
            <span className={shared.eyebrowIndex}>{t('index')}</span>
            <span className={shared.eyebrowLine} aria-hidden="true" />
            <span>{t('label')}</span>
          </div>

          <h2 id="contact-cta-heading" className={styles.title}>
            {t('title')}
          </h2>

          <p className={styles.description}>{t('description')}</p>

          <Link href="/contact" className={styles.ctaButton}>
            <span>{t('button')}</span>
            <ArrowUpRight size={16} aria-hidden="true" />
          </Link>
        </FadeUp>
      </div>
    </section>
  );
}
