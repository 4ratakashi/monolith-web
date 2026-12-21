import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { getFeaturedProjects } from '@/lib/server-api';
import { FadeUp } from '@/components/motion/fade/FadeUp';
import { RetryButton } from '../shared/RetryButton';
import shared from '../shared/HomeSection.module.css';
import styles from './SelectedWork.module.css';

export interface SelectedWorkSkeletonProps {
  index: string;
  label: string;
  title: string;
  loadingLabel: string;
}

export function SelectedWorkSkeleton({
  index,
  label,
  title,
  loadingLabel,
}: SelectedWorkSkeletonProps) {
  return (
    <section
      id="selected-work"
      className={`${shared.section} ${shared.sectionAlt}`}
      aria-labelledby="selected-work-heading"
      aria-busy="true"
    >
      <div className={shared.inner}>
        <div className={shared.header}>
          <div className={styles.titleBlock}>
            <div className={shared.eyebrow}>
              <span className={shared.eyebrowIndex}>{index}</span>
              <span className={shared.eyebrowLine} aria-hidden="true" />
              <span>{label}</span>
            </div>
            <h2 id="selected-work-heading" className={shared.sectionTitle}>
              {title}
            </h2>
          </div>
        </div>

        <div className={styles.bento} role="status" aria-label={loadingLabel}>
          {[0, 1, 2, 3].map((slot) => (
            <div
              key={slot}
              className={`${styles.card} ${styles[`slot_${slot}`]} ${styles.skeletonCard}`}
              aria-hidden="true"
            >
              <div className={styles.mediaWrap} />
              <div className={styles.cardBody}>
                <div className={styles.skeletonLineShort} />
                <div className={styles.skeletonLineTitle} />
                <div className={styles.skeletonLineDesc} />
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export async function SelectedWork() {
  const [t, result] = await Promise.all([
    getTranslations('home.selected_work'),
    getFeaturedProjects(4),
  ]);

  return (
    <section
      id="selected-work"
      className={`${shared.section} ${shared.sectionAlt}`}
      aria-labelledby="selected-work-heading"
    >
      <div className={shared.inner}>
        <FadeUp className={shared.header}>
          <div className={styles.titleBlock}>
            <div className={shared.eyebrow}>
              <span className={shared.eyebrowIndex}>{t('index')}</span>
              <span className={shared.eyebrowLine} aria-hidden="true" />
              <span>{t('label')}</span>
            </div>
            <h2 id="selected-work-heading" className={shared.sectionTitle}>
              {t('title')}
            </h2>
          </div>

          <Link href="/projects" className={shared.actionLink}>
            <span>{t('view_all')}</span>
            <ArrowUpRight size={15} aria-hidden="true" />
          </Link>
        </FadeUp>

        {result.status === 'error' ? (
          <div className={shared.stateBox} role="alert">
            <p className={shared.stateTitle}>{t('error_title')}</p>
            <p className={shared.stateHint}>{t('error_hint')}</p>
            <RetryButton label={t('retry')} />
          </div>
        ) : result.data.length === 0 ? (
          <div className={shared.stateBox}>
            <p className={shared.stateTitle}>{t('empty_title')}</p>
            <p className={shared.stateHint}>{t('empty_hint')}</p>
          </div>
        ) : (
          <div className={styles.bento}>
            {result.data.slice(0, 4).map((project, index) => {
              const categoryLabel = project.techStack[0] ?? t('default_category');
              return (
                <Link
                  key={project.id}
                  href={`/projects/${project.slug}`}
                  className={`${styles.card} ${styles[`slot_${index}`]}`}
                >
                  <div className={styles.mediaWrap}>
                    {project.thumbnail ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={project.thumbnail}
                        alt={project.title}
                        loading="lazy"
                        className={styles.media}
                      />
                    ) : (
                      <div className={styles.mediaFallback} aria-hidden="true">
                        <span>{String(index + 1).padStart(2, '0')}</span>
                      </div>
                    )}
                  </div>

                  <div className={styles.cardBody}>
                    <div className={styles.metaRow}>
                      <span className={styles.category}>{categoryLabel}</span>
                      <ArrowUpRight size={15} className={styles.arrow} aria-hidden="true" />
                    </div>
                    <h3 className={styles.cardTitle}>{project.title}</h3>
                    <p className={styles.cardDesc}>{project.description}</p>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
