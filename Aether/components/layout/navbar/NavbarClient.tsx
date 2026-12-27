"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, ChevronDown, Code2, Github, Globe, Menu, Palette, X } from "lucide-react";
import { AetherLogoFull, AetherLogoIcon, MegaMenuPanel } from "@kairoshi/ui";
import { RollingText } from "@/components/typography/rolling-text/RollingText";
import styles from "./Navbar.module.css";

const SCROLL_COLLAPSE_Y = 80;
const MEGA_HOVER_OPEN_DELAY_MS = 150;
const MEGA_HOVER_CLOSE_DELAY_MS = 120;
const GITHUB_URL = "https://github.com/4ratakashi";
const DRAWER_ID = "aether-staggered-menu";
const DISCIPLINES = ["Developer", "3D", "Illustration", "Graphic Design"] as const;

export interface MegaProjectCardData {
  title: string;
  description: string;
  thumbnail: string | null;
  meta: string | null;
  date: string;
}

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

interface AetherNavbarClientProps {
  copy: AetherNavbarCopy;
  locale: string;
  developmentProject: MegaProjectCardData | null;
  creativityProject: MegaProjectCardData | null;
  projectsFetchFailed?: boolean;
}

function ProjectMegaCard({
  href,
  eyebrow,
  fallbackDesc,
  project,
  emptyLabel,
  onNavigate,
  icon: Icon,
}: {
  href: string;
  eyebrow: string;
  fallbackDesc: string;
  project: MegaProjectCardData | null;
  emptyLabel: string;
  onNavigate: () => void;
  icon: typeof Code2;
}) {
  return (
    <Link href={href} className={styles.megaCard} onClick={onNavigate}>
      <div className={styles.megaCardHeader}>
        <span className={styles.megaEyebrow}>
          <Icon size={13} aria-hidden="true" />
          <span>{eyebrow}</span>
        </span>
        <ArrowUpRight size={14} className={styles.megaArrow} aria-hidden="true" />
      </div>

      {project?.thumbnail ? (
        <div className={styles.megaThumbWrap}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={project.thumbnail} alt={project.title} className={styles.megaThumb} />
        </div>
      ) : null}

      <div className={styles.megaCardBody}>
        <p className={styles.megaCardTitle}>{project ? project.title : emptyLabel}</p>
        <p className={styles.megaCardDesc}>{project ? project.description : fallbackDesc}</p>
      </div>

      {project?.meta ? <span className={styles.megaCardMeta}>{project.meta}</span> : null}
    </Link>
  );
}

export function AetherNavbarClient({
  copy,
  locale,
  developmentProject,
  creativityProject,
  projectsFetchFailed = false,
}: AetherNavbarClientProps) {
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isProjectsOpen, setIsProjectsOpen] = useState(false);
  const [isMobileProjectsOpen, setIsMobileProjectsOpen] = useState(false);
  const [activeLang, setActiveLang] = useState(locale.toUpperCase());

  const headerRef = useRef<HTMLElement>(null);
  const hamburgerRef = useRef<HTMLButtonElement>(null);
  const projectsTriggerRef = useRef<HTMLButtonElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const megaOpenTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const megaCloseTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const megaPanelId = useId();

  const clearMegaTimers = useCallback(() => {
    if (megaOpenTimerRef.current) {
      clearTimeout(megaOpenTimerRef.current);
      megaOpenTimerRef.current = null;
    }
    if (megaCloseTimerRef.current) {
      clearTimeout(megaCloseTimerRef.current);
      megaCloseTimerRef.current = null;
    }
  }, []);

  const closeProjects = useCallback(
    (returnFocus = false) => {
      clearMegaTimers();
      setIsProjectsOpen(false);
      if (returnFocus) {
        projectsTriggerRef.current?.focus();
      }
    },
    [clearMegaTimers],
  );

  const scheduleProjectsOpen = () => {
    if (isScrolled) return;
    clearMegaTimers();
    if (isProjectsOpen) return;
    megaOpenTimerRef.current = setTimeout(() => {
      setIsProjectsOpen(true);
    }, MEGA_HOVER_OPEN_DELAY_MS);
  };

  const scheduleProjectsClose = () => {
    clearMegaTimers();
    megaCloseTimerRef.current = setTimeout(() => {
      setIsProjectsOpen(false);
    }, MEGA_HOVER_CLOSE_DELAY_MS);
  };

  useEffect(() => {
    const syncScroll = () => {
      const scrolled = window.scrollY > SCROLL_COLLAPSE_Y;
      setIsScrolled(scrolled);
      if (scrolled) {
        clearMegaTimers();
        setIsProjectsOpen(false);
      }
    };
    syncScroll();
    window.addEventListener("scroll", syncScroll, { passive: true });
    return () => window.removeEventListener("scroll", syncScroll);
  }, []);

  useEffect(() => {
    if (!isProjectsOpen) return undefined;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeProjects(true);
    };
    const onScroll = () => closeProjects(false);
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("scroll", onScroll);
    };
  }, [isProjectsOpen, closeProjects]);

  useEffect(() => {
    return () => clearMegaTimers();
  }, [clearMegaTimers]);

  useEffect(() => {
    if (!isMenuOpen) return undefined;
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
    setIsMobileProjectsOpen(false);
    hamburgerRef.current?.focus();
  };

  const handleToggleLanguage = () => {
    setActiveLang((prev) => (prev === "EN" ? "ID" : "EN"));
  };

  const emptyDevLabel = projectsFetchFailed
    ? activeLang === "ID"
      ? "Data proyek belum tersedia"
      : "Project data unavailable"
    : activeLang === "ID"
      ? "Belum ada proyek development"
      : "No development projects yet";

  const emptyDesignLabel = projectsFetchFailed
    ? activeLang === "ID"
      ? "Data proyek belum tersedia"
      : "Project data unavailable"
    : activeLang === "ID"
      ? "Belum ada proyek kategori design"
      : "No design category data yet";

  const projectLinks = [
    { title: copy.developmentLabel, href: "/projects/development" },
    { title: copy.designLabel, href: "/projects/design" },
  ];

  const mainLinks = [
    { label: copy.home, href: "/" },
    { label: copy.labs, href: "/labs" },
    { label: copy.about, href: "/about" },
    { label: copy.contact, href: "/contact" },
  ];

  const megaColumns: [React.ReactNode, React.ReactNode, React.ReactNode] = [
    <ProjectMegaCard
      key="development"
      href="/projects/development"
      eyebrow={copy.developmentLabel}
      fallbackDesc={copy.developmentDesc}
      project={developmentProject}
      emptyLabel={emptyDevLabel}
      icon={Code2}
      onNavigate={() => closeProjects(false)}
    />,
    <ProjectMegaCard
      key="creativity"
      href="/projects/design"
      eyebrow="Creativity"
      fallbackDesc={copy.designDesc}
      project={creativityProject}
      emptyLabel={emptyDesignLabel}
      icon={Palette}
      onNavigate={() => closeProjects(false)}
    />,
    <div key="index" className={styles.megaIndexCol}>
      <Link href="/projects" className={styles.megaViewAll} onClick={() => closeProjects(false)}>
        <RollingText text={copy.viewArchive} />
        <ArrowUpRight size={14} aria-hidden="true" />
      </Link>

      <div className={styles.megaDisciplines}>
        <span className={styles.megaEyebrow}>Disciplines</span>
        <ul className={styles.megaDisciplineList}>
          {DISCIPLINES.map((discipline) => (
            <li key={discipline} className={styles.megaDisciplineItem}>
              {discipline}
            </li>
          ))}
        </ul>
      </div>
    </div>,
  ];

  return (
    <>
      <header
        ref={headerRef}
        className={styles.header}
        data-scrolled={isScrolled ? "true" : "false"}
        onBlurCapture={(event) => {
          if (!isProjectsOpen) return;
          const nextTarget = event.relatedTarget as Node | null;
          if (nextTarget && headerRef.current?.contains(nextTarget)) return;
          closeProjects(false);
        }}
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
              <RollingText text={copy.home} />
            </Link>

            <div
              className={styles.dropdownWrap}
              onMouseEnter={scheduleProjectsOpen}
              onMouseLeave={scheduleProjectsClose}
            >
              <button
                ref={projectsTriggerRef}
                type="button"
                className={styles.navButton}
                aria-expanded={isProjectsOpen}
                aria-controls={megaPanelId}
                aria-haspopup="true"
                onClick={() => {
                  clearMegaTimers();
                  setIsProjectsOpen((open) => !open);
                }}
              >
                <RollingText text={copy.projects} />
                <ChevronDown
                  size={14}
                  className={styles.chevron}
                  data-open={isProjectsOpen ? "true" : "false"}
                  aria-hidden="true"
                />
              </button>
            </div>

            <Link href="/labs" className={styles.navLink}>
              <RollingText text={copy.labs} />
            </Link>
            <Link href="/about" className={styles.navLink}>
              <RollingText text={copy.about} />
            </Link>
            <Link href="/contact" className={styles.navLink}>
              <RollingText text={copy.contact} />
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

        <MegaMenuPanel
          id={megaPanelId}
          isOpen={isProjectsOpen && !isScrolled}
          onClose={() => closeProjects(false)}
          columns={megaColumns}
          ariaLabel={`${copy.projects} menu`}
          topOffset="60px"
          onMouseEnter={clearMegaTimers}
          onMouseLeave={scheduleProjectsClose}
        />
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

          <div
            className={`${styles.stackLayer} ${styles.layerFront}`}
            role="dialog"
            aria-modal="true"
            aria-label="Navigation menu"
          >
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
                <button
                  type="button"
                  className={styles.drawerAccordionTrigger}
                  aria-expanded={isMobileProjectsOpen}
                  onClick={() => setIsMobileProjectsOpen((open) => !open)}
                >
                  <span className={styles.drawerLink}>{copy.projects}</span>
                  <ChevronDown
                    size={18}
                    className={styles.chevron}
                    data-open={isMobileProjectsOpen ? "true" : "false"}
                    aria-hidden="true"
                  />
                </button>
                {isMobileProjectsOpen ? (
                  <div className={styles.drawerAccordionPanel}>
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
                      <Link
                        href="/projects"
                        className={styles.drawerSubLinkAccent}
                        onClick={handleCloseMenu}
                      >
                        {copy.viewArchive}
                      </Link>
                    </div>
                    <p className={styles.drawerDisciplines}>
                      {DISCIPLINES.join(" · ")}
                    </p>
                  </div>
                ) : null}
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
