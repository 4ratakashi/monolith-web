import { getTranslations } from 'next-intl/server';
import { HeroView } from './HeroView';

export async function Hero() {
  const t = await getTranslations('home.hero');

  return (
    <HeroView
      copy={{
        index: t('index'),
        label: t('label'),
        titlePrimary: t('title_primary'),
        titleSecondary: t('title_secondary'),
        scrollHint: t('scroll_hint'),
        customize: t('customize'),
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
