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
    typeHint: t('type_hint'),
    send: t('send'),
    sendAria: t('send_aria'),
    getInTouch: t('get_in_touch'),
    resetAria: t('reset_aria'),
    thinkingLabel: t('thinking_label'),
    thinkingDone: t('thinking_done'),
    thinkingShort: t('thinking_short'),
    thinkingSteps,
    greeting: t('greeting'),
    questions,
    audio: {
      play: t('audio.play'),
      pause: t('audio.pause'),
      langEn: t('audio.lang_en'),
      langId: t('audio.lang_id'),
      langAria: t('audio.lang_aria'),
      transcriptLabel: t('audio.transcript_label'),
      transcriptEn: t('audio.transcript_en'),
      transcriptId: t('audio.transcript_id'),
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
