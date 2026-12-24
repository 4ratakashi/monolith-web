import { getTranslations } from 'next-intl/server';
import { buildPlaceholderProjects, type FeaturedProjectCopy } from './featured-data';
import { SelectedWorkStage } from './SelectedWorkStage';

export async function SelectedWork() {
  const t = await getTranslations('home.selected_work');
  const rawItems = t.raw('items') as FeaturedProjectCopy[];
  const projects = buildPlaceholderProjects(Array.isArray(rawItems) ? rawItems : []);

  return (
    <SelectedWorkStage
      projects={projects}
      copy={{
        index: t('index'),
        label: t('label'),
        title: t('title'),
        expandTitle: t('expand_title'),
        scrollHint: t('scroll_hint'),
        viewAll: t('view_all'),
        viewAllHint: t('view_all_hint'),
        chapterDevelopment: t('chapter_development'),
        chapterCreative: t('chapter_creative'),
        chapterDevelopmentCode: t('chapter_development_code'),
        chapterCreativeCode: t('chapter_creative_code'),
        progressLabel: t('progress_label'),
        placeholderBadge: t('placeholder_badge'),
      }}
    />
  );
}
