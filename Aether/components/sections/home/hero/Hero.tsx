import { getTranslations } from 'next-intl/server';
import { HeroView } from './HeroView';

export async function Hero() {
  const t = await getTranslations('home.hero');

  return (
    <HeroView
      copy={{
        index: t('index'),
        label: t('label'),
        coord: t('coord'),
        titlePrimary: t('title_primary'),
        titleSecondary: t('title_secondary'),
        description: t('description'),
        exploreCta: t('explore_cta'),
        sceneAria: t('scene_aria'),
        sceneLoading: t('scene_loading'),
        sceneFallback: t('scene_fallback'),
        sceneStateReady: t('scene_state_ready'),
        sceneStateLoading: t('scene_state_loading'),
      }}
    />
  );
}
