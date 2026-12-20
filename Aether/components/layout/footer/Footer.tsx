import Link from 'next/link';
import { ArrowUpRight, Github } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { AetherLogoFull } from '@kairoshi/ui';
import { SITE } from '@/constants/design-tokens';
import { BackToTopButton } from './BackToTopButton';
import styles from './Footer.module.css';

export async function AetherFooter() {
  const [tFooter, tNav] = await Promise.all([
    getTranslations('footer'),
    getTranslations('nav'),
  ]);
  const year = new Date().getFullYear();

  const primaryLinks = [
    { label: tNav('home'), href: '/' },
    { label: tNav('projects'), href: '/projects' },
    { label: tNav('about'), href: '/about' },
    { label: tNav('contact'), href: '/contact' },
  ];

  return (
    <footer className={styles.footer} aria-label="Site footer">
      <div className={styles.inner}>
        <div className={styles.topRow}>
          <div className={styles.brandCol}>
            <Link href="/" className={styles.brandLink} aria-label="AETHER Home">
              <AetherLogoFull className={styles.logo} aria-label="AETHER" />
            </Link>
            <p className={styles.tagline}>{tFooter('tagline')}</p>
          </div>

          <nav className={styles.linkCol} aria-label={tFooter('nav_heading')}>
            <span className={styles.colHeading}>{tFooter('nav_heading')}</span>
            <ul className={styles.linkList}>
              {primaryLinks.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className={styles.link}>
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div className={styles.linkCol}>
            <span className={styles.colHeading}>{tFooter('social_heading')}</span>
            <ul className={styles.linkList}>
              <li>
                <a
                  href={SITE.socials.github}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={styles.externalLink}
                  aria-label={`GitHub (${tFooter('external_note')})`}
                >
                  <Github size={15} aria-hidden="true" />
                  <span>GitHub</span>
                  <ArrowUpRight size={13} aria-hidden="true" />
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className={styles.bottomBar}>
          <p className={styles.copyright}>
            &copy; {year} <strong>AETHER</strong>. {tFooter('rights')}
          </p>
          <BackToTopButton label={tFooter('back_to_top')} />
        </div>
      </div>
    </footer>
  );
}
