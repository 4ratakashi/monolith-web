import { getLocale, getTranslations } from "next-intl/server";
import { AetherNavbarClient } from "./NavbarClient";

export async function AetherNavbar() {
  const [tNav, tProjects, locale] = await Promise.all([
    getTranslations("nav"),
    getTranslations("projects"),
    getLocale(),
  ]);

  return (
    <AetherNavbarClient
      locale={locale}
      copy={{
        home: tNav("home"),
        projects: tNav("projects"),
        viewArchive: tProjects("view_archive"),
        developmentLabel: tProjects("development_label"),
        developmentDesc: tProjects("development_desc"),
        designLabel: tProjects("design_label"),
        designDesc: tProjects("design_desc"),
        labs: tNav("labs"),
        about: tNav("about"),
        contact: tNav("contact"),
        openMenu: tNav("open_menu"),
        closeMenu: tNav("close_menu"),
      }}
    />
  );
}
