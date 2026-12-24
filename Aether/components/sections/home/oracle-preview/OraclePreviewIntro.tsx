import { getTranslations } from 'next-intl/server';
import { OraclePreviewStage } from './OraclePreviewStage';

export async function OraclePreviewIntro() {
  const t = await getTranslations('home.oracle_preview');

  return (
    <OraclePreviewStage
      index={t('index')}
      label={t('label')}
      word1={t('intro_word_1')}
      word2={t('intro_word_2')}
      description={t('intro_description')}
    />
  );
}
