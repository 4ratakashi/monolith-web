"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ChevronDown, Code2, Github, Globe, Menu, Palette, X } from "lucide-react";
import { AetherLogoFull, AetherLogoIcon } from "@kairoshi/ui";
import styles from "./Navbar.module.css";

const SCROLL_COLLAPSE_Y = 80;
const GITHUB_URL = "https://github.com/4ratakashi";
const DRAWER_ID = "aether-staggered-menu";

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
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isProjectsOpen, setIsProjectsOpen] = useState(false);
  const [activeLang, setActiveLang] = useState(locale.toUpperCase());

  const hamburgerRef = useRef<HTMLButtonElement>(null);
  const projectsRef = useRef<HTMLDivElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const syncScroll = () => {
      const scrolled = window.scrollY > SCROLL_COLLAPSE_Y;
      setIsScrolled(scrolled);
      if (scrolled) setIsProjectsOpen(false);
    };
    syncScroll();
    window.addEventListener("scroll", syncScroll, { passive: true });
    return () => window.removeEventListener("scroll", syncScroll);
  }, []);

  useEffect(() => {
    if (!isProjectsOpen) return;
    const onPointerDown = (event: MouseEvent) => {
      if (!projectsRef.current?.contains(event.target as Node)) {
        setIsProjectsOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsProjectsOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [isProjectsOpen]);

  useEffect(() => {
    if (!isMenuOpen) return;
    closeBtnRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsMenuOpen(false);
        hamburgerRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isMenuOpen]);

  const handleCloseMenu = () => {
    setIsMenuOpen(false);
    hamburgerRef.current?.focus();
  };

  const handleToggleLanguage = () => {
    setActiveLang((prev) => (prev === "EN" ? "ID" : "EN"));
  };

  const projectLinks = [
    {
      title: copy.developmentLabel,
      description: copy.developmentDesc,
      href: "/projects/development",
      icon: Code2,
    },
    {
      title: copy.designLabel,
      description: copy.designDesc,
      href: "/projects/design",
      icon: Palette,
    },
  ];

  const mainLinks = [
    { label: copy.home, href: "/" },
    { label: copy.labs, href: "/labs" },
    { label: copy.about, href: "/about" },
    { label: copy.contact, href: "/contact" },
  ];

  return (
    <>
      <header
        className={styles.header}
        data-scrolled={isScrolled ? "true" : "false"}
      >
        <div className={styles.bar}>
          <Link href="/" className={styles.logoLink} aria-label="AETHER Home">
            <AetherLogoFull className={styles.logoFull} aria-label="AETHER" />
            <AetherLogoIcon className={styles.logoIcon} aria-label="AETHER" />
          </Link>

          <nav
            className={styles.nav}
            aria-label="Primary navigation"
            inert={isScrolled || undefined}
          >
            <Link href="/" className={styles.navLink}>
              {copy.home}
            </Link>

            <div className={styles.dropdownWrap} ref={projectsRef}>
              <button
                type="button"
                className={styles.navButton}
                aria-expanded={isProjectsOpen}
                aria-haspopup="menu"
                onClick={() => setIsProjectsOpen((open) => !open)}
              >
                <span>{copy.projects}</span>
                <ChevronDown
                  size={14}
                  className={styles.chevron}
                  data-open={isProjectsOpen ? "true" : "false"}
                  aria-hidden="true"
                />
              </button>

              {isProjectsOpen ? (
                <div className={styles.dropdownPanel} role="menu">
                  {projectLinks.map((item) => {
                    const Icon = item.icon;
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        className={styles.dropdownItem}
                        role="menuitem"
                        onClick={() => setIsProjectsOpen(false)}
                      >
                        <Icon size={16} className={styles.dropdownIcon} aria-hidden="true" />
                        <span className={styles.dropdownText}>
                          <span className={styles.dropdownTitle}>{item.title}</span>
                          <span className={styles.dropdownDesc}>{item.description}</span>
                        </span>
                      </Link>
                    );
                  })}
                  <Link
                    href="/projects"
                    className={styles.dropdownFooter}
                    role="menuitem"
                    onClick={() => setIsProjectsOpen(false)}
                  >
                    {copy.viewArchive}
                  </Link>
                </div>
              ) : null}
            </div>

            <Link href="/labs" className={styles.navLink}>
              {copy.labs}
            </Link>
            <Link href="/about" className={styles.navLink}>
              {copy.about}
            </Link>
            <Link href="/contact" className={styles.navLink}>
              {copy.contact}
            </Link>
          </nav>

          <div className={styles.actions}>
            <button
              type="button"
              className={styles.actionButton}
              aria-label={`Language: ${activeLang}`}
              onClick={handleToggleLanguage}
            >
              <Globe size={15} aria-hidden="true" />
              <span className={styles.actionLabel}>{activeLang}</span>
            </button>

            <a
              href={GITHUB_URL}
              target="_blank"
              rel="noopener noreferrer"
              className={styles.iconButton}
              aria-label="GitHub"
            >
              <Github size={16} aria-hidden="true" />
            </a>

            <button
              ref={hamburgerRef}
              type="button"
              className={styles.hamburgerButton}
              aria-label={isMenuOpen ? copy.closeMenu : copy.openMenu}
              aria-expanded={isMenuOpen}
              aria-controls={DRAWER_ID}
              onClick={() => setIsMenuOpen((open) => !open)}
            >
              <Menu size={18} aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      <div
        id={DRAWER_ID}
        className={styles.menuOverlay}
        data-open={isMenuOpen ? "true" : "false"}
        inert={!isMenuOpen || undefined}
      >
        <div
          className={styles.backdrop}
          aria-hidden="true"
          onClick={handleCloseMenu}
        />

        <div className={styles.stackStage}>
          <div className={`${styles.stackLayer} ${styles.layerBack}`} aria-hidden="true" />
          <div className={`${styles.stackLayer} ${styles.layerAccent}`} aria-hidden="true" />

          <div className={`${styles.stackLayer} ${styles.layerFront}`} role="dialog" aria-modal="true" aria-label="Navigation menu">
            <div className={styles.drawerHeader}>
              <Link
                href="/"
                className={styles.drawerLogoLink}
                aria-label="AETHER Home"
                onClick={handleCloseMenu}
              >
                <AetherLogoFull className={styles.drawerLogo} aria-label="AETHER" />
              </Link>
              <button
                ref={closeBtnRef}
                type="button"
                className={styles.closeButton}
                aria-label={copy.closeMenu}
                onClick={handleCloseMenu}
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>

            <nav className={styles.drawerNav} aria-label="Staggered navigation">
              <div className={styles.drawerItem} data-stagger="0">
                <Link href="/" className={styles.drawerLink} onClick={handleCloseMenu}>
                  {copy.home}
                </Link>
              </div>

              <div className={styles.drawerItem} data-stagger="1">
                <Link href="/projects" className={styles.drawerLink} onClick={handleCloseMenu}>
                  {copy.projects}
                </Link>
                <div className={styles.drawerSubLinks}>
                  {projectLinks.map((item) => (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={styles.drawerSubLink}
                      onClick={handleCloseMenu}
                    >
                      {item.title}
                    </Link>
                  ))}
                </div>
              </div>

              {mainLinks.slice(1).map((item, index) => (
                <div
                  key={item.href}
                  className={styles.drawerItem}
                  data-stagger={String(index + 2)}
                >
                  <Link href={item.href} className={styles.drawerLink} onClick={handleCloseMenu}>
                    {item.label}
                  </Link>
                </div>
              ))}
            </nav>

            <div className={styles.drawerFooter}>
              <button
                type="button"
                className={styles.actionButton}
                aria-label={`Language: ${activeLang}`}
                onClick={handleToggleLanguage}
              >
                <Globe size={15} aria-hidden="true" />
                <span className={styles.actionLabel}>{activeLang}</span>
              </button>

              <a
                href={GITHUB_URL}
                target="_blank"
                rel="noopener noreferrer"
                className={styles.drawerExternal}
              >
                <Github size={16} aria-hidden="true" />
                <span>GitHub</span>
              </a>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
