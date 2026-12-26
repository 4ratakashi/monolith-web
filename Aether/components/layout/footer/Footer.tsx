import Link from 'next/link';
import { ArrowUpRight, Github } from 'lucide-react';
import {
  SiBehance,
  SiGreensock,
  SiInstagram,
  SiNestjs,
  SiNextdotjs,
  SiPinterest,
  SiPostgresql,
  SiReact,
  SiTypescript,
} from 'react-icons/si';
import { getTranslations } from 'next-intl/server';
import { AetherLogoIcon, AtlasLogoFull } from '@kairoshi/ui';
import { RollingText } from '@/components/typography/rolling-text/RollingText';
import { SITE } from '@/constants/design-tokens';
import { BackToTopButton } from './BackToTopButton';
import { FooterReveal } from './FooterReveal';
import { FooterWordmark } from './FooterWordmark';
import styles from './Footer.module.css';

const ORACLE_LOGO_SRC = '/assets/images/oracle/oracle-logo-light.svg';
const ORACLE_ICON_SRC = '/assets/images/oracle/oracle-icon-light.svg';

const STACK_ICONS = [
  { id: 'nextjs', label: 'Next.js', Icon: SiNextdotjs },
  { id: 'typescript', label: 'TypeScript', Icon: SiTypescript },
  { id: 'react', label: 'React', Icon: SiReact },
  { id: 'gsap', label: 'GSAP', Icon: SiGreensock },
  { id: 'nestjs', label: 'NestJS', Icon: SiNestjs },
  { id: 'postgresql', label: 'PostgreSQL', Icon: SiPostgresql },
] as const;

export async function AetherFooter() {
  const [tFooter, tNav] = await Promise.all([
    getTranslations('footer'),
    getTranslations('nav'),
  ]);
  const year = new Date().getFullYear();
  const oracleBaseUrl = process.env.NEXT_PUBLIC_ORACLE_URL?.trim().replace(/\/$/, '') || null;

  const primaryLinks = [
    { label: tNav('home'), href: '/' },
    { label: tNav('projects'), href: '/projects' },
    { label: tNav('labs'), href: '/labs' },
    { label: tNav('about'), href: '/about' },
    { label: tNav('contact'), href: '/contact' },
  ];

  // URL Instagram, Behance, dan Pinterest menyusul.
  const externalPlaceholderLinks = [
    { id: 'instagram', label: 'Instagram', Icon: SiInstagram },
    { id: 'behance', label: 'Behance', Icon: SiBehance },
    { id: 'pinterest', label: 'Pinterest', Icon: SiPinterest },
  ] as const;

  return (
    <FooterReveal>
      <div className={styles.rail}>
        <div className={styles.topRow}>
          <div className={styles.brandCol}>
            <Link href="/" className={styles.brandLink} aria-label="AETHER Home">
              <AetherLogoIcon className={styles.logo} aria-label="AETHER" />
            </Link>
            <p className={styles.tagline}>{tFooter('tagline')}</p>

            <div className={styles.supportedBlock}>
              <span className={styles.colHeading}>{tFooter('supported_by')}</span>
              <div className={styles.supportedLogos}>
                <span className={styles.supportedLogoItem} title="Atlas">
                  <AtlasLogoFull className={styles.supportedAtlasLogo} aria-label="Atlas" />
                </span>
                <span className={styles.supportedLogoItem} title="Oracle">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={ORACLE_LOGO_SRC}
                    alt="Oracle"
                    className={styles.supportedOracleLogo}
                  />
                </span>
              </div>
            </div>
          </div>

          <nav className={styles.linkCol} aria-label={tFooter('nav_heading')}>
            <span className={styles.colHeading}>{tFooter('nav_heading')}</span>
            <ul className={styles.linkList}>
              {primaryLinks.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className={styles.link}>
                    <RollingText text={link.label} />
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div className={styles.linkCol}>
            <span className={styles.colHeading}>{tFooter('social_heading')}</span>
            <ul className={styles.externalList}>
              <li>
                <a
                  href={SITE.socials.github}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={styles.externalLink}
                  aria-label={`GitHub (${tFooter('external_note')})`}
                >
                  <Github size={14} className={styles.externalIcon} aria-hidden="true" />
                  <RollingText text="GitHub" />
                  <ArrowUpRight size={12} aria-hidden="true" />
                </a>
              </li>

              {externalPlaceholderLinks.map(({ id, label, Icon }) => (
                <li key={id}>
                  <span
                    className={`${styles.externalLink} ${styles.externalPlaceholder}`}
                    title={tFooter('placeholder_note')}
                    aria-label={`${label} (${tFooter('placeholder_note')})`}
                  >
                    <Icon size={13} className={styles.externalIcon} aria-hidden="true" />
                    <RollingText text={label} />
                  </span>
                </li>
              ))}

              {oracleBaseUrl && (
                <li>
                  <a href={oracleBaseUrl} className={styles.externalLink}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={ORACLE_ICON_SRC}
                      alt=""
                      className={styles.externalOracleIcon}
                      aria-hidden="true"
                    />
                    <RollingText text="Oracle" />
                    <ArrowUpRight size={12} aria-hidden="true" />
                  </a>
                </li>
              )}
            </ul>
          </div>
        </div>

        <div className={styles.wordmarkBand}>
          <FooterWordmark />
        </div>

        <div className={styles.bottomBar}>
          <div className={styles.bottomMeta}>
            <p className={styles.copyright}>
              &copy; {year} <strong>AETHER</strong>. {tFooter('rights')}
            </p>

            <div className={styles.stackGroup} aria-label={tFooter('stack_label')}>
              <span className={styles.stackLabel}>{tFooter('powered_by')}</span>
              <ul className={styles.stackList}>
                {STACK_ICONS.map(({ id, label, Icon }) => (
                  <li key={id} className={styles.stackItem} title={label}>
                    <Icon size={14} aria-label={label} />
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className={styles.bottomAction}>
            <BackToTopButton label={tFooter('back_to_top')} />
          </div>
        </div>
      </div>
    </FooterReveal>
  );
}
