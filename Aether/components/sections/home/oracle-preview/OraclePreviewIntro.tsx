import { getLocale, getTranslations } from 'next-intl/server';
import { getLatestOraclePosts, type OraclePostPreview } from '@/lib/server-api';
import {
  OraclePreviewStage,
  type OraclePreviewArticle,
  type OraclePreviewArticlesState,
} from './OraclePreviewStage';

function formatDate(iso: string | null | undefined, locale: string): string | null {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat(locale === 'id' ? 'id-ID' : 'en-US', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

function resolveCategoryLabel(
  category: OraclePostPreview['category'],
  t: Awaited<ReturnType<typeof getTranslations<'home.oracle_preview'>>>,
): string | null {
  if (category === 'DEVELOPMENT') return t('category_development');
  if (category === 'CREATIVITY') return t('category_creativity');
  return null;
}

export async function OraclePreviewIntro() {
  const [t, locale, result] = await Promise.all([
    getTranslations('home.oracle_preview'),
    getLocale(),
    getLatestOraclePosts(3),
  ]);

  const oracleBaseUrl = process.env.NEXT_PUBLIC_ORACLE_URL?.trim().replace(/\/$/, '') || null;

  if (!oracleBaseUrl) {
    console.warn('[OraclePreview] NEXT_PUBLIC_ORACLE_URL is not set; rendering articles without links.');
  }

  let articlesState: OraclePreviewArticlesState;
  if (result.status === 'error') {
    articlesState = { status: 'error' };
  } else if (result.data.length === 0) {
    articlesState = { status: 'empty' };
  } else {
    const items: OraclePreviewArticle[] = result.data.slice(0, 3).map((post) => {
      const dateTime = post.publishedAt ?? post.createdAt ?? null;
      return {
        id: post.id,
        title: post.title,
        excerpt: post.excerpt,
        href: oracleBaseUrl ? `${oracleBaseUrl}/articles/${encodeURIComponent(post.slug)}` : null,
        dateLabel: formatDate(dateTime, locale),
        dateTime,
        categoryLabel: resolveCategoryLabel(post.category, t),
      };
    });
    articlesState = { status: 'ok', items };
  }

  return (
    <OraclePreviewStage
      index={t('index')}
      label={t('label')}
      word1={t('intro_word_1')}
      word2={t('intro_word_2')}
      description={t('intro_description')}
      articlesState={articlesState}
      readAllHref={oracleBaseUrl ? `${oracleBaseUrl}/articles` : null}
      copy={{
        articlesRegionLabel: t('articles_region_label'),
        emptyTitle: t('empty_title'),
        emptyHint: t('empty_hint'),
        errorTitle: t('error_title'),
        errorHint: t('error_hint'),
        readAll: t('read_all'),
      }}
    />
  );
}
