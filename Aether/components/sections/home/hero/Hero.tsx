import { getTranslations } from 'next-intl/server';
import { HeroView } from './HeroView';

const DISCIPLINE_KEYS = [
  'developer',
  'three_d',
  'illustration',
  'graphic_design',
] as const;

export async function Hero() {
  const [t, tDisciplines] = await Promise.all([
    getTranslations('home.hero'),
    getTranslations('home.disciplines'),
  ]);

  const disciplines = DISCIPLINE_KEYS.map((key) =>
    tDisciplines(`items.${key}.title`),
  );

  return (
    <HeroView
      copy={{
        index: t('index'),
        label: t('label'),
        titlePrimary: t('title_primary'),
        titleSecondary: t('title_secondary'),
        supportingCopy: t('supporting_copy'),
        scrollHint: t('scroll_hint'),
        customize: t('customize'),
        disciplines,
        editor: {
          panelLabel: t('editor.panel_label'),
          closeAria: t('editor.close_aria'),
          colorLabel: t('editor.color_label'),
          reset: t('editor.reset'),
          resetAria: t('editor.reset_aria'),
          particlesHeading: t('editor.particles_heading'),
          effectsHeading: t('editor.effects_heading'),
          density: t('editor.density'),
          size: t('editor.size'),
          repulsion: t('editor.repulsion'),
          glow: t('editor.glow'),
          modeSolid: t('editor.mode_solid'),
          modeGradient: t('editor.mode_gradient'),
          colorHex: t('editor.color_hex'),
          colorStart: t('editor.color_start'),
          colorEnd: t('editor.color_end'),
          gradientAngle: t('editor.gradient_angle'),
          copyCode: t('editor.copy_code'),
          copied: t('editor.copied'),
          copyFailed: t('editor.copy_failed'),
          downloadZip: t('editor.download_zip'),
          downloaded: t('editor.downloaded'),
        },
      }}
    />
  );
}
