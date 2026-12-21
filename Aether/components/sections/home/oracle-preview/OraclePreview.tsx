import { getLocale, getTranslations } from 'next-intl/server';
import { getLatestOraclePosts, type OraclePostPreview } from '@/lib/server-api';
import { FadeUp } from '@/components/motion/fade/FadeUp';
import shared from '../shared/HomeSection.module.css';
import styles from './OraclePreview.module.css';

function formatDate(iso: string | null | undefined, locale: string): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat(locale === 'id' ? 'id-ID' : 'en-US', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

function resolveCategoryLabel(
  category: OraclePostPreview['category'],
  t: Awaited<ReturnType<typeof getTranslations<'home.oracle_preview'>>>
): string {
  if (category === 'DEVELOPMENT') return t('category_development');
  if (category === 'CREATIVITY') return t('category_creativity');
  return t('category_default');
}

export interface OraclePreviewSkeletonProps {
  index: string;
  label: string;
  title: string;
}

export function OraclePreviewSkeleton({
  index,
  label,
  title,
}: OraclePreviewSkeletonProps) {
  return (
    <section
      id="oracle-preview"
      className={`${shared.section} ${shared.sectionAlt}`}
      aria-labelledby="oracle-preview-heading"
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
            <h2 id="oracle-preview-heading" className={shared.sectionTitle}>
              {title}
            </h2>
          </div>
        </div>

        <div className={styles.list}>
          {[0, 1, 2].map((idx) => (
            <div key={idx} className={styles.item} aria-hidden="true">
              <div className={styles.skeletonMeta} />
              <div className={styles.skeletonTitle} />
              <div className={styles.skeletonExcerpt} />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export async function OraclePreview() {
  const [t, locale, result] = await Promise.all([
    getTranslations('home.oracle_preview'),
    getLocale(),
    getLatestOraclePosts(3),
  ]);

  return (
    <section
      id="oracle-preview"
      className={`${shared.section} ${shared.sectionAlt}`}
      aria-labelledby="oracle-preview-heading"
    >
      <div className={shared.inner}>
        <FadeUp className={shared.header}>
          <div className={styles.titleBlock}>
            <div className={shared.eyebrow}>
              <span className={shared.eyebrowIndex}>{t('index')}</span>
              <span className={shared.eyebrowLine} aria-hidden="true" />
              <span>{t('label')}</span>
            </div>
            <h2 id="oracle-preview-heading" className={shared.sectionTitle}>
              {t('title')}
            </h2>
            <p className={styles.subtitle}>{t('subtitle')}</p>
          </div>
        </FadeUp>

        {result.status === 'error' ? (
          <div className={shared.stateBox} role="status">
            <p className={shared.stateTitle}>{t('error_title')}</p>
            <p className={shared.stateHint}>{t('error_hint')}</p>
          </div>
        ) : result.data.length === 0 ? (
          <div className={shared.stateBox}>
            <p className={shared.stateTitle}>{t('empty_title')}</p>
            <p className={shared.stateHint}>{t('empty_hint')}</p>
          </div>
        ) : (
          <div className={styles.list}>
            {result.data.slice(0, 3).map((post) => {
              const formattedDate = formatDate(post.publishedAt ?? post.createdAt, locale);
              return (
                <article key={post.id} className={styles.item}>
                  <div className={styles.metaRow}>
                    <span className={styles.category}>
                      {resolveCategoryLabel(post.category, t)}
                    </span>
                    {formattedDate && (
                      <time dateTime={post.publishedAt ?? post.createdAt} className={styles.date}>
                        {formattedDate}
                      </time>
                    )}
                  </div>
                  <h3 className={styles.itemTitle}>{post.title}</h3>
                  <p className={styles.excerpt}>{post.excerpt}</p>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
