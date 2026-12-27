"use client";

import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight, ChevronDown, Languages, Menu, X } from "lucide-react";
import { MegaMenuPanel } from "./MegaMenuPanel";
import type {
  NavDropdownItemData,
  NavItem,
  NavMegaMenuItemData,
  NavbarProps,
} from "./Navbar.types";
import styles from "./Navbar.module.css";

const MEGA_HOVER_OPEN_DELAY_MS = 150;
const MEGA_HOVER_CLOSE_DELAY_MS = 120;

function NavDropdown({
  item,
  isActive,
  isCapsule,
  isHighlighted,
  onHighlight,
}: {
  item: NavDropdownItemData;
  isActive: boolean;
  isCapsule?: boolean;
  isHighlighted?: boolean;
  onHighlight?: () => void;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const prefersReduced = useReducedMotion();

  const open = () => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    setIsOpen(true);
    onHighlight?.();
  };

  const scheduleClose = () => {
    timeoutRef.current = setTimeout(() => setIsOpen(false), 150);
  };

  useEffect(() => {
    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, []);

  return (
    <div
      className={styles.navItemWrapper}
      onMouseEnter={open}
      onMouseLeave={scheduleClose}
    >
      <button
        type="button"
        aria-expanded={isOpen}
        aria-haspopup="true"
        onClick={() => setIsOpen((v) => !v)}
        onFocus={onHighlight}
        className={`${styles.navLink} ${isActive && !isCapsule ? styles.navLinkActive : ""} ${
          isActive && isCapsule ? styles.navLinkActiveCapsule : ""
        }`}
      >
        {isCapsule && isHighlighted && (
          <motion.span
            layoutId="nav-pill"
            className={styles.navPill}
            aria-hidden="true"
            transition={
              prefersReduced
                ? { duration: 0 }
                : { duration: 0.22, ease: [0.16, 1, 0.3, 1] }
            }
          />
        )}
        <span className={styles.navLabel}>{item.label}</span>
        <ChevronDown
          size={14}
          className={`${styles.chevron} ${isOpen ? styles.chevronOpen : ""}`}
          aria-hidden="true"
        />
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            className={styles.dropdownBridge}
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
          >
            <div className={styles.dropdownPanel}>
              {item.items.map((sub) => {
                const Icon = sub.icon;
                return (
                  <Link
                    key={sub.href}
                    href={sub.href}
                    className={styles.dropdownItem}
                    onClick={() => setIsOpen(false)}
                  >
                    <Icon size={16} className={styles.dropdownIcon} aria-hidden="true" />
                    <span>
                      <span className={styles.dropdownTitle}>{sub.title}</span>
                      <span className={styles.dropdownDesc}>{sub.description}</span>
                    </span>
                  </Link>
                );
              })}
              {item.viewAllHref && (
                <div className={styles.dropdownFooter}>
                  <Link
                    href={item.viewAllHref}
                    className={styles.dropdownViewAll}
                    onClick={() => setIsOpen(false)}
                  >
                    <span>{item.viewAllLabel ?? item.label}</span>
                    <ArrowUpRight size={14} aria-hidden="true" />
                  </Link>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function Navbar({
  navItems,
  socialItems,
  languageOptions,
  defaultLanguage,
  onLanguageChange,
  logoSlot,
  logoHref = "/",
  logoAriaLabel = "Home",
  bottomSlot,
  openMenuLabel = "Open menu",
  closeMenuLabel = "Close menu",
  variant = "default",
}: NavbarProps) {
  const pathname = usePathname();
  const prefersReduced = useReducedMotion();
  const isCapsule = variant === "capsule";
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [openMobileMegaLabel, setOpenMobileMegaLabel] = useState<string | null>(null);
  const [openMegaLabel, setOpenMegaLabel] = useState<string | null>(null);
  const [isLangOpen, setIsLangOpen] = useState(false);
  const [isHidden, setIsHidden] = useState(false);
  const [hoveredLabel, setHoveredLabel] = useState<string | null>(null);
  const [selectedLanguage, setSelectedLanguage] = useState(
    defaultLanguage ?? languageOptions?.[0]?.code ?? ""
  );
  const langTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const megaOpenTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const megaCloseTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const megaTriggerRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const lastScrollYRef = useRef(0);
  const megaPanelId = useId();
  const headerRef = useRef<HTMLElement>(null);
  const [megaTopOffset, setMegaTopOffset] = useState("60px");

  const clearMegaTimers = () => {
    if (megaOpenTimeoutRef.current) {
      clearTimeout(megaOpenTimeoutRef.current);
      megaOpenTimeoutRef.current = null;
    }
    if (megaCloseTimeoutRef.current) {
      clearTimeout(megaCloseTimeoutRef.current);
      megaCloseTimeoutRef.current = null;
    }
  };

  const syncMegaOffset = () => {
    const rect = headerRef.current?.getBoundingClientRect();
    if (rect) {
      setMegaTopOffset(`${Math.round(rect.bottom)}px`);
    }
  };

  const scheduleMegaOpen = (label: string) => {
    clearMegaTimers();
    if (openMegaLabel === label) return;
    megaOpenTimeoutRef.current = setTimeout(() => {
      syncMegaOffset();
      setOpenMegaLabel(label);
    }, MEGA_HOVER_OPEN_DELAY_MS);
  };

  const scheduleMegaClose = () => {
    clearMegaTimers();
    megaCloseTimeoutRef.current = setTimeout(() => {
      setOpenMegaLabel(null);
    }, MEGA_HOVER_CLOSE_DELAY_MS);
  };

  const keepMegaOpen = () => {
    clearMegaTimers();
  };

  const closeMegaMenu = (returnFocus = false) => {
    clearMegaTimers();
    const prevLabel = openMegaLabel;
    setOpenMegaLabel(null);
    if (returnFocus && prevLabel) {
      megaTriggerRefs.current[prevLabel]?.focus();
    }
  };

  useEffect(() => {
    setIsMobileOpen(false);
    setOpenMobileMegaLabel(null);
    setOpenMegaLabel(null);
    clearMegaTimers();
  }, [pathname]);

  useEffect(() => {
    if (!openMegaLabel) return undefined;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        closeMegaMenu(true);
      }
    };
    const onScroll = () => {
      closeMegaMenu(false);
    };
    const onResize = () => {
      syncMegaOffset();
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize, { passive: true });
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
    };
  }, [openMegaLabel]);

  useEffect(() => {
    return () => clearMegaTimers();
  }, []);

  useEffect(() => {
    if (!isCapsule) return undefined;
    const onScroll = () => {
      if (isMobileOpen || isLangOpen) {
        setIsHidden(false);
        return;
      }
      const currentY = window.scrollY || 0;
      const delta = currentY - lastScrollYRef.current;
      if (currentY <= 80) {
        setIsHidden(false);
      } else if (delta > 6) {
        setIsHidden(true);
      } else if (delta < -6) {
        setIsHidden(false);
      }
      lastScrollYRef.current = currentY;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [isCapsule, isMobileOpen, isLangOpen]);

  useEffect(() => {
    return () => {
      if (langTimeoutRef.current) clearTimeout(langTimeoutRef.current);
    };
  }, []);

  const openLang = () => {
    if (langTimeoutRef.current) clearTimeout(langTimeoutRef.current);
    setIsLangOpen(true);
  };

  const scheduleCloseLang = () => {
    langTimeoutRef.current = setTimeout(() => setIsLangOpen(false), 150);
  };

  const handleSelectLanguage = (code: string) => {
    setSelectedLanguage(code);
    setIsLangOpen(false);
    onLanguageChange?.(code);
  };

  const isNavItemActive = (item: NavItem) => {
    if (item.type === "link") {
      return item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
    }
    if (item.type === "mega") {
      return item.href ? pathname.startsWith(item.href) : false;
    }
    if (item.viewAllHref && pathname.startsWith(item.viewAllHref)) {
      return true;
    }
    return item.items.some((sub) => pathname.startsWith(sub.href.split("?")[0]));
  };

  const activeMegaItem = navItems.find(
    (item): item is NavMegaMenuItemData =>
      item.type === "mega" && item.label === openMegaLabel
  );

  const hasLang = Boolean(languageOptions && languageOptions.length > 0);
  const hasSocials = Boolean(socialItems && socialItems.length > 0);
  const activeItemLabel = navItems.find((item) => isNavItemActive(item))?.label ?? null;
  const pillTargetLabel = hoveredLabel ?? activeItemLabel;

  return (
    <header
      ref={headerRef}
      className={`${isCapsule ? styles.headerCapsule : styles.header} ${
        !isCapsule && !bottomSlot ? styles.headerBorder : ""
      } ${isCapsule && isHidden ? styles.headerHidden : ""}`}
      onBlurCapture={(event) => {
        if (!openMegaLabel) return;
        const nextTarget = event.relatedTarget as Node | null;
        if (nextTarget && headerRef.current?.contains(nextTarget)) return;
        closeMegaMenu(false);
      }}
    >
      <div className={isCapsule ? styles.capsuleRail : styles.rail}>
        <div className={`${styles.cell} ${isCapsule ? styles.brandCellCapsule : styles.brandCell}`}>
          <Link href={logoHref} className={styles.brandLink} aria-label={logoAriaLabel}>
            {logoSlot}
          </Link>
        </div>

        <nav
          aria-label="Main navigation"
          className={`${styles.cell} ${styles.navCell}`}
          onMouseLeave={() => setHoveredLabel(null)}
        >
          <ul className={styles.navList}>
            {navItems.map((item) => {
              const active = isNavItemActive(item);
              const highlighted = pillTargetLabel === item.label;
              return (
                <li key={item.label}>
                  {item.type === "dropdown" ? (
                    <NavDropdown
                      item={item}
                      isActive={active}
                      isCapsule={isCapsule}
                      isHighlighted={highlighted}
                      onHighlight={() => setHoveredLabel(item.label)}
                    />
                  ) : item.type === "mega" ? (
                    <div
                      className={styles.megaTriggerWrap}
                      onMouseEnter={() => scheduleMegaOpen(item.label)}
                      onMouseLeave={scheduleMegaClose}
                    >
                      <button
                        ref={(node) => {
                          megaTriggerRefs.current[item.label] = node;
                        }}
                        type="button"
                        aria-expanded={openMegaLabel === item.label}
                        aria-controls={megaPanelId}
                        aria-haspopup="true"
                        onClick={() => {
                          clearMegaTimers();
                          if (openMegaLabel === item.label) {
                            setOpenMegaLabel(null);
                          } else {
                            syncMegaOffset();
                            setOpenMegaLabel(item.label);
                          }
                        }}
                        onFocus={() => isCapsule && setHoveredLabel(item.label)}
                        className={`${styles.navLink} ${active && !isCapsule ? styles.navLinkActive : ""} ${
                          active && isCapsule ? styles.navLinkActiveCapsule : ""
                        }`}
                      >
                        <span className={styles.navLabel}>{item.label}</span>
                        <ChevronDown
                          size={14}
                          className={`${styles.chevron} ${openMegaLabel === item.label ? styles.chevronOpen : ""}`}
                          aria-hidden="true"
                        />
                      </button>
                    </div>
                  ) : (
                    <Link
                      href={item.href}
                      onMouseEnter={() => isCapsule && setHoveredLabel(item.label)}
                      onFocus={() => isCapsule && setHoveredLabel(item.label)}
                      className={`${styles.navLink} ${active && !isCapsule ? styles.navLinkActive : ""} ${
                        active && isCapsule ? styles.navLinkActiveCapsule : ""
                      }`}
                    >
                      {isCapsule && highlighted && (
                        <motion.span
                          layoutId="nav-pill"
                          className={styles.navPill}
                          aria-hidden="true"
                          transition={
                            prefersReduced
                              ? { duration: 0 }
                              : { duration: 0.22, ease: [0.16, 1, 0.3, 1] }
                          }
                        />
                      )}
                      <span className={styles.navLabel}>{item.label}</span>
                    </Link>
                  )}
                </li>
              );
            })}
          </ul>
        </nav>

        <div className={`${styles.cell} ${isCapsule ? styles.actionsCellCapsule : styles.actionsCell}`}>
          <div className={styles.desktopActions}>
            {hasLang && languageOptions && (
              <div
                className={styles.navItemWrapper}
                onMouseEnter={openLang}
                onMouseLeave={scheduleCloseLang}
              >
                <button
                  type="button"
                  className={styles.langButton}
                  aria-haspopup="true"
                  aria-expanded={isLangOpen}
                  aria-label="Change language"
                  onClick={() => setIsLangOpen((v) => !v)}
                >
                  <Languages size={14} aria-hidden="true" />
                  <span>{selectedLanguage}</span>
                  <ChevronDown
                    size={12}
                    className={`${styles.chevron} ${isLangOpen ? styles.chevronOpen : ""}`}
                    aria-hidden="true"
                  />
                </button>

                <AnimatePresence>
                  {isLangOpen && (
                    <motion.div
                      className={`${styles.dropdownBridge} ${styles.dropdownBridgeRight}`}
                      initial={{ opacity: 0, y: -4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                    >
                      <div className={`${styles.dropdownPanel} ${styles.dropdownPanelCompact}`}>
                        {languageOptions.map((lang) => (
                          <button
                            key={lang.code}
                            type="button"
                            onClick={() => handleSelectLanguage(lang.code)}
                            className={`${styles.langOption} ${
                              selectedLanguage === lang.code ? styles.langOptionActive : ""
                            }`}
                          >
                            <span>{lang.label}</span>
                            <span>{lang.code}</span>
                          </button>
                        ))}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            )}

            {hasLang && hasSocials && <span className={styles.socialDivider} aria-hidden="true" />}

            {hasSocials &&
              socialItems?.map((social) => {
                const Icon = social.icon;
                return (
                  <a
                    key={social.label}
                    href={social.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={social.label}
                    className={styles.socialLink}
                  >
                    <Icon size={16} aria-hidden="true" />
                  </a>
                );
              })}
          </div>

          <button
            type="button"
            className={styles.mobileToggle}
            aria-label={isMobileOpen ? closeMenuLabel : openMenuLabel}
            aria-expanded={isMobileOpen}
            onClick={() => setIsMobileOpen((v) => !v)}
          >
            {isMobileOpen ? (
              <X size={18} aria-hidden="true" />
            ) : (
              <Menu size={18} aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {bottomSlot}

      {navItems.some((item) => item.type === "mega") && (
        <MegaMenuPanel
          id={megaPanelId}
          isOpen={Boolean(activeMegaItem)}
          onClose={() => closeMegaMenu(false)}
          columns={activeMegaItem?.columns ?? [null, null, null]}
          ariaLabel={activeMegaItem ? `${activeMegaItem.label} menu` : "Mega menu"}
          topOffset={megaTopOffset}
          onMouseEnter={keepMegaOpen}
          onMouseLeave={scheduleMegaClose}
        />
      )}

      <AnimatePresence>
        {isMobileOpen && (
          <motion.div
            className={styles.mobileDrawer}
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
          >
            <nav aria-label="Mobile navigation">
              {navItems.map((item) => {
                if (item.type === "link") {
                  return (
                    <Link
                      key={item.label}
                      href={item.href}
                      className={styles.mobileNavLink}
                      onClick={() => setIsMobileOpen(false)}
                    >
                      <span>{item.label}</span>
                      <ArrowUpRight size={15} aria-hidden="true" />
                    </Link>
                  );
                }

                if (item.type === "mega") {
                  const isExpanded = openMobileMegaLabel === item.label;
                  return (
                    <div key={item.label} className={styles.mobileAccordion}>
                      <button
                        type="button"
                        className={styles.mobileAccordionTrigger}
                        aria-expanded={isExpanded}
                        onClick={() =>
                          setOpenMobileMegaLabel(isExpanded ? null : item.label)
                        }
                      >
                        <span>{item.label}</span>
                        <ChevronDown
                          size={16}
                          className={`${styles.chevron} ${isExpanded ? styles.chevronOpen : ""}`}
                          aria-hidden="true"
                        />
                      </button>
                      {isExpanded && item.mobileContent && (
                        <div
                          className={styles.mobileAccordionPanel}
                          onClick={() => setIsMobileOpen(false)}
                        >
                          {item.mobileContent}
                        </div>
                      )}
                    </div>
                  );
                }

                const primaryHref = item.viewAllHref ?? item.items[0]?.href ?? "/";
                return (
                  <div key={item.label}>
                    <Link
                      href={primaryHref}
                      className={styles.mobileNavLink}
                      onClick={() => setIsMobileOpen(false)}
                    >
                      <span>{item.label}</span>
                      <ArrowUpRight size={15} aria-hidden="true" />
                    </Link>
                    {item.items.map((sub) => (
                      <Link
                        key={sub.href}
                        href={sub.href}
                        className={styles.mobileNavSubLink}
                        onClick={() => setIsMobileOpen(false)}
                      >
                        <span>{sub.title}</span>
                        <ArrowUpRight size={13} aria-hidden="true" />
                      </Link>
                    ))}
                  </div>
                );
              })}
            </nav>

            {(hasSocials || hasLang) && (
              <div className={styles.mobileActions}>
                {hasSocials && (
                  <div className={styles.mobileSocials}>
                    {socialItems?.map((social) => {
                      const Icon = social.icon;
                      return (
                        <a
                          key={social.label}
                          href={social.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={social.label}
                          className={styles.socialLink}
                        >
                          <Icon size={16} aria-hidden="true" />
                        </a>
                      );
                    })}
                  </div>
                )}

                {hasLang && languageOptions && (
                  <div className={styles.mobileLangGroup}>
                    {languageOptions.map((lang) => (
                      <button
                        key={lang.code}
                        type="button"
                        onClick={() => {
                          handleSelectLanguage(lang.code);
                          setIsMobileOpen(false);
                        }}
                        className={`${styles.langButton} ${
                          selectedLanguage === lang.code ? styles.langOptionActive : ""
                        }`}
                      >
                        {lang.code}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
