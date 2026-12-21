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
        editor: {
          panelLabel: t('editor.panel_label'),
          colorLabel: t('editor.color_label'),
          colorGroupLabel: t('editor.color_group_label'),
          colorPrimary: t('editor.color_primary'),
          colorAccent: t('editor.color_accent'),
          colorAtmosphere: t('editor.color_atmosphere'),
          reset: t('editor.reset'),
          resetAria: t('editor.reset_aria'),
          particlesHeading: t('editor.particles_heading'),
          effectsHeading: t('editor.effects_heading'),
          density: t('editor.density'),
          size: t('editor.size'),
          repulsion: t('editor.repulsion'),
          glow: t('editor.glow'),
          customColor: t('editor.custom_color'),
          modeSolid: t('editor.mode_solid'),
          modeGradient: t('editor.mode_gradient'),
          colorHex: t('editor.color_hex'),
          colorStart: t('editor.color_start'),
          colorEnd: t('editor.color_end'),
          gradientAngle: t('editor.gradient_angle'),
          copyCode: t('editor.copy_code'),
          copied: t('editor.copied'),
          downloadZip: t('editor.download_zip'),
        },
      }}
    />
  );
}
