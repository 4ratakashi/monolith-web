"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, BookOpen, Code2, Layers, Palette } from "lucide-react";
import { GridLine, Navbar } from "@kairoshi/ui";
import type { LanguageOption, NavItem } from "@kairoshi/ui";
import {
  BLOG_LANGUAGE_OPTIONS,
  BLOG_SOCIAL_ITEMS,
} from "@/app/config/navbar-config";
import { useOracleTranslation } from "@/components/providers/LanguageProvider";
import type { OracleLocale } from "@/lib/i18n/dictionary";
import styles from "./Navbar.module.css";

export interface OracleMegaMenuData {
  latestArticle: {
    title: string;
    slug: string;
    excerpt: string;
    coverImage: string | null;
    readTime: string;
  } | null;
  latestSeries: {
    title: string;
    slug: string;
    description: string;
    coverImage: string | null;
    totalPosts: number;
  } | null;
  topics: {
    slug: string;
    label: string;
    count: number;
  }[];
}

const isOracleLocale = (code: string): code is OracleLocale =>
  code === "en" || code === "id";

export function BlogNavbar({
  megaMenuData,
}: {
  megaMenuData?: OracleMegaMenuData;
}) {
  const { t, locale, setLocale } = useOracleTranslation();

  const languageOptions: LanguageOption[] = BLOG_LANGUAGE_OPTIONS.filter(
    (option) => isOracleLocale(option.code.toLowerCase())
  );

  const latestArticle = megaMenuData?.latestArticle ?? null;
  const latestSeries = megaMenuData?.latestSeries ?? null;
  const topics = megaMenuData?.topics ?? [];

  const articlesLabel = locale === "id" ? "Artikel terbaru" : "Latest article";
  const seriesLabel = locale === "id" ? "Series terbaru" : "Latest series";
  const topicsLabel = locale === "id" ? "Indeks topik" : "Topic index";
  const emptyArticleLabel =
    locale === "id" ? "Belum ada artikel terbaru" : "No articles available yet";
  const emptySeriesLabel =
    locale === "id" ? "Belum ada series terbaru" : "No series available yet";
  const emptyTopicsLabel =
    locale === "id" ? "Topik belum tersedia" : "No topics available yet";
  const partsUnit = (count: number) =>
    locale === "id" ? `${count} bagian` : `${count} ${count === 1 ? "part" : "parts"}`;

  const articlesColumns: [React.ReactNode, React.ReactNode, React.ReactNode] = [
    latestArticle ? (
      <Link href={`/articles/${latestArticle.slug}`} className={styles.megaCard}>
        <div className={styles.megaCardHeader}>
          <span className={styles.megaEyebrow}>
            <BookOpen size={13} aria-hidden="true" />
            <span>{articlesLabel}</span>
          </span>
          <ArrowUpRight size={14} className={styles.megaArrow} aria-hidden="true" />
        </div>
        {latestArticle.coverImage ? (
          <div className={styles.megaThumbWrap}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={latestArticle.coverImage}
              alt={latestArticle.title}
              className={styles.megaThumb}
            />
          </div>
        ) : null}
        <div className={styles.megaCardBody}>
          <p className={styles.megaCardTitle}>{latestArticle.title}</p>
          <p className={styles.megaCardDesc}>{latestArticle.excerpt}</p>
        </div>
        {latestArticle.readTime ? (
          <span className={styles.megaCardMeta}>{latestArticle.readTime}</span>
        ) : null}
      </Link>
    ) : (
      <Link href="/articles" className={styles.megaCard}>
        <div className={styles.megaCardHeader}>
          <span className={styles.megaEyebrow}>
            <BookOpen size={13} aria-hidden="true" />
            <span>{articlesLabel}</span>
          </span>
          <ArrowUpRight size={14} className={styles.megaArrow} aria-hidden="true" />
        </div>
        <div className={styles.megaCardBody}>
          <p className={styles.megaCardTitle}>{emptyArticleLabel}</p>
          <p className={styles.megaCardDesc}>{t.nav.viewAllArticles}</p>
        </div>
      </Link>
    ),
    latestSeries ? (
      <Link href={`/series/${latestSeries.slug}`} className={styles.megaCard}>
        <div className={styles.megaCardHeader}>
          <span className={styles.megaEyebrow}>
            <Layers size={13} aria-hidden="true" />
            <span>{seriesLabel}</span>
          </span>
          <ArrowUpRight size={14} className={styles.megaArrow} aria-hidden="true" />
        </div>
        {latestSeries.coverImage ? (
          <div className={styles.megaThumbWrap}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={latestSeries.coverImage}
              alt={latestSeries.title}
              className={styles.megaThumb}
            />
          </div>
        ) : null}
        <div className={styles.megaCardBody}>
          <p className={styles.megaCardTitle}>{latestSeries.title}</p>
          <p className={styles.megaCardDesc}>{latestSeries.description}</p>
        </div>
        <span className={styles.megaCardMeta}>{partsUnit(latestSeries.totalPosts)}</span>
      </Link>
    ) : (
      <Link href="/series" className={styles.megaCard}>
        <div className={styles.megaCardHeader}>
          <span className={styles.megaEyebrow}>
            <Layers size={13} aria-hidden="true" />
            <span>{seriesLabel}</span>
          </span>
          <ArrowUpRight size={14} className={styles.megaArrow} aria-hidden="true" />
        </div>
        <div className={styles.megaCardBody}>
          <p className={styles.megaCardTitle}>{emptySeriesLabel}</p>
          <p className={styles.megaCardDesc}>{t.nav.viewAllSeries}</p>
        </div>
      </Link>
    ),
    <div key="topics" className={styles.megaTopicsCol}>
      <Link href="/articles" className={styles.megaViewAll}>
        <span>{t.nav.viewAllArticles}</span>
        <ArrowUpRight size={14} aria-hidden="true" />
      </Link>

      <div className={styles.megaTopicsBlock}>
        <span className={styles.megaEyebrow}>{topicsLabel}</span>
        {topics.length > 0 ? (
          <ul className={styles.megaTopicList}>
            {topics.map((topic) => (
              <li key={topic.slug}>
                <Link
                  href={`/articles?tags=${encodeURIComponent(topic.slug)}`}
                  className={styles.megaTopicLink}
                >
                  <span>{topic.label}</span>
                  <span className={styles.megaTopicCount}>{topic.count}</span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className={styles.megaCardDesc}>{emptyTopicsLabel}</p>
        )}
      </div>
    </div>,
  ];

  const articlesMobileContent = (
    <div className={styles.mobileMegaList}>
      <Link href="/articles" className={styles.mobileMegaLinkAccent}>
        {t.nav.viewAllArticles}
      </Link>
      {latestArticle ? (
        <Link href={`/articles/${latestArticle.slug}`} className={styles.mobileMegaLink}>
          {articlesLabel}: {latestArticle.title}
        </Link>
      ) : null}
      {latestSeries ? (
        <Link href={`/series/${latestSeries.slug}`} className={styles.mobileMegaLink}>
          {seriesLabel}: {latestSeries.title}
        </Link>
      ) : null}
      {topics.slice(0, 5).map((topic) => (
        <Link
          key={topic.slug}
          href={`/articles?tags=${encodeURIComponent(topic.slug)}`}
          className={styles.mobileMegaLink}
        >
          {topic.label} ({topic.count})
        </Link>
      ))}
    </div>
  );

  const navItems: NavItem[] = [
    { type: "link", label: t.nav.home, href: "/" },
    {
      type: "mega",
      label: t.nav.articles,
      href: "/articles",
      columns: articlesColumns,
      mobileContent: articlesMobileContent,
    },
    {
      type: "dropdown",
      label: t.nav.series,
      viewAllHref: "/series",
      viewAllLabel: t.nav.viewAllSeries,
      items: [
        {
          title: t.nav.development,
          description: t.nav.series,
          icon: Code2,
          href: "/series?category=development",
        },
        {
          title: t.nav.creativity,
          description: t.nav.series,
          icon: Palette,
          href: "/series?category=creativity",
        },
      ],
    },
    { type: "link", label: t.nav.about, href: "/about" },
  ];

  return (
    <Navbar
      navItems={navItems}
      socialItems={BLOG_SOCIAL_ITEMS}
      languageOptions={languageOptions}
      defaultLanguage={locale.toUpperCase()}
      onLanguageChange={(code) => {
        const next = code.toLowerCase();
        if (isOracleLocale(next)) setLocale(next);
      }}
      logoHref="/"
      logoAriaLabel="ORACLE Home"
      logoSlot={
        <Image
          src="/assets/logo/Oracle - Logo - Light.svg"
          alt="ORACLE"
          width={104}
          height={28}
          priority
          className={styles.brandLogo}
        />
      }
      bottomSlot={<GridLine orientation="horizontal" origin="left" duration={0.6} />}
      openMenuLabel={t.nav.openMenu}
      closeMenuLabel={t.nav.closeMenu}
    />
  );
}
