import type React from "react";
import type { LucideIcon } from "lucide-react";

export interface DropdownMenuItem {
  title: string;
  description: string;
  icon: LucideIcon;
  href: string;
}

export interface NavLinkItem {
  type: "link";
  label: string;
  href: string;
}

export interface NavDropdownItemData {
  type: "dropdown";
  label: string;
  items: DropdownMenuItem[];
  viewAllHref?: string;
  viewAllLabel?: string;
}

export interface NavMegaMenuItemData {
  type: "mega";
  label: string;
  href?: string;
  columns: [React.ReactNode, React.ReactNode, React.ReactNode];
  mobileContent?: React.ReactNode;
}

export interface MegaMenuPanelProps {
  id?: string;
  isOpen: boolean;
  onClose: () => void;
  columns: [React.ReactNode, React.ReactNode, React.ReactNode];
  ariaLabel: string;
  topOffset?: string;
  onMouseEnter?: () => void;
  onMouseLeave?: () => void;
}

export type NavItem = NavLinkItem | NavDropdownItemData | NavMegaMenuItemData;

export interface SocialItem {
  label: string;
  icon: LucideIcon;
  href: string;
}

export interface LanguageOption {
  code: string;
  label: string;
}

export interface NavbarMobileMenuProps {
  isOpen: boolean;
  onClose: () => void;
  navItems: NavItem[];
  socialItems?: SocialItem[];
  languageOptions?: LanguageOption[];
  selectedLanguage: string;
  onSelectLanguage: (code: string) => void;
  showThemeToggle?: boolean;
  isDarkTheme: boolean;
  onToggleTheme: () => void;
}

export interface NavbarProps {
  navItems: NavItem[];
  socialItems?: SocialItem[];
  languageOptions?: LanguageOption[];
  defaultLanguage?: string;
  onLanguageChange?: (code: string) => void;
  showThemeToggle?: boolean;
  logoSlot?: React.ReactNode;
  logoHref?: string;
  logoAriaLabel?: string;
  bottomSlot?: React.ReactNode;
  openMenuLabel?: string;
  closeMenuLabel?: string;
  variant?: "default" | "capsule";
}
