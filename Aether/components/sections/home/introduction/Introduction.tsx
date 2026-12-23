import { getLocale, getTranslations } from 'next-intl/server';
import { IntroductionView } from './IntroductionView';
import type { IntroCopy, IntroLocale, IntroQuestion } from './intro-types';

export async function Introduction() {
  const [t, locale] = await Promise.all([
    getTranslations('home.intro'),
    getLocale(),
  ]);

  const questions = t.raw('questions') as IntroQuestion[];
  const thinkingSteps = t.raw('thinking_steps') as string[];

  const copy: IntroCopy = {
    index: t('index'),
    label: t('label'),
    header: t('header'),
    photoAlt: t('photo_alt'),
    photoPending: t('photo_pending'),
    outlineBg: t('outline_bg'),
    bubbleAiLabel: t('bubble_ai_label'),
    bubbleUserLabel: t('bubble_user_label'),
    thinkingSteps,
    greeting: t('greeting'),
    questions,
    viewProjects: t('view_projects'),
    readOracle: t('read_oracle'),
    audio: {
      play: t('audio.play'),
      pause: t('audio.pause'),
      pending: t('audio.pending'),
    },
  };

  return (
    <IntroductionView
      copy={copy}
      locale={(locale === 'id' ? 'id' : 'en') as IntroLocale}
    />
  );
}
