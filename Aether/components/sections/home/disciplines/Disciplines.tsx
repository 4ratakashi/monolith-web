import { getTranslations } from 'next-intl/server';
import { DisciplinesStage, type DisciplineItem } from './DisciplinesStage';

const DISCIPLINE_KEYS: DisciplineItem['id'][] = [
  'developer',
  'three_d',
  'illustration',
  'graphic_design',
];

export async function Disciplines() {
  const t = await getTranslations('home.disciplines');

  const items: DisciplineItem[] = DISCIPLINE_KEYS.map((id) => ({
    id,
    title: t(`items.${id}.title`),
    description: t(`items.${id}.description`),
  }));

  return (
    <DisciplinesStage
      title={t('title')}
      subtitle={t('subtitle')}
      items={items}
    />
  );
}
