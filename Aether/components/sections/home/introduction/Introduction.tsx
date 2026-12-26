import { getLocale, getTranslations } from 'next-intl/server';
import { IntroductionView } from './IntroductionView';
import type { IntroCopy, IntroLocale, IntroStep } from './intro-types';

export async function Introduction() {
  const [t, locale] = await Promise.all([
    getTranslations('home.intro'),
    getLocale(),
  ]);

  const steps = t.raw('steps') as IntroStep[];

  const copy: IntroCopy = {
    index: t('index'),
    label: t('label'),
    header: t('header'),
    photoAlt: t('photo_alt'),
    caption: t('caption'),
    steps,
    viewProjects: t('view_projects'),
    readOracle: t('read_oracle'),
  };

  return (
    <IntroductionView
      copy={copy}
      locale={(locale === 'id' ? 'id' : 'en') as IntroLocale}
    />
  );
}
