"use client";

import Image from "next/image";
import { Code2, Palette } from "lucide-react";
import { Navbar } from "@kairoshi/ui";
import type { NavItem } from "@kairoshi/ui";
import { BLOG_SOCIAL_ITEMS } from "@/app/config/navbar-config";
import { useOracleTranslation } from "@/components/providers/LanguageProvider";
import { GridLine } from "./grid/GridLine";
import styles from "./Navbar.module.css";

export function BlogNavbar() {
  const { t } = useOracleTranslation();

  const navItems: NavItem[] = [
    { type: "link", label: t.nav.home, href: "/" },
    {
      type: "dropdown",
      label: t.nav.articles,
      viewAllHref: "/articles",
      viewAllLabel: t.nav.viewAllArticles,
      items: [
        {
          title: t.nav.development,
          description: t.nav.articles,
          icon: Code2,
          href: "/articles?category=development",
        },
        {
          title: t.nav.creativity,
          description: t.nav.articles,
          icon: Palette,
          href: "/articles?category=creativity",
        },
      ],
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
