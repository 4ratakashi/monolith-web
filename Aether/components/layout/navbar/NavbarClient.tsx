"use client";

import { Code2, Github, Palette } from "lucide-react";
import { AetherLogoFull, AetherLogoIcon, GridLine, Navbar } from "@kairoshi/ui";
import type { LanguageOption, NavItem, SocialItem } from "@kairoshi/ui";
import styles from "./Navbar.module.css";

const AETHER_SOCIAL_ITEMS: SocialItem[] = [
  { label: "GitHub", icon: Github, href: "https://github.com/4ratakashi" },
];

const AETHER_LANGUAGE_OPTIONS: LanguageOption[] = [
  { code: "EN", label: "English" },
  { code: "ID", label: "Bahasa Indonesia" },
];

export interface AetherNavbarCopy {
  home: string;
  projects: string;
  viewArchive: string;
  developmentLabel: string;
  developmentDesc: string;
  designLabel: string;
  designDesc: string;
  labs: string;
  about: string;
  contact: string;
  openMenu: string;
  closeMenu: string;
}

export function AetherNavbarClient({
  copy,
  locale,
}: {
  copy: AetherNavbarCopy;
  locale: string;
}) {
  const navItems: NavItem[] = [
    { type: "link", label: copy.home, href: "/" },
    {
      type: "dropdown",
      label: copy.projects,
      viewAllHref: "/projects",
      viewAllLabel: copy.viewArchive,
      items: [
        {
          title: copy.developmentLabel,
          description: copy.developmentDesc,
          icon: Code2,
          href: "/projects/development",
        },
        {
          title: copy.designLabel,
          description: copy.designDesc,
          icon: Palette,
          href: "/projects/design",
        },
      ],
    },
    { type: "link", label: copy.labs, href: "/labs" },
    { type: "link", label: copy.about, href: "/about" },
    { type: "link", label: copy.contact, href: "/contact" },
  ];

  return (
    <Navbar
      navItems={navItems}
      socialItems={AETHER_SOCIAL_ITEMS}
      languageOptions={AETHER_LANGUAGE_OPTIONS}
      defaultLanguage={locale.toUpperCase()}
      logoHref="/"
      logoAriaLabel="AETHER Home"
      logoSlot={
        <>
          <AetherLogoFull className={styles.logoFull} aria-label="AETHER" />
          <AetherLogoIcon className={styles.logoIcon} aria-label="AETHER" />
        </>
      }
      openMenuLabel={copy.openMenu}
      closeMenuLabel={copy.closeMenu}
      bottomSlot={<GridLine orientation="horizontal" origin="left" duration={0.6} />}
    />
  );
}
