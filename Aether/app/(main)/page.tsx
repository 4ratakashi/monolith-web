import type { Metadata } from 'next';
import { getLocale, getTranslations } from 'next-intl/server';
import { Hero } from '@/components/sections/home/hero/Hero';
import { ParticleConfigProvider } from '@/components/sections/home/hero/ParticleConfigProvider';
import { HeroIntroBridge } from '@/components/sections/home/hero-intro/HeroIntroBridge';
import { Introduction } from '@/components/sections/home/introduction/Introduction';
import { SelectedWork } from '@/components/sections/home/featured/SelectedWork';
import { Disciplines } from '@/components/sections/home/disciplines/Disciplines';
import { OraclePreviewIntro } from '@/components/sections/home/oracle-preview/OraclePreviewIntro';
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
  const [tTransition, locale] = await Promise.all([
    getTranslations('home.hero_intro_transition'),
    getLocale(),
  ]);

  return (
    <>
      <main className="relative z-[1] w-full bg-[var(--color-bg-deep)]">
        <ParticleConfigProvider>
          <HeroIntroBridge
            hero={<Hero />}
            introduction={<Introduction />}
            copy={{
              heading: tTransition('heading'),
              description: tTransition('description'),
            }}
            locale={locale === 'id' ? 'id' : 'en'}
          />
          <SelectedWork />
          <Disciplines />
          <OraclePreviewIntro />
          <ContactCta />
        </ParticleConfigProvider>
      </main>
      <AetherFooter />
    </>
  );
}
