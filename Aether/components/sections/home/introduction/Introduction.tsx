import { getTranslations } from 'next-intl/server';
import { IntroductionView } from './IntroductionView';
import type { IntroCopy, IntroStep } from './intro-types';

export async function Introduction() {
  const t = await getTranslations('home.intro');
  const steps = t.raw('steps') as IntroStep[];

  const copy: IntroCopy = {
    index: t('index'),
    label: t('label'),
    header: t('header'),
    caption: t('caption'),
    tasksLabel: t('tasks_label'),
    outputLabel: t('output_label'),
    steps,
    viewProjects: t('view_projects'),
    readOracle: t('read_oracle'),
  };

  return <IntroductionView copy={copy} />;
}
