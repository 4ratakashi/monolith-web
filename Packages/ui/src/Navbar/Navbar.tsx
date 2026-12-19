"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUpRight, ChevronDown, Languages, Menu, X } from "lucide-react";
import type { NavDropdownItemData, NavItem, NavbarProps } from "./Navbar.types";
import styles from "./Navbar.module.css";

function NavDropdown({
  item,
  isActive,
}: {
  item: NavDropdownItemData;
  isActive: boolean;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const open = () => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    setIsOpen(true);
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
        className={`${styles.navLink} ${isActive ? styles.navLinkActive : ""}`}
      >
        <span>{item.label}</span>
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
}: NavbarProps) {
  const pathname = usePathname();
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [isLangOpen, setIsLangOpen] = useState(false);
  const [selectedLanguage, setSelectedLanguage] = useState(
    defaultLanguage ?? languageOptions?.[0]?.code ?? ""
  );
  const langTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setIsMobileOpen(false);
  }, [pathname]);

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
    if (item.viewAllHref && pathname.startsWith(item.viewAllHref)) {
      return true;
    }
    return item.items.some((sub) => pathname.startsWith(sub.href.split("?")[0]));
  };

  const hasLang = Boolean(languageOptions && languageOptions.length > 0);
  const hasSocials = Boolean(socialItems && socialItems.length > 0);

  return (
    <header className={`${styles.header} ${bottomSlot ? "" : styles.headerBorder}`}>
      <div className={styles.rail}>
        <div className={`${styles.cell} ${styles.brandCell}`}>
          <Link href={logoHref} className={styles.brandLink} aria-label={logoAriaLabel}>
            {logoSlot}
          </Link>
        </div>

        <nav aria-label="Main navigation" className={`${styles.cell} ${styles.navCell}`}>
          <ul className={styles.navList}>
            {navItems.map((item) => (
              <li key={item.label}>
                {item.type === "dropdown" ? (
                  <NavDropdown item={item} isActive={isNavItemActive(item)} />
                ) : (
                  <Link
                    href={item.href}
                    className={`${styles.navLink} ${isNavItemActive(item) ? styles.navLinkActive : ""}`}
                  >
                    {item.label}
                  </Link>
                )}
              </li>
            ))}
          </ul>
        </nav>

        <div className={`${styles.cell} ${styles.actionsCell}`}>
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
