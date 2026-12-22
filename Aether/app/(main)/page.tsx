import { Suspense } from 'react';
import type { Metadata } from 'next';
import { getLocale, getTranslations } from 'next-intl/server';
import { Hero } from '@/components/sections/home/hero/Hero';
import { HeroIntroBridge } from '@/components/sections/home/hero-intro/HeroIntroBridge';
import { Introduction } from '@/components/sections/home/introduction/Introduction';
import {
  SelectedWork,
  SelectedWorkSkeleton,
} from '@/components/sections/home/featured/SelectedWork';
import { Disciplines } from '@/components/sections/home/disciplines/Disciplines';
import {
  OraclePreview,
  OraclePreviewSkeleton,
} from '@/components/sections/home/oracle-preview/OraclePreview';
import { ContactCta } from '@/components/sections/home/contact-cta/ContactCta';
import { AetherFooter } from '@/components/layout/footer/Footer';

export async function generateMetadata(): Promise<Metadata> {
  const [tIntro, locale] = await Promise.all([
    getTranslations('home.intro'),
    getLocale(),
  ]);
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, '');

  return {
    title: 'Aether',
    description: tIntro('statement'),
    openGraph: {
      title: 'Aether',
      description: tIntro('statement'),
      type: 'website',
      locale: locale === 'id' ? 'id_ID' : 'en_US',
    },
    ...(baseUrl
      ? {
          alternates: {
            canonical: baseUrl,
            languages: {
              en: baseUrl,
              id: `${baseUrl}/id`,
            },
          },
        }
      : {}),
  };
}

export default async function HomePage() {
  const [tTransition, tSelectedWork, tOraclePreview, locale] = await Promise.all([
    getTranslations('home.hero_intro_transition'),
    getTranslations('home.selected_work'),
    getTranslations('home.oracle_preview'),
    getLocale(),
  ]);

  return (
    <>
      <main className="w-full bg-[var(--color-bg-deep)]">
        <HeroIntroBridge
          hero={<Hero />}
          introduction={<Introduction />}
          copy={{
            heading: tTransition('heading'),
            description: tTransition('description'),
          }}
          locale={locale === 'id' ? 'id' : 'en'}
        />
        <Suspense
          fallback={
            <SelectedWorkSkeleton
              index={tSelectedWork('index')}
              label={tSelectedWork('label')}
              title={tSelectedWork('title')}
              loadingLabel={tSelectedWork('loading_label')}
            />
          }
        >
          <SelectedWork />
        </Suspense>
        <Disciplines />
        <Suspense
          fallback={
            <OraclePreviewSkeleton
              index={tOraclePreview('index')}
              label={tOraclePreview('label')}
              title={tOraclePreview('title')}
            />
          }
        >
          <OraclePreview />
        </Suspense>
        <ContactCta />
      </main>
      <AetherFooter />
    </>
  );
}
