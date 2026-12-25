import { getTranslations } from 'next-intl/server';
import { SITE } from '@/constants/design-tokens';
import { ContactStage, type ContactChannelItem } from './ContactStage';

export async function ContactCta() {
  const t = await getTranslations('home.contact_cta');
  const oracleBaseUrl = process.env.NEXT_PUBLIC_ORACLE_URL?.trim().replace(/\/$/, '') || null;

  // Isi href & value untuk email, instagram, dan behance saat URL sudah tersedia.
  const channels: ContactChannelItem[] = [
    {
      id: 'email',
      label: t('channels.email'),
      value: t('channels.email_value'),
      href: 'mailto:4ratakashiiyamizu@gmail.com',
      external: true,
    },
    {
      id: 'github',
      label: t('channels.github'),
      value: t('channels.github_value'),
      href: SITE.socials.github,
      external: true,
    },
    {
      id: 'instagram',
      label: t('channels.instagram'),
      value: t('channels.instagram_value'),
      href: SITE.socials.instagram,
      external: true,
    },
    {
      id: 'behance',
      label: t('channels.behance'),
      value: t('channels.behance_value'),
      href: SITE.socials.behance,
      external: true,
    },
    ...(oracleBaseUrl
      ? [
          {
            id: 'oracle',
            label: t('channels.oracle'),
            value: t('channels.oracle_value'),
            href: oracleBaseUrl,
            external: false,
          },
        ]
      : []),
  ];

  return (
    <ContactStage
      index={t('index')}
      label={t('label')}
      title={t('title')}
      description={t('description')}
      buttonLabel={t('button')}
      channelsLabel={t('channels_label')}
      placeholderNote={t('placeholder_note')}
      copyLabels={{
        copy: t('copy_email'),
        copyAria: t('copy_email_aria'),
        copied: t('email_copied'),
        failed: t('email_copy_failed'),
      }}
      channels={channels}
    />
  );
}
